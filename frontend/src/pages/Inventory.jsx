import { useState, useEffect } from 'react';
import { inventoryAPI, productsAPI } from '../api';
import { Plus, TrendingUp, TrendingDown, Settings } from 'lucide-react';

function Inventory() {
  const [transactions, setTransactions] = useState([]);
  const [stockLevels, setStockLevels] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [transRes, stockRes, prodRes] = await Promise.all([
        inventoryAPI.getTransactions({ limit: 50 }),
        inventoryAPI.getStockLevels(),
        productsAPI.getAll(),
      ]);
      setTransactions(transRes.data);
      setStockLevels(stockRes.data);
      setProducts(prodRes.data);
    } catch (error) {
      console.error('Chyba při načítání dat:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTypeIcon = (type) => {
    if (type === 'in') return <TrendingUp size={16} className="text-green-600" />;
    if (type === 'out') return <TrendingDown size={16} className="text-red-600" />;
    return <Settings size={16} className="text-gray-600" />;
  };

  const getTypeLabel = (type) => {
    return { in: 'Příjem', out: 'Výdej', adjustment: 'Oprava' }[type];
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Sklad</h1>
        <button
          onClick={() => setShowModal(true)}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus size={20} />
          Nový pohyb
        </button>
      </div>

      {/* Stock Levels */}
      <div className="card mb-6" style={{ marginTop: '2rem', marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '1.5rem', color: '#1e293b' }}>Aktuální stavy</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
          {stockLevels.map((item) => (
            <div key={item.product_id} style={{ border: '1px solid #e2e8f0', borderRadius: '0.75rem', padding: '1.25rem', transition: 'all 0.3s' }} onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.08)'; e.currentTarget.style.transform = 'translateY(-2px)'; }} onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.transform = 'translateY(0)'; }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: '600', color: '#1e293b', margin: 0 }}>{item.product_name}</p>
                  <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.25rem', margin: 0 }}>{item.sku}</p>
                </div>
                {item.is_low_stock && (
                  <span style={{ fontSize: '0.75rem', backgroundColor: '#fef2f2', color: '#991b1b', padding: '0.25rem 0.5rem', borderRadius: '0.375rem', fontWeight: '600', whiteSpace: 'nowrap', marginLeft: '0.5rem' }}>
                    Nízký stav
                  </span>
                )}
              </div>
              <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.875rem', fontWeight: '700', color: '#1e293b' }}>{item.current_stock}</span>
                <span style={{ fontSize: '0.875rem', color: '#64748b' }}>{item.unit}</span>
                <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginLeft: 'auto' }}>Min: {item.min_stock}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Transaction History */}
      <div className="card" style={{ marginTop: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '1.5rem', color: '#1e293b' }}>Historie pohybů</h2>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem 0' }}>Načítání...</div>
        ) : transactions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 0', color: '#64748b' }}>Žádné pohyby</div>
        ) : (
          <div className="table-container">
            <table className="table-wrapper" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
                  <th style={{ textAlign: 'left', padding: '1rem', fontWeight: '700', color: '#334155', fontSize: '0.875rem' }}>Datum</th>
                  <th style={{ textAlign: 'left', padding: '1rem', fontWeight: '700', color: '#334155', fontSize: '0.875rem' }}>Typ</th>
                  <th style={{ textAlign: 'left', padding: '1rem', fontWeight: '700', color: '#334155', fontSize: '0.875rem' }}>Produkt</th>
                  <th style={{ textAlign: 'right', padding: '1rem', fontWeight: '700', color: '#334155', fontSize: '0.875rem' }}>Množství</th>
                  <th style={{ textAlign: 'left', padding: '1rem', fontWeight: '700', color: '#334155', fontSize: '0.875rem' }}>Poznámka</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((trans) => {
                  const product = products.find(p => p.id === trans.product_id);
                  return (
                    <tr key={trans.id} style={{ borderBottom: '1px solid #e2e8f0', transition: 'background-color 0.2s' }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f1f5f9'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                      <td style={{ padding: '1.25rem 1rem', fontSize: '0.875rem', color: '#64748b' }} data-label="Datum">
                        {new Date(trans.created_at).toLocaleString('cs-CZ')}
                      </td>
                      <td style={{ padding: '1.25rem 1rem' }} data-label="Typ">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          {getTypeIcon(trans.transaction_type)}
                          <span style={{ fontSize: '0.875rem' }}>{getTypeLabel(trans.transaction_type)}</span>
                        </div>
                      </td>
                      <td style={{ padding: '1.25rem 1rem', fontWeight: '500', color: '#1e293b' }} data-label="Produkt">{product?.name || 'Neznámý produkt'}</td>
                      <td style={{ padding: '1.25rem 1rem', textAlign: 'right', fontWeight: '700', color: trans.transaction_type === 'in' ? '#10b981' : '#dc2626' }} data-label="Množství">
                        {trans.transaction_type === 'in' && '+'}
                        {trans.transaction_type === 'out' && '-'}
                        {trans.quantity}
                      </td>
                      <td style={{ padding: '1.25rem 1rem', fontSize: '0.875rem', color: '#64748b' }} data-label="Poznámka">{trans.note || '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <TransactionModal
          products={products}
          onClose={() => setShowModal(false)}
          onSave={() => { setShowModal(false); loadData(); }}
        />
      )}
    </div>
  );
}

function TransactionModal({ products, onClose, onSave }) {
  const [formData, setFormData] = useState({
    product_id: '',
    transaction_type: 'in',
    quantity: '',
    note: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      await inventoryAPI.createTransaction({
        ...formData,
        quantity: parseInt(formData.quantity),
      });
      onSave();
    } catch (error) {
      alert('Chyba: ' + (error.response?.data?.detail || error.message));
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-lg w-full">
        <div className="p-6 border-b border-gray-200" style={{ marginTop: '2rem' }}>
          <h2 className="text-2xl font-bold">
            Nový skladový pohyb
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6" style={{ marginTop: '2rem' }}>
          <div style={{ marginBottom: '1.5rem' }}>
            <label className="label" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>Produkt *</label>
            <select
              className="input"
              required
              value={formData.product_id}
              onChange={(e) => setFormData({ ...formData, product_id: e.target.value })}
            >
              <option value="">Vyberte produkt</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.stock_quantity} {product.unit})
                </option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label className="label" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>Typ pohybu *</label>
            <select
              className="input"
              value={formData.transaction_type}
              onChange={(e) => setFormData({ ...formData, transaction_type: e.target.value })}
            >
              <option value="in">Příjem</option>
              <option value="out">Výdej</option>
              <option value="adjustment">Inventurní oprava</option>
            </select>
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label className="label" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>Množství *</label>
            <input
              type="number"
              className="input"
              required
              min="1"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
            />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label className="label" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>Poznámka</label>
            <textarea
              className="input"
              rows="2"
              value={formData.note}
              onChange={(e) => setFormData({ ...formData, note: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', paddingTop: '1.5rem', borderTop: '1px solid #e2e8f0' }}>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Uložit</button>
            <button type="button" onClick={onClose} className="btn btn-secondary" style={{ flex: 1 }}>Zrušit</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Inventory;
