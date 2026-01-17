import { useState, useEffect } from 'react';
import { reportsAPI } from '../api';
import { TrendingUp, FileText, Package, Users, AlertCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const styles = `
.dashboard {
  width: 100%;
}

.dashboard h1 {
  font-size: 2rem;
  font-weight: 700;
  margin-bottom: 2rem;
  color: #0f172a;
}

@media (max-width: 768px) {
  .dashboard h1 {
    font-size: 1.5rem;
    margin-bottom: 1.5rem;
  }
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 1rem;
    margin-bottom: 1.5rem;
  }
}

@media (max-width: 480px) {
  .stats-grid {
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }
}

.stat-card {
  background: white;
  border-radius: 0.75rem;
  border: 1px solid #e2e8f0;
  padding: 1.5rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  transition: all 0.3s ease;
}

.stat-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  transform: translateY(-2px);
}

.stat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 0.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon.blue {
  background-color: rgba(30, 64, 175, 0.1);
  color: #1e40af;
}

.stat-icon.green {
  background-color: rgba(16, 185, 129, 0.1);
  color: #10b981;
}

.stat-icon.purple {
  background-color: rgba(147, 51, 234, 0.1);
  color: #9333ea;
}

.stat-icon.orange {
  background-color: rgba(249, 115, 22, 0.1);
  color: #f97316;
}

.stat-title {
  font-size: 0.875rem;
  font-weight: 600;
  color: #64748b;
  margin-bottom: 0.5rem;
}

.stat-value {
  font-size: 2rem;
  font-weight: 700;
  color: #0f172a;
}

.stat-subtitle {
  font-size: 0.875rem;
  color: #94a3b8;
  margin-top: 0.5rem;
}

.alert-section {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1rem;
}

.alert-card {
  background: white;
  border-radius: 0.75rem;
  border: 1px solid #e2e8f0;
  padding: 1.5rem;
  display: flex;
  gap: 1rem;
}

.alert-card.warning {
  background-color: #fffbeb;
  border-color: #fcd34d;
}

.alert-card.danger {
  background-color: #fef2f2;
  border-color: #fecaca;
}

.alert-icon {
  flex-shrink: 0;
  margin-top: 0.25rem;
}

.alert-icon.warning {
  color: #d97706;
}

.alert-icon.danger {
  color: #dc2626;
}

.alert-content h3 {
  font-weight: 700;
  margin: 0 0 0.5rem 0;
}

.alert-content.warning h3 {
  color: #92400e;
}

.alert-content.danger h3 {
  color: #7f1d1d;
}

.alert-content p {
  font-size: 0.875rem;
  margin: 0;
}

.alert-content.warning p {
  color: #b45309;
}

.alert-content.danger p {
  color: #991b1b;
}

.chart-container {
  background: white;
  border-radius: 0.75rem;
  border: 1px solid #e2e8f0;
  padding: 1.5rem;
  margin-bottom: 2rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.chart-container h2 {
  font-size: 1.25rem;
  font-weight: 700;
  margin: 0 0 1.5rem 0;
  color: #0f172a;
}

@media (max-width: 768px) {
  .chart-container {
    padding: 1rem;
    margin-bottom: 1.5rem;
  }

  .chart-container h2 {
    font-size: 1.1rem;
    margin-bottom: 1rem;
  }
}

@media (max-width: 480px) {
  .chart-container {
    padding: 0.75rem;
  }

  .chart-container h2 {
    font-size: 1rem;
    margin-bottom: 0.75rem;
  }
}

.alert-section {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1rem;
}

@media (max-width: 768px) {
  .alert-section {
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }
}
`;

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [monthlyData, setMonthlyData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
    loadMonthlyStats();
  }, []);

  const loadDashboard = async () => {
    try {
      const response = await reportsAPI.getDashboard();
      setStats(response.data);
    } catch (error) {
      console.error('Chyba při načítání dashboardu:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMonthlyStats = async () => {
    try {
      const response = await reportsAPI.getMonthlyStats({ months: 6 });
      setMonthlyData(response.data);
    } catch (error) {
      console.error('Chyba při načítání měsíčních statistik:', error);
    }
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem 0' }}>Načítání...</div>;
  }

  return (
    <>
      <style>{styles}</style>
      <div className="dashboard">
        <h1>Přehled</h1>

        {/* Stats Grid */}
        <div className="stats-grid">
          <StatCard
            title="Celkové tržby"
            value={`${stats?.revenue?.total?.toLocaleString('cs-CZ')} Kč`}
            icon={TrendingUp}
            color="blue"
            subtitle={`Zaplaceno: ${stats?.revenue?.paid?.toLocaleString('cs-CZ')} Kč`}
          />
          <StatCard
            title="Faktury"
            value={stats?.invoices?.total || 0}
            icon={FileText}
            color="green"
            subtitle={`Nezaplacené: ${stats?.invoices?.unpaid || 0}`}
          />
          <StatCard
            title="Produkty"
            value={stats?.products?.total || 0}
            icon={Package}
            color="purple"
            subtitle={`Nízký sklad: ${stats?.products?.low_stock || 0}`}
          />
          <StatCard
            title="Klienti"
            value={stats?.clients?.total || 0}
            icon={Users}
            color="orange"
          />
        </div>

        {/* Chart */}
        {monthlyData.length > 0 && (
          <div className="chart-container">
            <h2>Tržby za posledních 6 měsíců</h2>
            <ResponsiveContainer width="100%" height={window.innerWidth <= 480 ? 250 : 300}>
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis 
                  dataKey="month" 
                  stroke="#64748b" 
                  style={{ fontSize: '12px' }}
                  tick={{ fontSize: window.innerWidth <= 480 ? 10 : 12 }}
                />
                <YAxis 
                  stroke="#64748b" 
                  style={{ fontSize: '12px' }}
                  tick={{ fontSize: window.innerWidth <= 480 ? 10 : 12 }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '12px',
                    fontSize: '12px'
                  }}
                  formatter={(value) => `${value.toLocaleString('cs-CZ')} Kč`}
                />
                <Legend />
                <Bar 
                  dataKey="revenue" 
                  fill="#1e40af"
                  name="Celkové tržby"
                  radius={[8, 8, 0, 0]}
                />
                <Bar 
                  dataKey="paid" 
                  fill="#10b981"
                  name="Zaplaceno"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Alerts */}
        <div className="alert-section">
          {stats?.invoices?.unpaid > 0 && (
            <div className="alert-card warning">
              <div className="alert-icon warning">
                <AlertCircle size={20} />
              </div>
              <div className="alert-content warning">
                <h3>Máte {stats.invoices.unpaid} nezaplacené faktury</h3>
                <p>Celková částka k zaplacení: {stats.revenue.unpaid?.toLocaleString('cs-CZ')} Kč</p>
              </div>
            </div>
          )}

          {stats?.products?.low_stock > 0 && (
            <div className="alert-card danger">
              <div className="alert-icon danger">
                <AlertCircle size={20} />
              </div>
              <div className="alert-content danger">
                <h3>{stats.products.low_stock} produktů má nízký stav skladu</h3>
                <p>Zkontrolujte sklad a objednejte nové zásoby</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function StatCard({ title, value, icon: Icon, color, subtitle }) {
  return (
    <div className="stat-card">
      <div className="stat-header">
        <div className={`stat-icon ${color}`}>
          <Icon size={24} />
        </div>
      </div>
      <h3 className="stat-title">{title}</h3>
      <p className="stat-value">{value}</p>
      {subtitle && <p className="stat-subtitle">{subtitle}</p>}
    </div>
  );
}

export default Dashboard;
