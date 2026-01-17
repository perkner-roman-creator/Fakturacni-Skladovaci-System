"""
Pydantic schemas pro validaci a serializaci dat
"""
from pydantic import BaseModel, EmailStr, Field, field_validator
from typing import Optional, List
from datetime import date, datetime
from app.models import InvoiceStatus, TransactionType


# Client Schemas
class ClientBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = None
    ico: Optional[str] = Field(None, max_length=20)
    dic: Optional[str] = Field(None, max_length=20)
    note: Optional[str] = None


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = None
    ico: Optional[str] = Field(None, max_length=20)
    dic: Optional[str] = Field(None, max_length=20)
    note: Optional[str] = None


class Client(ClientBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Product Schemas
class ProductBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    sku: Optional[str] = Field(None, max_length=50)
    description: Optional[str] = None
    unit: str = Field(default="ks", max_length=20)
    price: float = Field(..., ge=0)
    min_stock: int = Field(default=0, ge=0)


class ProductCreate(ProductBase):
    stock_quantity: int = Field(default=0, ge=0)


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    sku: Optional[str] = Field(None, max_length=50)
    description: Optional[str] = None
    unit: Optional[str] = Field(None, max_length=20)
    price: Optional[float] = Field(None, ge=0)
    min_stock: Optional[int] = Field(None, ge=0)


class Product(ProductBase):
    id: int
    stock_quantity: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Invoice Item Schemas
class InvoiceItemBase(BaseModel):
    product_id: Optional[int] = None
    description: str = Field(..., min_length=1, max_length=500)
    quantity: float = Field(..., gt=0)
    unit_price: float = Field(..., ge=0)


class InvoiceItemCreate(InvoiceItemBase):
    pass


class InvoiceItem(InvoiceItemBase):
    id: int
    invoice_id: int
    total: float

    class Config:
        from_attributes = True


# Invoice Schemas
class InvoiceBase(BaseModel):
    client_id: int
    issue_date: date
    due_date: date
    tax_rate: float = Field(default=21.0, ge=0, le=100)
    note: Optional[str] = None


class InvoiceCreate(InvoiceBase):
    items: List[InvoiceItemCreate] = Field(..., min_length=1)


class InvoiceUpdate(BaseModel):
    client_id: Optional[int] = None
    issue_date: Optional[date] = None
    due_date: Optional[date] = None
    status: Optional[InvoiceStatus] = None
    tax_rate: Optional[float] = Field(None, ge=0, le=100)
    note: Optional[str] = None


class Invoice(InvoiceBase):
    id: int
    invoice_number: str
    status: InvoiceStatus
    subtotal: float
    tax_amount: float
    total: float
    paid_amount: float
    created_at: datetime
    updated_at: datetime
    client: Client
    items: List[InvoiceItem]

    class Config:
        from_attributes = True


# Payment Schemas
class PaymentBase(BaseModel):
    amount: float = Field(..., gt=0)
    payment_date: date
    payment_method: Optional[str] = Field(None, max_length=50)
    note: Optional[str] = None


class PaymentCreate(PaymentBase):
    invoice_id: int


class Payment(PaymentBase):
    id: int
    invoice_id: int
    created_at: datetime

    class Config:
        from_attributes = True


# Inventory Transaction Schemas
class InventoryTransactionBase(BaseModel):
    product_id: int
    transaction_type: TransactionType
    quantity: int = Field(..., gt=0)
    note: Optional[str] = None
    created_by: Optional[str] = Field(None, max_length=100)


class InventoryTransactionCreate(InventoryTransactionBase):
    pass


class InventoryTransaction(InventoryTransactionBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# Report Schemas
class SalesReport(BaseModel):
    total_revenue: float
    paid_revenue: float
    unpaid_revenue: float
    total_invoices: int
    paid_invoices: int
    unpaid_invoices: int


class InventoryReport(BaseModel):
    total_products: int
    total_value: float
    low_stock_items: int


class TopClient(BaseModel):
    client_id: int
    client_name: str
    total_revenue: float
    invoice_count: int


class TopProduct(BaseModel):
    product_id: int
    product_name: str
    total_quantity: float
    total_revenue: float
