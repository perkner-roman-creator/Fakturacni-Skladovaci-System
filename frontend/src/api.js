import axios from 'axios';

// Dynamické přiřazení API URL - na mobilu používáme IP, na PC localhost
const getApiBaseUrl = () => {
  const currentHost = window.location.hostname;
  const currentProtocol = window.location.protocol;
  
  let apiUrl;
  
  // Pokud je localhost, zkusíme přímo localhost
  if (currentHost === 'localhost' || currentHost === '127.0.0.1') {
    apiUrl = 'http://localhost:8000/api';
  } else {
    // Network IP - backend bude na stejné IP
    apiUrl = `${currentProtocol}//${currentHost}:8000/api`;
  }
  
  console.log(`📡 API Base URL: ${apiUrl}`);
  return apiUrl;
};

const API_BASE_URL = getApiBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Error interceptor pro debugging
api.interceptors.response.use(
  response => response,
  error => {
    if (error.message === 'Network Error') {
      console.error('❌ Nemohu se připojit k backendu:', API_BASE_URL);
    }
    return Promise.reject(error);
  }
);

// Clients API
export const clientsAPI = {
  getAll: (params) => api.get('/clients', { params }),
  getOne: (id) => api.get(`/clients/${id}`),
  create: (data) => api.post('/clients', data),
  update: (id, data) => api.put(`/clients/${id}`, data),
  delete: (id) => api.delete(`/clients/${id}`),
};

// Products API
export const productsAPI = {
  getAll: (params) => api.get('/products', { params }),
  getOne: (id) => api.get(`/products/${id}`),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
};

// Invoices API
export const invoicesAPI = {
  getAll: (params) => api.get('/invoices', { params }),
  getOne: (id) => api.get(`/invoices/${id}`),
  create: (data) => api.post('/invoices', data),
  update: (id, data) => api.put(`/invoices/${id}`, data),
  delete: (id) => api.delete(`/invoices/${id}`),
  addPayment: (id, data) => api.post(`/invoices/${id}/payments`, data),
  getPayments: (id) => api.get(`/invoices/${id}/payments`),
};

// Inventory API
export const inventoryAPI = {
  getTransactions: (params) => api.get('/inventory/transactions', { params }),
  createTransaction: (data) => api.post('/inventory/transactions', data),
  getStockLevels: (params) => api.get('/inventory/stock-levels', { params }),
};

// Reports API
export const reportsAPI = {
  getSales: (params) => api.get('/reports/sales', { params }),
  getInventory: () => api.get('/reports/inventory'),
  getTopClients: (params) => api.get('/reports/top-clients', { params }),
  getTopProducts: (params) => api.get('/reports/top-products', { params }),
  getDashboard: () => api.get('/reports/dashboard'),
  getMonthlyStats: (params) => api.get('/reports/monthly-stats', { params }),
};

export default api;
