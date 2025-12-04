import axios from 'axios';

export const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Products API
export const productsAPI = {
  getAll: (params) => api.get('/products', { params }),
  getById: (id) => api.get(`/products/${id}`),
  getByCategory: (category) => api.get(`/products/category/${category}`),
  checkAvailability: (id, country) => api.get(`/products/${id}/availability`, { params: { country } })
};

// Orders API
export const ordersAPI = {
  create: (orderData) => api.post('/orders', orderData),
  getById: (id) => api.get(`/orders/${id}`),
  getUserOrders: () => api.get('/orders/'),
  updateStatus: (id, status) => api.put(`/orders/${id}/status`, { status }),
  getAll: (params) => api.get('/orders', { params }),
  validatePromo: (code) => api.post(`/orders/validate-promo?code=${encodeURIComponent(code)}`),
};

// Reservations API
export const reservationsAPI = {
  create: (reservationData) => api.post('/reservations', reservationData),
  getById: (id) => api.get(`/reservations/${id}`),
  getUserReservations: () => api.get('/reservations'),
  getAvailableSlots: (date) => api.get('/reservations/slots', { params: { date } }),
  cancel: (id) => api.delete(`/reservations/${id}`)
};

// Auth API
export const authAPI = {
  login: (credentials) => {
    const formData = new FormData();
    formData.append('username', credentials.email);
    formData.append('password', credentials.password);
    return api.post('/auth/login', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  register: (userData) => api.post('/auth/register', userData),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (userData) => api.put('/auth/profile', userData)
};

// Admin API
export const adminAPI = {
  // Products management
  getProducts: () => api.get('/products'),
  createProduct: (productData) => api.post('/products', productData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  updateProduct: (id, productData) => api.put(`/products/${id}`, productData),
  deleteProduct: (id) => api.delete(`/products/${id}`),

  // Discounts management
  getDiscounts: () => api.get('/admin/discounts'),
  createDiscount: (discountData) => api.post('/admin/discounts', discountData),
  updateDiscount: (id, discountData) => api.put(`/admin/discounts/${id}`, discountData),
  deleteDiscount: (id) => api.delete(`/admin/discounts/${id}`),

  // Promo codes
  getPromoCodes: () => api.get('/admin/promo-codes'),
  createPromoCode: (promoData) => api.post('/admin/promo-codes', promoData),
  deletePromoCode: (id) => api.delete(`/admin/promo-codes/${id}`),
  validatePromo: (code) => api.post(`/orders/validate-promo?code=${encodeURIComponent(code)}`),

  // VAT & Regions
  getRegions: () => api.get('/admin/regions'),
  updateRegion: (code, regionData) => api.put(`/admin/regions/${code}`, regionData),

  // Orders management
  getAllOrders: (params) => api.get('/admin/orders', { params }),
  updateOrderStatus: (id, status) => api.put(`/admin/orders/${id}/status`, { status })
};

// Analytics API
export const analyticsAPI = {
  getSalesByRegion: (params) => api.get('/analytics/sales-by-region', { params }),
  getSalesByMonth: (params) => api.get('/analytics/sales-by-month', { params })
};

export const discountAPI = {
  getProductDiscount: (productId, country) => api.get(`/discounts/get-product-discount/${productId}/${country}`)
}

export default api;

