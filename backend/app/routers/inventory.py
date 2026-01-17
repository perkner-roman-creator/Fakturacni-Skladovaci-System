"""
API Router pro správu skladu
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List

from app import models, schemas
from app.database import get_db

router = APIRouter()


@router.get("/transactions", response_model=List[schemas.InventoryTransaction])
def get_transactions(
    product_id: int = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db)
):
    """Získat historii skladových pohybů"""
    query = db.query(models.InventoryTransaction)
    
    if product_id:
        query = query.filter(models.InventoryTransaction.product_id == product_id)
    
    transactions = query.order_by(models.InventoryTransaction.created_at.desc()).offset(skip).limit(limit).all()
    return transactions


@router.post("/transactions", response_model=schemas.InventoryTransaction, status_code=201)
def create_transaction(
    transaction: schemas.InventoryTransactionCreate,
    db: Session = Depends(get_db)
):
    """Vytvořit skladový pohyb"""
    # Check if product exists
    product = db.query(models.Product).filter(models.Product.id == transaction.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Produkt nenalezen")
    
    # Update stock quantity
    if transaction.transaction_type == models.TransactionType.IN:
        product.stock_quantity += transaction.quantity
    elif transaction.transaction_type == models.TransactionType.OUT:
        if product.stock_quantity < transaction.quantity:
            raise HTTPException(status_code=400, detail="Nedostatečné množství na skladě")
        product.stock_quantity -= transaction.quantity
    else:  # ADJUSTMENT
        product.stock_quantity = transaction.quantity
    
    # Create transaction record
    db_transaction = models.InventoryTransaction(**transaction.model_dump())
    db.add(db_transaction)
    db.commit()
    db.refresh(db_transaction)
    
    return db_transaction


@router.get("/stock-levels")
def get_stock_levels(
    low_stock: bool = Query(False),
    db: Session = Depends(get_db)
):
    """Získat aktuální stavy skladu"""
    query = db.query(models.Product)
    
    if low_stock:
        query = query.filter(models.Product.stock_quantity <= models.Product.min_stock)
    
    products = query.all()
    
    return [
        {
            "product_id": p.id,
            "product_name": p.name,
            "sku": p.sku,
            "current_stock": p.stock_quantity,
            "min_stock": p.min_stock,
            "unit": p.unit,
            "is_low_stock": p.stock_quantity <= p.min_stock
        }
        for p in products
    ]
