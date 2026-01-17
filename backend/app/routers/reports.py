"""
API Router pro reporty a statistiky
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from typing import List
from datetime import date, timedelta

from app import models, schemas
from app.database import get_db

router = APIRouter()


@router.get("/sales", response_model=schemas.SalesReport)
def get_sales_report(
    start_date: date = Query(None),
    end_date: date = Query(None),
    db: Session = Depends(get_db)
):
    """Získat report tržeb"""
    query = db.query(models.Invoice)
    
    if start_date:
        query = query.filter(models.Invoice.issue_date >= start_date)
    if end_date:
        query = query.filter(models.Invoice.issue_date <= end_date)
    
    invoices = query.all()
    
    total_revenue = sum(inv.total for inv in invoices)
    paid_revenue = sum(inv.paid_amount for inv in invoices)
    unpaid_revenue = total_revenue - paid_revenue
    
    total_invoices = len(invoices)
    paid_invoices = sum(1 for inv in invoices if inv.status == models.InvoiceStatus.PAID)
    unpaid_invoices = total_invoices - paid_invoices
    
    return schemas.SalesReport(
        total_revenue=total_revenue,
        paid_revenue=paid_revenue,
        unpaid_revenue=unpaid_revenue,
        total_invoices=total_invoices,
        paid_invoices=paid_invoices,
        unpaid_invoices=unpaid_invoices
    )


@router.get("/inventory", response_model=schemas.InventoryReport)
def get_inventory_report(db: Session = Depends(get_db)):
    """Získat report skladu"""
    products = db.query(models.Product).all()
    
    total_products = len(products)
    total_value = sum(p.stock_quantity * p.price for p in products)
    low_stock_items = sum(1 for p in products if p.stock_quantity <= p.min_stock)
    
    return schemas.InventoryReport(
        total_products=total_products,
        total_value=total_value,
        low_stock_items=low_stock_items
    )


@router.get("/top-clients", response_model=List[schemas.TopClient])
def get_top_clients(
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db)
):
    """Získat top klienty podle tržeb"""
    results = db.query(
        models.Client.id,
        models.Client.name,
        func.sum(models.Invoice.total).label('total_revenue'),
        func.count(models.Invoice.id).label('invoice_count')
    ).join(models.Invoice).group_by(models.Client.id).order_by(
        desc('total_revenue')
    ).limit(limit).all()
    
    return [
        schemas.TopClient(
            client_id=r.id,
            client_name=r.name,
            total_revenue=r.total_revenue or 0,
            invoice_count=r.invoice_count or 0
        )
        for r in results
    ]


@router.get("/top-products", response_model=List[schemas.TopProduct])
def get_top_products(
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db)
):
    """Získat nejprodávanější produkty"""
    results = db.query(
        models.Product.id,
        models.Product.name,
        func.sum(models.InvoiceItem.quantity).label('total_quantity'),
        func.sum(models.InvoiceItem.total).label('total_revenue')
    ).join(models.InvoiceItem).group_by(models.Product.id).order_by(
        desc('total_revenue')
    ).limit(limit).all()
    
    return [
        schemas.TopProduct(
            product_id=r.id,
            product_name=r.name,
            total_quantity=r.total_quantity or 0,
            total_revenue=r.total_revenue or 0
        )
        for r in results
    ]


@router.get("/dashboard")
def get_dashboard_stats(db: Session = Depends(get_db)):
    """Získat základní statistiky pro dashboard"""
    # Invoices stats
    total_invoices = db.query(func.count(models.Invoice.id)).scalar()
    unpaid_invoices = db.query(func.count(models.Invoice.id)).filter(
        models.Invoice.status.in_([models.InvoiceStatus.SENT, models.InvoiceStatus.OVERDUE])
    ).scalar()
    
    # Revenue stats
    total_revenue = db.query(func.sum(models.Invoice.total)).scalar() or 0
    paid_revenue = db.query(func.sum(models.Invoice.paid_amount)).scalar() or 0
    
    # Products stats
    total_products = db.query(func.count(models.Product.id)).scalar()
    low_stock = db.query(func.count(models.Product.id)).filter(
        models.Product.stock_quantity <= models.Product.min_stock
    ).scalar()
    
    # Clients stats
    total_clients = db.query(func.count(models.Client.id)).scalar()
    
    return {
        "invoices": {
            "total": total_invoices,
            "unpaid": unpaid_invoices
        },
        "revenue": {
            "total": total_revenue,
            "paid": paid_revenue,
            "unpaid": total_revenue - paid_revenue
        },
        "products": {
            "total": total_products,
            "low_stock": low_stock
        },
        "clients": {
            "total": total_clients
        }
    }


@router.get("/monthly-stats")
def get_monthly_stats(
    months: int = Query(6, ge=1, le=12),
    db: Session = Depends(get_db)
):
    """Získat měsíční statistiky tržeb a faktur pro graf"""
    from datetime import datetime
    from dateutil.relativedelta import relativedelta
    
    today = datetime.now().date()
    start_date = today - relativedelta(months=months-1)
    start_date = start_date.replace(day=1)
    
    # Načíst všechny faktury v daném období
    invoices = db.query(models.Invoice).filter(
        models.Invoice.issue_date >= start_date
    ).all()
    
    # Seskupit podle měsíce
    monthly_data = {}
    current_month = start_date
    
    while current_month <= today:
        month_key = current_month.strftime("%Y-%m")
        month_name = current_month.strftime("%m/%Y")
        
        month_invoices = [
            inv for inv in invoices 
            if inv.issue_date.strftime("%Y-%m") == month_key
        ]
        
        monthly_data[month_name] = {
            "month": month_name,
            "revenue": sum(inv.total for inv in month_invoices),
            "paid": sum(inv.paid_amount for inv in month_invoices),
            "count": len(month_invoices)
        }
        
        current_month = current_month + relativedelta(months=1)
    
    return list(monthly_data.values())
