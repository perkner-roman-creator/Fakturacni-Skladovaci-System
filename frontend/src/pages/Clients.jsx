import { useState, useEffect } from 'react';
import { clientsAPI } from '../api';
import { Plus, Search, Edit, Trash2 } from 'lucide-react';

function Clients() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    try {
      const response = await clientsAPI.getAll({ search: searchTerm });
      setClients(response.data);
    } catch (error) {
      console.error('Chyba při načítání klientů:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Opravdu chcete smazat tohoto klienta?')) return;
    
    try {
      await clientsAPI.delete(id);
      loadClients();
    } catch (error) {
      alert('Chyba při mazání: ' + (error.response?.data?.detail || error.message));
    }
  };

  const handleEdit = (client) => {
    setEditingClient(client);
    setShowModal(true);
  };

  const handleAdd = () => {
    setEditingClient(null);
    setShowModal(true);
  };

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Klienti</h1>
        <button onClick={handleAdd} className="btn btn-primary flex items-center gap-2">
          <Plus size={20} />
          Nový klient
        </button>
      </div>

      {/* Search */}
      <div className="card mb-6" style={{ marginTop: '2rem' }}>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Hledat klienty..."
            className="input pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && loadClients()}
          />
        </div>
      </div>

      {/* Clients Table */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        {loading ? (
          <div className="text-center py-12">Načítání...</div>
        ) : clients.length === 0 ? (
          <div className="text-center py-12 text-gray-500">Žádní klienti</div>
        ) : (
          <div className="table-container">
            <table className="table-wrapper w-full" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
                  <th style={{ textAlign: 'left', padding: '1rem', fontWeight: '700', color: '#334155', fontSize: '0.875rem' }}>Název</th>
                  <th style={{ textAlign: 'left', padding: '1rem', fontWeight: '700', color: '#334155', fontSize: '0.875rem' }}>IČO</th>
                  <th style={{ textAlign: 'left', padding: '1rem', fontWeight: '700', color: '#334155', fontSize: '0.875rem' }}>Email</th>
                  <th style={{ textAlign: 'left', padding: '1rem', fontWeight: '700', color: '#334155', fontSize: '0.875rem' }}>Telefon</th>
                  <th style={{ textAlign: 'right', padding: '1rem', fontWeight: '700', color: '#334155', fontSize: '0.875rem' }}>Akce</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((client) => (
                  <tr key={client.id} style={{ borderBottom: '1px solid #e2e8f0', transition: 'background-color 0.2s' }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f1f5f9'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                    <td style={{ padding: '1.25rem 1rem', fontWeight: '500', color: '#1e293b' }} data-label="Název">{client.name}</td>
                    <td style={{ padding: '1.25rem 1rem', color: '#64748b' }} data-label="IČO">{client.ico || '-'}</td>
                    <td style={{ padding: '1.25rem 1rem', color: '#64748b' }} data-label="Email">{client.email || '-'}</td>
                    <td style={{ padding: '1.25rem 1rem', color: '#64748b' }} data-label="Telefon">{client.phone || '-'}</td>
                    <td style={{ padding: '1.25rem 1rem', textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                        <button
                          onClick={() => handleEdit(client)}
                          className="btn-icon"
                          style={{ padding: '0.5rem', backgroundColor: 'transparent', border: 'none', color: '#1e40af', cursor: 'pointer', borderRadius: '0.5rem', transition: 'background-color 0.2s' }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#eff6ff'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(client.id)}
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

      {/* Modal */}
      {showModal && (
        <ClientModal
          client={editingClient}
          onClose={() => setShowModal(false)}
          onSave={() => {
            setShowModal(false);
            loadClients();
          }}
        />
      )}
    </div>
  );
}

function ClientModal({ client, onClose, onSave }) {
  const [formData, setFormData] = useState({
    name: client?.name || '',
    email: client?.email || '',
    phone: client?.phone || '',
    address: client?.address || '',
    ico: client?.ico || '',
    dic: client?.dic || '',
    note: client?.note || '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (client) {
        await clientsAPI.update(client.id, formData);
      } else {
        await clientsAPI.create(formData);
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
            {client ? 'Upravit klienta' : 'Nový klient'}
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
              <label className="label" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>IČO</label>
              <input
                type="text"
                className="input"
                value={formData.ico}
                onChange={(e) => setFormData({ ...formData, ico: e.target.value })}
              />
            </div>
            <div>
              <label className="label" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>DIČ</label>
              <input
                type="text"
                className="input"
                value={formData.dic}
                onChange={(e) => setFormData({ ...formData, dic: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
            <div>
              <label className="label" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>Email</label>
              <input
                type="email"
                className="input"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div>
              <label className="label" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>Telefon</label>
              <input
                type="tel"
                className="input"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label className="label" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>Adresa</label>
            <textarea
              className="input"
              rows="2"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label className="label" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: '600' }}>Poznámka</label>
            <textarea
              className="input"
              rows="3"
              value={formData.note}
              onChange={(e) => setFormData({ ...formData, note: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', paddingTop: '1.5rem', borderTop: '1px solid #e2e8f0' }}>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
              Uložit
            </button>
            <button type="button" onClick={onClose} className="btn btn-secondary" style={{ flex: 1 }}>
              Zrušit
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Clients;
