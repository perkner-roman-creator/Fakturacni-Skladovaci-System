"""
API Router pro správu produktů
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List

from app import models, schemas
from app.database import get_db

router = APIRouter()


@router.get("/", response_model=List[schemas.Product])
def get_products(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    search: str = Query(None),
    low_stock: bool = Query(False),
    db: Session = Depends(get_db)
):
    """Získat seznam produktů"""
    query = db.query(models.Product)
    
    if search:
        query = query.filter(
            (models.Product.name.contains(search)) |
            (models.Product.sku.contains(search))
        )
    
    if low_stock:
        query = query.filter(models.Product.stock_quantity <= models.Product.min_stock)
    
    products = query.offset(skip).limit(limit).all()
    return products


@router.get("/{product_id}", response_model=schemas.Product)
def get_product(product_id: int, db: Session = Depends(get_db)):
    """Získat detail produktu"""
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Produkt nenalezen")
    return product


@router.post("/", response_model=schemas.Product, status_code=201)
def create_product(product: schemas.ProductCreate, db: Session = Depends(get_db)):
    """Vytvořit nový produkt"""
    # Check if SKU already exists
    if product.sku:
        existing = db.query(models.Product).filter(models.Product.sku == product.sku).first()
        if existing:
            raise HTTPException(status_code=400, detail="SKU již existuje")
    
    db_product = models.Product(**product.model_dump())
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product


@router.put("/{product_id}", response_model=schemas.Product)
def update_product(
    product_id: int,
    product_update: schemas.ProductUpdate,
    db: Session = Depends(get_db)
):
    """Aktualizovat produkt"""
    db_product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Produkt nenalezen")
    
    # Check SKU uniqueness
    if product_update.sku and product_update.sku != db_product.sku:
        existing = db.query(models.Product).filter(models.Product.sku == product_update.sku).first()
        if existing:
            raise HTTPException(status_code=400, detail="SKU již existuje")
    
    update_data = product_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_product, key, value)
    
    db.commit()
    db.refresh(db_product)
    return db_product


@router.delete("/{product_id}", status_code=204)
def delete_product(product_id: int, db: Session = Depends(get_db)):
    """Smazat produkt"""
    db_product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Produkt nenalezen")
    
    db.delete(db_product)
    db.commit()
    return None
