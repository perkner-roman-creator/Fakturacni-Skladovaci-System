import { useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, FileText, Package, Users, BarChart3, Warehouse, Menu, X } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Invoices from './pages/Invoices';
import Products from './pages/Products';
import Clients from './pages/Clients';
import Inventory from './pages/Inventory';
import Reports from './pages/Reports';
import './App.css';
import './styles/responsive.css';
import './styles/date-inputs.css';

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleNavClick = () => {
    if (window.innerWidth <= 768) {
      setSidebarOpen(false);
    }
  };

  return (
    <BrowserRouter>
      <div className="app-container">
        {/* Sidebar */}
        <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
          <div className="sidebar-header">
            <h1>Fakturační & Skladovací Systém</h1>
            <p>Verze 2.0.0</p>
          </div>
          
          <nav className="sidebar-nav">
            <NavLink to="/" icon={LayoutDashboard} onNavigate={handleNavClick}>Přehled</NavLink>
            <NavLink to="/invoices" icon={FileText} onNavigate={handleNavClick}>Faktury</NavLink>
            <NavLink to="/clients" icon={Users} onNavigate={handleNavClick}>Klienti</NavLink>
            <NavLink to="/products" icon={Package} onNavigate={handleNavClick}>Produkty</NavLink>
            <NavLink to="/inventory" icon={Warehouse} onNavigate={handleNavClick}>Sklad</NavLink>
            <NavLink to="/reports" icon={BarChart3} onNavigate={handleNavClick}>Reporty</NavLink>
          </nav>
          
          <div className="sidebar-footer">
            <p>© 2026</p>
          </div>
        </aside>

        {/* Main Content */}
        <main className="main-content">
          <header className="top-bar">
            <button 
              className="toggle-btn"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </header>

          <div className="content-wrapper">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/invoices" element={<Invoices />} />
              <Route path="/clients" element={<Clients />} />
              <Route path="/products" element={<Products />} />
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/reports" element={<Reports />} />
            </Routes>
          </div>
        </main>
      </div>
    </BrowserRouter>
  );
}

function NavLink({ to, icon: Icon, children, onNavigate }) {
  const location = useLocation();
  const isActive = location.pathname === to;
  const handleClick = () => {
    if (onNavigate) onNavigate();
  };
  
  return (
    <Link
      to={to}
      className={`nav-link ${isActive ? 'active' : ''}`}
      onClick={handleClick}
    >
      <Icon size={20} />
      <span>{children}</span>
    </Link>
  );
}

export default App;
