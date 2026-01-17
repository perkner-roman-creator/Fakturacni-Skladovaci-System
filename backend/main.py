"""
Fakturační & Skladovací Systém - FastAPI Backend
Hlavní aplikační soubor
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.database import engine, Base
from app.routers import clients, products, inventory, invoices, reports


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle manager pro aplikaci"""
    # Startup: Vytvoření databázových tabulek
    Base.metadata.create_all(bind=engine)
    print("✅ Databáze inicializována")
    yield
    # Shutdown
    print("👋 Aplikace se vypíná")


app = FastAPI(
    title="Fakturační & Skladovací Systém",
    description="Moderní systém pro správu faktur, skladu a klientů",
    version="2.0.0",
    lifespan=lifespan
)

# CORS middleware pro frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173", 
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
        "*"  # Pro development - umožní i network IPs
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registrace routerů
app.include_router(clients.router, prefix="/api/clients", tags=["Klienti"])
app.include_router(products.router, prefix="/api/products", tags=["Produkty"])
app.include_router(inventory.router, prefix="/api/inventory", tags=["Sklad"])
app.include_router(invoices.router, prefix="/api/invoices", tags=["Faktury"])
app.include_router(reports.router, prefix="/api/reports", tags=["Reporty"])


@app.get("/")
async def root():
    """Základní endpoint"""
    return {
        "message": "Fakturační & Skladovací Systém API",
        "version": "2.0.0",
        "docs": "/docs"
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
