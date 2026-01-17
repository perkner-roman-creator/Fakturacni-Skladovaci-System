"""
Seed data pro inicializaci databáze s testovacími daty
"""
from datetime import date, timedelta
from app.database import SessionLocal, engine, Base
from app import models

def seed_database():
    """Naplnit databázi testovacími daty"""
    
    # Vytvoření všech tabulek
    Base.metadata.create_all(bind=engine)
    print("✅ Tabulky vytvořeny")
    
    db = SessionLocal()
    
    try:
        # Check if data already exists
        if db.query(models.Client).first():
            print("⚠️  Databáze již obsahuje data. Seed přeskočen.")
            return
        
        # Create clients
        clients = [
            models.Client(
                name="ACME Corporation s.r.o.",
                email="info@acme.cz",
                phone="+420 123 456 789",
                address="Václavské náměstí 1, 110 00 Praha 1",
                ico="12345678",
                dic="CZ12345678"
            ),
            models.Client(
                name="TechSoft s.r.o.",
                email="kontakt@techsoft.cz",
                phone="+420 987 654 321",
                address="Nové sady 12, 602 00 Brno",
                ico="87654321",
                dic="CZ87654321"
            ),
            models.Client(
                name="GreenEnergy a.s.",
                email="office@greenenergy.cz",
                phone="+420 555 123 456",
                address="Průmyslová 50, 708 00 Ostrava",
                ico="11223344",
                dic="CZ11223344"
            )
        ]
        
        for client in clients:
            db.add(client)
        db.commit()
        print("✅ Vytvořeno 3 klienty")
        
        # Create products
        products = [
            models.Product(
                name="Notebook Dell XPS 15",
                sku="NB-DELL-001",
                description="Výkonný notebook pro profesionály",
                unit="ks",
                price=35999.00,
                stock_quantity=15,
                min_stock=5
            ),
            models.Product(
                name="Monitor LG 27\" 4K",
                sku="MON-LG-001",
                description="4K monitor s IPS panelem",
                unit="ks",
                price=12499.00,
                stock_quantity=8,
                min_stock=3
            ),
            models.Product(
                name="Klávesnice mechanická",
                sku="KB-MECH-001",
                description="Mechanická klávesnice RGB",
                unit="ks",
                price=2899.00,
                stock_quantity=25,
                min_stock=10
            ),
            models.Product(
                name="Myš bezdrátová",
                sku="MS-WIRELESS-001",
                description="Ergonomická bezdrátová myš",
                unit="ks",
                price=899.00,
                stock_quantity=30,
                min_stock=15
            ),
            models.Product(
                name="SSD disk 1TB",
                sku="SSD-1TB-001",
                description="NVMe SSD disk 1TB",
                unit="ks",
                price=2499.00,
                stock_quantity=20,
                min_stock=8
            ),
            models.Product(
                name="Webhosting Standard",
                sku="WH-STD-001",
                description="Webhosting 10GB, neomezený provoz",
                unit="měsíc",
                price=199.00,
                stock_quantity=999,
                min_stock=0
            ),
            models.Product(
                name="IT Konzultace",
                sku="SRV-KONSULT",
                description="Hodinová sazba IT konzultanta",
                unit="hod",
                price=1500.00,
                stock_quantity=999,
                min_stock=0
            )
        ]
        
        for product in products:
            db.add(product)
        db.commit()
        print("✅ Vytvořeno 7 produktů")
        
        # Create invoices
        today = date.today()
        
        # Invoice 1
        invoice1 = models.Invoice(
            invoice_number="F20240001",
            client_id=1,
            issue_date=today - timedelta(days=30),
            due_date=today - timedelta(days=16),
            tax_rate=21.0,
            status=models.InvoiceStatus.PAID
        )
        db.add(invoice1)
        db.flush()
        
        items1 = [
            models.InvoiceItem(
                invoice_id=invoice1.id,
                product_id=1,
                description="Notebook Dell XPS 15",
                quantity=2,
                unit_price=35999.00,
                total=71998.00
            ),
            models.InvoiceItem(
                invoice_id=invoice1.id,
                product_id=2,
                description="Monitor LG 27\" 4K",
                quantity=2,
                unit_price=12499.00,
                total=24998.00
            )
        ]
        
        for item in items1:
            db.add(item)
        
        invoice1.subtotal = 96996.00
        invoice1.tax_amount = 20369.16
        invoice1.total = 117365.16
        invoice1.paid_amount = 117365.16
        
        # Invoice 2
        invoice2 = models.Invoice(
            invoice_number="F20240002",
            client_id=2,
            issue_date=today - timedelta(days=15),
            due_date=today - timedelta(days=1),
            tax_rate=21.0,
            status=models.InvoiceStatus.SENT
        )
        db.add(invoice2)
        db.flush()
        
        items2 = [
            models.InvoiceItem(
                invoice_id=invoice2.id,
                product_id=7,
                description="IT Konzultace - vývoj webové aplikace",
                quantity=40,
                unit_price=1500.00,
                total=60000.00
            ),
            models.InvoiceItem(
                invoice_id=invoice2.id,
                product_id=6,
                description="Webhosting Standard - 12 měsíců",
                quantity=12,
                unit_price=199.00,
                total=2388.00
            )
        ]
        
        for item in items2:
            db.add(item)
        
        invoice2.subtotal = 62388.00
        invoice2.tax_amount = 13101.48
        invoice2.total = 75489.48
        invoice2.paid_amount = 0.00
        
        # Invoice 3
        invoice3 = models.Invoice(
            invoice_number="F20240003",
            client_id=3,
            issue_date=today - timedelta(days=7),
            due_date=today + timedelta(days=7),
            tax_rate=21.0,
            status=models.InvoiceStatus.DRAFT
        )
        db.add(invoice3)
        db.flush()
        
        items3 = [
            models.InvoiceItem(
                invoice_id=invoice3.id,
                product_id=3,
                description="Klávesnice mechanická",
                quantity=10,
                unit_price=2899.00,
                total=28990.00
            ),
            models.InvoiceItem(
                invoice_id=invoice3.id,
                product_id=4,
                description="Myš bezdrátová",
                quantity=10,
                unit_price=899.00,
                total=8990.00
            )
        ]
        
        for item in items3:
            db.add(item)
        
        invoice3.subtotal = 37980.00
        invoice3.tax_amount = 7975.80
        invoice3.total = 45955.80
        invoice3.paid_amount = 0.00
        
        db.commit()
        print("✅ Vytvořeno 3 faktury s položkami")
        
        # Add payment to invoice 1
        payment = models.Payment(
            invoice_id=invoice1.id,
            amount=117365.16,
            payment_date=today - timedelta(days=20),
            payment_method="Bankovní převod"
        )
        db.add(payment)
        
        db.commit()
        print("✅ Přidána platba")
        
        print("\n🎉 Databáze úspěšně naplněna testovacími daty!")
        
    except Exception as e:
        print(f"❌ Chyba při seed databáze: {e}")
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
