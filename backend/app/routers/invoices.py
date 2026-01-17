"""
API Router pro správu faktur
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from datetime import date, datetime

from app import models, schemas
from app.database import get_db

router = APIRouter()


def generate_invoice_number(db: Session) -> str:
    """Generovat unikátní číslo faktury"""
    year = datetime.now().year
    prefix = f"F{year}"
    
    last_invoice = db.query(models.Invoice).filter(
        models.Invoice.invoice_number.like(f"{prefix}%")
    ).order_by(models.Invoice.invoice_number.desc()).first()
    
    if last_invoice:
        last_number = int(last_invoice.invoice_number.replace(prefix, ""))
        new_number = last_number + 1
    else:
        new_number = 1
    
    return f"{prefix}{new_number:04d}"


@router.get("/", response_model=List[schemas.Invoice])
def get_invoices(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    status: models.InvoiceStatus = Query(None),
    client_id: int = Query(None),
    db: Session = Depends(get_db)
):
    """Získat seznam faktur"""
    query = db.query(models.Invoice)
    
    if status:
        query = query.filter(models.Invoice.status == status)
    
    if client_id:
        query = query.filter(models.Invoice.client_id == client_id)
    
    invoices = query.order_by(models.Invoice.created_at.desc()).offset(skip).limit(limit).all()
    return invoices


@router.get("/{invoice_id}", response_model=schemas.Invoice)
def get_invoice(invoice_id: int, db: Session = Depends(get_db)):
    """Získat detail faktury"""
    invoice = db.query(models.Invoice).filter(models.Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Faktura nenalezena")
    return invoice


@router.post("/", response_model=schemas.Invoice, status_code=201)
def create_invoice(invoice: schemas.InvoiceCreate, db: Session = Depends(get_db)):
    """Vytvořit novou fakturu"""
    # Check if client exists
    client = db.query(models.Client).filter(models.Client.id == invoice.client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Klient nenalezen")
    
    # Generate invoice number
    invoice_number = generate_invoice_number(db)
    
    # Calculate totals
    subtotal = sum(item.quantity * item.unit_price for item in invoice.items)
    tax_amount = subtotal * (invoice.tax_rate / 100)
    total = subtotal + tax_amount
    
    # Create invoice
    db_invoice = models.Invoice(
        invoice_number=invoice_number,
        client_id=invoice.client_id,
        issue_date=invoice.issue_date,
        due_date=invoice.due_date,
        tax_rate=invoice.tax_rate,
        subtotal=subtotal,
        tax_amount=tax_amount,
        total=total,
        note=invoice.note,
        status=models.InvoiceStatus.DRAFT
    )
    db.add(db_invoice)
    db.flush()
    
    # Create invoice items
    for item_data in invoice.items:
        item_total = item_data.quantity * item_data.unit_price
        db_item = models.InvoiceItem(
            invoice_id=db_invoice.id,
            product_id=item_data.product_id,
            description=item_data.description,
            quantity=item_data.quantity,
            unit_price=item_data.unit_price,
            total=item_total
        )
        db.add(db_item)
        
        # Reduce stock if product_id is provided
        if item_data.product_id:
            product = db.query(models.Product).filter(models.Product.id == item_data.product_id).first()
            if product:
                if product.stock_quantity >= item_data.quantity:
                    product.stock_quantity -= int(item_data.quantity)
                    # Create inventory transaction
                    transaction = models.InventoryTransaction(
                        product_id=item_data.product_id,
                        transaction_type=models.TransactionType.OUT,
                        quantity=int(item_data.quantity),
                        note=f"Výdej pro fakturu {invoice_number}"
                    )
                    db.add(transaction)
    
    db.commit()
    db.refresh(db_invoice)
    return db_invoice


@router.put("/{invoice_id}", response_model=schemas.Invoice)
def update_invoice(
    invoice_id: int,
    invoice_update: schemas.InvoiceUpdate,
    db: Session = Depends(get_db)
):
    """Aktualizovat fakturu"""
    db_invoice = db.query(models.Invoice).filter(models.Invoice.id == invoice_id).first()
    if not db_invoice:
        raise HTTPException(status_code=404, detail="Faktura nenalezena")
    
    update_data = invoice_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_invoice, key, value)
    
    db.commit()
    db.refresh(db_invoice)
    return db_invoice


@router.delete("/{invoice_id}", status_code=204)
def delete_invoice(invoice_id: int, db: Session = Depends(get_db)):
    """Smazat fakturu"""
    db_invoice = db.query(models.Invoice).filter(models.Invoice.id == invoice_id).first()
    if not db_invoice:
        raise HTTPException(status_code=404, detail="Faktura nenalezena")
    
    if db_invoice.status != models.InvoiceStatus.DRAFT:
        raise HTTPException(
            status_code=400,
            detail="Lze smazat pouze faktury ve stavu 'draft'"
        )
    
    db.delete(db_invoice)
    db.commit()
    return None


@router.post("/{invoice_id}/payments", response_model=schemas.Payment, status_code=201)
def add_payment(
    invoice_id: int,
    payment: schemas.PaymentCreate,
    db: Session = Depends(get_db)
):
    """Přidat platbu k faktuře"""
    db_invoice = db.query(models.Invoice).filter(models.Invoice.id == invoice_id).first()
    if not db_invoice:
        raise HTTPException(status_code=404, detail="Faktura nenalezena")
    
    # Update paid amount
    db_invoice.paid_amount += payment.amount
    
    # Update status
    if db_invoice.paid_amount >= db_invoice.total:
        db_invoice.status = models.InvoiceStatus.PAID
    elif db_invoice.paid_amount > 0:
        db_invoice.status = models.InvoiceStatus.SENT
    
    # Create payment record
    db_payment = models.Payment(
        invoice_id=invoice_id,
        amount=payment.amount,
        payment_date=payment.payment_date,
        payment_method=payment.payment_method,
        note=payment.note
    )
    db.add(db_payment)
    db.commit()
    db.refresh(db_payment)
    
    return db_payment


@router.get("/{invoice_id}/payments", response_model=List[schemas.Payment])
def get_invoice_payments(invoice_id: int, db: Session = Depends(get_db)):
    """Získat platby faktury"""
    payments = db.query(models.Payment).filter(models.Payment.invoice_id == invoice_id).all()
    return payments
