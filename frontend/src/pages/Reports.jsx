import { useState, useEffect } from 'react';
import { reportsAPI } from '../api';
import { DollarSign, Package, Users, TrendingUp } from 'lucide-react';

function Reports() {
  const [salesReport, setSalesReport] = useState(null);
  const [inventoryReport, setInventoryReport] = useState(null);
  const [topClients, setTopClients] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      const [sales, inventory, clients, products] = await Promise.all([
        reportsAPI.getSales(),
        reportsAPI.getInventory(),
        reportsAPI.getTopClients({ limit: 5 }),
        reportsAPI.getTopProducts({ limit: 5 }),
      ]);
      setSalesReport(sales.data);
      setInventoryReport(inventory.data);
      setTopClients(clients.data);
      setTopProducts(products.data);
    } catch (error) {
      console.error('Chyba při načítání reportů:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem 0' }}>Načítání...</div>;
  }

  return (
    <div>
      <h1 style={{ fontSize: '2rem', fontWeight: '700', marginBottom: '2rem', color: '#0f172a' }}>Reporty a Statistiky</h1>

      {/* Sales Report */}
      <div className="card" style={{ marginBottom: '2rem', marginTop: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#1e293b' }}>
          <span style={{ fontSize: '1.5rem' }}>📈</span>
          Tržby
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2rem' }}>
          <div style={{ padding: '1rem', borderRadius: '0.5rem', backgroundColor: '#f8fafc' }}>
            <p style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.5rem', fontWeight: '600' }}>Celkové tržby</p>
            <p style={{ fontSize: '2rem', fontWeight: '700', color: '#1e293b' }}>
              {salesReport.total_revenue.toLocaleString('cs-CZ')} Kč
            </p>
          </div>
          <div style={{ padding: '1rem', borderRadius: '0.5rem', backgroundColor: '#f0fdf4' }}>
            <p style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.5rem', fontWeight: '600' }}>Zaplaceno</p>
            <p style={{ fontSize: '2rem', fontWeight: '700', color: '#10b981' }}>
              {salesReport.paid_revenue.toLocaleString('cs-CZ')} Kč
            </p>
          </div>
          <div style={{ padding: '1rem', borderRadius: '0.5rem', backgroundColor: '#fef2f2' }}>
            <p style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.5rem', fontWeight: '600' }}>Nezaplaceno</p>
            <p style={{ fontSize: '2rem', fontWeight: '700', color: '#dc2626' }}>
              {salesReport.unpaid_revenue.toLocaleString('cs-CZ')} Kč
            </p>
          </div>
        </div>
        <div style={{ marginTop: '2rem', paddingTop: '2rem', borderTop: '1px solid #e2e8f0', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', textAlign: 'center' }}>
          <div>
            <p style={{ fontSize: '0.875rem', color: '#64748b', fontWeight: '600' }}>Celkem faktur</p>
            <p style={{ fontSize: '1.875rem', fontWeight: '700', marginTop: '0.5rem', color: '#1e293b' }}>{salesReport.total_invoices}</p>
          </div>
          <div>
            <p style={{ fontSize: '0.875rem', color: '#64748b', fontWeight: '600' }}>Zaplacených</p>
            <p style={{ fontSize: '1.875rem', fontWeight: '700', color: '#10b981', marginTop: '0.5rem' }}>{salesReport.paid_invoices}</p>
          </div>
          <div>
            <p style={{ fontSize: '0.875rem', color: '#64748b', fontWeight: '600' }}>Nezaplacených</p>
            <p style={{ fontSize: '1.875rem', fontWeight: '700', color: '#dc2626', marginTop: '0.5rem' }}>{salesReport.unpaid_invoices}</p>
          </div>
        </div>
      </div>

      {/* Inventory Report */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#1e293b' }}>
          <Package size={24} style={{ color: '#1e40af' }} />
          Sklad
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2rem' }}>
          <div style={{ padding: '1rem', borderRadius: '0.5rem', backgroundColor: '#f8fafc' }}>
            <p style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.5rem', fontWeight: '600' }}>Celkem produktů</p>
            <p style={{ fontSize: '2rem', fontWeight: '700', color: '#1e293b' }}>{inventoryReport.total_products}</p>
          </div>
          <div style={{ padding: '1rem', borderRadius: '0.5rem', backgroundColor: '#eff6ff' }}>
            <p style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.5rem', fontWeight: '600' }}>Hodnota skladu</p>
            <p style={{ fontSize: '2rem', fontWeight: '700', color: '#1e40af' }}>
              {inventoryReport.total_value.toLocaleString('cs-CZ')} Kč
            </p>
          </div>
          <div style={{ padding: '1rem', borderRadius: '0.5rem', backgroundColor: '#fff7ed' }}>
            <p style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.5rem', fontWeight: '600' }}>Nízký stav skladu</p>
            <p style={{ fontSize: '2rem', fontWeight: '700', color: '#f97316' }}>{inventoryReport.low_stock_items}</p>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '2rem' }} className="report-grid">
        {/* Top Clients */}
        <div className="card">
          <h2 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#1e293b' }}>
            <Users size={24} style={{ color: '#9333ea' }} />
            Top 5 Klientů
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {topClients.map((client, index) => (
              <div key={client.client_id} className="report-item" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '0.75rem', transition: 'all 0.2s' }} onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f1f5f9'; e.currentTarget.style.transform = 'translateX(4px)'; }} onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#f8fafc'; e.currentTarget.style.transform = 'translateX(0)'; }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1 }}>
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '2rem', height: '2rem', backgroundColor: '#f3e8ff', color: '#9333ea', borderRadius: '9999px', fontWeight: '700', fontSize: '0.875rem', flexShrink: 0 }}>
                    {index + 1}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontWeight: '600', color: '#1e293b', margin: 0, wordBreak: 'break-word' }}>{client.client_name}</p>
                    <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: 0 }}>{client.invoice_count} faktur</p>
                  </div>
                </div>
                <p style={{ fontWeight: '700', color: '#9333ea', margin: 0, textAlign: 'right', marginLeft: '1rem', whiteSpace: 'nowrap' }}>
                  {client.total_revenue.toLocaleString('cs-CZ')} Kč
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Top Products */}
        <div className="card">
          <h2 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#1e293b' }}>
            <TrendingUp size={24} style={{ color: '#f97316' }} />
            Top 5 Produktů
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {topProducts.map((product, index) => (
              <div key={product.product_id} className="report-item" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '0.75rem', transition: 'all 0.2s' }} onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f1f5f9'; e.currentTarget.style.transform = 'translateX(4px)'; }} onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#f8fafc'; e.currentTarget.style.transform = 'translateX(0)'; }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1 }}>
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '2rem', height: '2rem', backgroundColor: '#fff7ed', color: '#f97316', borderRadius: '9999px', fontWeight: '700', fontSize: '0.875rem', flexShrink: 0 }}>
                    {index + 1}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontWeight: '600', color: '#1e293b', margin: 0, wordBreak: 'break-word' }}>{product.product_name}</p>
                    <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: 0 }}>{product.total_quantity} ks prodáno</p>
                  </div>
                </div>
                <p style={{ fontWeight: '700', color: '#f97316', margin: 0, textAlign: 'right', marginLeft: '1rem', whiteSpace: 'nowrap' }}>
                  {product.total_revenue.toLocaleString('cs-CZ')} Kč
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Reports;
