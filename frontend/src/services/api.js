import axios from 'axios';

// Base API instance — update baseURL when backend is ready
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle 401 responses globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ---- Auth ----
export const loginUser = (credentials) => api.post('/login', credentials);

// ---- Visitors ----
export const registerVisitor = (data) => api.post('/register', data);
export const checkinVisitor = (qrData) => api.post('/checkin', qrData);
export const checkoutVisitor = (qrData) => api.post('/checkout', qrData);

// ---- Dashboard ----
export const getDashboardData = (params) => api.get('/dashboard', { params });
export const getAnalyticsData = () => api.get('/analytics');
export const deleteVisitor = (id) => api.delete(`/visitor/${id}`);

// ---- Bulk Registration ----
export const bulkRegisterVisitors = (formData) =>
  api.post('/bulk-register', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    responseType: 'blob'
  });

export default api;
