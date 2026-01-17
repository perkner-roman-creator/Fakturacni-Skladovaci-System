"""
API Router pro správu klientů
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List

from app import models, schemas
from app.database import get_db

router = APIRouter()


@router.get("/", response_model=List[schemas.Client])
def get_clients(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    search: str = Query(None),
    db: Session = Depends(get_db)
):
    """Získat seznam klientů"""
    query = db.query(models.Client)
    
    if search:
        query = query.filter(
            (models.Client.name.contains(search)) |
            (models.Client.email.contains(search)) |
            (models.Client.ico.contains(search))
        )
    
    clients = query.offset(skip).limit(limit).all()
    return clients


@router.get("/{client_id}", response_model=schemas.Client)
def get_client(client_id: int, db: Session = Depends(get_db)):
    """Získat detail klienta"""
    client = db.query(models.Client).filter(models.Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Klient nenalezen")
    return client


@router.post("/", response_model=schemas.Client, status_code=201)
def create_client(client: schemas.ClientCreate, db: Session = Depends(get_db)):
    """Vytvořit nového klienta"""
    # Check if email already exists
    if client.email:
        existing = db.query(models.Client).filter(models.Client.email == client.email).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email již existuje")
    
    # Check if ICO already exists
    if client.ico:
        existing = db.query(models.Client).filter(models.Client.ico == client.ico).first()
        if existing:
            raise HTTPException(status_code=400, detail="IČO již existuje")
    
    db_client = models.Client(**client.model_dump())
    db.add(db_client)
    db.commit()
    db.refresh(db_client)
    return db_client


@router.put("/{client_id}", response_model=schemas.Client)
def update_client(
    client_id: int,
    client_update: schemas.ClientUpdate,
    db: Session = Depends(get_db)
):
    """Aktualizovat klienta"""
    db_client = db.query(models.Client).filter(models.Client.id == client_id).first()
    if not db_client:
        raise HTTPException(status_code=404, detail="Klient nenalezen")
    
    # Check email uniqueness
    if client_update.email and client_update.email != db_client.email:
        existing = db.query(models.Client).filter(models.Client.email == client_update.email).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email již existuje")
    
    # Check ICO uniqueness
    if client_update.ico and client_update.ico != db_client.ico:
        existing = db.query(models.Client).filter(models.Client.ico == client_update.ico).first()
        if existing:
            raise HTTPException(status_code=400, detail="IČO již existuje")
    
    update_data = client_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_client, key, value)
    
    db.commit()
    db.refresh(db_client)
    return db_client


@router.delete("/{client_id}", status_code=204)
def delete_client(client_id: int, db: Session = Depends(get_db)):
    """Smazat klienta"""
    db_client = db.query(models.Client).filter(models.Client.id == client_id).first()
    if not db_client:
        raise HTTPException(status_code=404, detail="Klient nenalezen")
    
    # Check if client has invoices
    if db_client.invoices:
        raise HTTPException(
            status_code=400,
            detail="Nelze smazat klienta s existujícími fakturami"
        )
    
    db.delete(db_client)
    db.commit()
    return None
