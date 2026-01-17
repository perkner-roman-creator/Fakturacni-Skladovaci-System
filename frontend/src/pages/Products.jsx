import { useState, useEffect } from 'react';
import { productsAPI } from '../api';
import { Plus, Search, Edit, Trash2, AlertTriangle } from 'lucide-react';

function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadProducts();
  }, [searchTerm]);

  const loadProducts = async () => {
    try {
      const response = await productsAPI.getAll({ search: searchTerm });
      setProducts(response.data);
    } catch (error) {
      console.error('Chyba při načítání produktů:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Opravdu chcete smazat tento produkt?')) return;
    
    try {
      await productsAPI.delete(id);
      loadProducts();
    } catch (error) {
      alert('Chyba při mazání: ' + (error.response?.data?.detail || error.message));
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Produkty</h1>
        <button
          onClick={() => { setEditingProduct(null); setShowModal(true); }}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus size={20} />
          Nový produkt
        </button>
      </div>

      <div className="card mb-6" style={{ marginTop: '2rem' }}>
        <div style={{ position: 'relative' }}>
          <Search style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#9ca3b8', zIndex: 10 }} size={20} />
          <input
            type="text"
            placeholder="Hledat produkty..."
            className="input"
            style={{ paddingLeft: '2.5rem', width: '100%' }}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="card" style={{ marginBottom: '2rem' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem 0' }}>Načítání...</div>
        ) : products.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 0', color: '#64748b' }}>Žádné produkty</div>
        ) : (
          <div className="table-container">
            <table className="table-wrapper" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
                  <th style={{ textAlign: 'left', padding: '1rem', fontWeight: '700', color: '#334155', fontSize: '0.875rem' }}>Název</th>
                  <th style={{ textAlign: 'left', padding: '1rem', fontWeight: '700', color: '#334155', fontSize: '0.875rem' }}>SKU</th>
                  <th style={{ textAlign: 'right', padding: '1rem', fontWeight: '700', color: '#334155', fontSize: '0.875rem' }}>Cena</th>
                  <th style={{ textAlign: 'right', padding: '1rem', fontWeight: '700', color: '#334155', fontSize: '0.875rem' }}>Sklad</th>
                  <th style={{ textAlign: 'center', padding: '1rem', fontWeight: '700', color: '#334155', fontSize: '0.875rem' }}>Jednotka</th>
                  <th style={{ textAlign: 'right', padding: '1rem', fontWeight: '700', color: '#334155', fontSize: '0.875rem' }}>Akce</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id} style={{ borderBottom: '1px solid #e2e8f0', transition: 'background-color 0.2s' }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f1f5f9'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                    <td style={{ padding: '1.25rem 1rem', fontWeight: '500', color: '#1e293b' }} data-label="Název">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {product.stock_quantity <= product.min_stock && (
                          <AlertTriangle size={16} style={{ color: '#dc2626', flexShrink: 0 }} />
                        )}
                        {product.name}
                      </div>
                    </td>
                    <td style={{ padding: '1.25rem 1rem', color: '#64748b' }} data-label="SKU">{product.sku || '-'}</td>
                    <td style={{ padding: '1.25rem 1rem', textAlign: 'right', fontWeight: '500' }} data-label="Cena">
                      {product.price.toLocaleString('cs-CZ')} Kč
                    </td>
                    <td style={{ padding: '1.25rem 1rem', textAlign: 'right', color: product.stock_quantity <= product.min_stock ? '#dc2626' : '#64748b', fontWeight: product.stock_quantity <= product.min_stock ? '700' : '400' }} data-label="Sklad">
                      {product.stock_quantity}
                    </td>
                    <td style={{ padding: '1.25rem 1rem', textAlign: 'center', color: '#64748b' }} data-label="Jednotka">{product.unit}</td>
                    <td style={{ padding: '1.25rem 1rem', textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                        <button
                          onClick={() => { setEditingProduct(product); setShowModal(true); }}
                          className="btn-icon"
                          style={{ padding: '0.5rem', backgroundColor: 'transparent', border: 'none', color: '#1e40af', cursor: 'pointer', borderRadius: '0.5rem', transition: 'background-color 0.2s' }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#eff6ff'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(product.id)}
                          className="btn-icon"
                          style={{ padding: '0.5rem', backgroundColor: 'transparent', border: 'none', color: '#dc2626', cursor: 'pointer', borderRadius: '0.5rem', transition: 'background-color 0.2s' }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#fef2f2'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <ProductModal
          product={editingProduct}
          onClose={() => setShowModal(false)}
          onSave={() => { setShowModal(false); loadProducts(); }}
        />
      )}
    </div>
  );
}

function ProductModal({ product, onClose, onSave }) {
  const [formData, setFormData] = useState({
    name: product?.name || '',
    sku: product?.sku || '',
    description: product?.description || '',
    unit: product?.unit || 'ks',
    price: product?.price || '',
    stock_quantity: product?.stock_quantity || 0,
    min_stock: product?.min_stock || 0,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const data = {
        ...formData,
        price: parseFloat(formData.price),
        stock_quantity: parseInt(formData.stock_quantity),
        min_stock: parseInt(formData.min_stock),
      };
      
      if (product) {
        await productsAPI.update(product.id, data);
      } else {
        await productsAPI.create(data);
      }
      onSave();
    } catch (error) {
      alert('Chyba: ' + (error.response?.data?.detail || error.message));
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200" style={{ marginTop: '2rem' }}>
          <h2 className="text-2xl font-bold">
            {product ? 'Upravit produkt' : 'Nový produkt'}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6" style={{ marginTop: '2rem' }}>
          <div style={{ marginBottom: '1.5rem' }}>
            <label className="label" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>Název *</label>
            <input
              type="text"
              className="input"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
            <div>
              <label className="label" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>SKU</label>
              <input
                type="text"
                className="input"
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
              />
            </div>
            <div>
              <label className="label" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>Jednotka</label>
              <select
                className="input"
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              >
                <option value="ks">ks</option>
                <option value="hod">hod</option>
                <option value="měsíc">měsíc</option>
                <option value="rok">rok</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label className="label" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>Popis</label>
            <textarea
              className="input"
              rows="2"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
            <div>
              <label className="label" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>Cena *</label>
              <input
                type="number"
                step="0.01"
                className="input"
                required
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              />
            </div>
            <div>
              <label className="label" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>Skladem</label>
              <input
                type="number"
                className="input"
                value={formData.stock_quantity}
                onChange={(e) => setFormData({ ...formData, stock_quantity: e.target.value })}
              />
            </div>
            <div>
              <label className="label" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>Min. sklad</label>
              <input
                type="number"
                className="input"
                value={formData.min_stock}
                onChange={(e) => setFormData({ ...formData, min_stock: e.target.value })}
              />
            </div>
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

export default Products;
