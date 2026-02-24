import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API_BASE = `${BACKEND_URL}/api`;

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  // Check for admin token first (for admin routes)
  const adminToken = localStorage.getItem('admin_token');
  const userToken = localStorage.getItem('token');
  
  // Use admin token for admin routes, otherwise user token
  const token = config.url.includes('/admin') ? adminToken : (adminToken || userToken);
  
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// API functions
export const perfumeApi = {
  getAll: (params) => api.get('/perfumes', { params }),
  getById: (id) => api.get(`/perfumes/${id}`),
  getFeatured: () => api.get('/perfumes', { params: { is_featured: true } }),
  getPromotions: () => api.get('/perfumes', { params: { is_promotion: true } }),
  getRatings: (id) => api.get(`/perfumes/${id}/ratings`),
  vote: (id, data) => api.post(`/perfumes/${id}/ratings`, data),
  getComments: (id) => api.get(`/perfumes/${id}/comments`),
  addComment: (id, data) => api.post(`/perfumes/${id}/comments`, data),
};

export const leadApi = {
  create: (data) => api.post('/leads', data),
  trackView: (leadId, perfumeId) => api.post(`/leads/${leadId}/view-product?perfume_id=${perfumeId}`),
  subscribe: (leadId, email) => api.post(`/leads/${leadId}/subscribe?email=${email}`),
};

export const cartApi = {
  create: (leadId, userId) => api.post('/cart', { lead_id: leadId, user_id: userId }),
  get: (cartId) => api.get(`/cart/${cartId}`),
  addItem: (cartId, item) => api.post(`/cart/${cartId}/items`, item),
  removeItem: (cartId, perfumeId) => api.delete(`/cart/${cartId}/items/${perfumeId}`),
};

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
};

export const adminAuthApi = {
  login: (data) => api.post('/admin/auth/login', data),
  setup: (data) => api.post('/admin/auth/setup', data),
};

export const adminApi = {
  // Perfumes
  createPerfume: (data) => api.post('/admin/perfumes', data),
  updatePerfume: (id, data) => api.put(`/admin/perfumes/${id}`, data),
  deletePerfume: (id) => api.delete(`/admin/perfumes/${id}`),
  
  // Leads
  getLeads: (params) => api.get('/admin/leads', { params }),
  getLeadStats: () => api.get('/admin/leads/stats'),
  
  // Promotions
  getPromotions: () => api.get('/admin/promotions'),
  createPromotion: (data) => api.post('/admin/promotions', data),
  updatePromotion: (id, data) => api.put(`/admin/promotions/${id}`, data),
  deletePromotion: (id) => api.delete(`/admin/promotions/${id}`),
  
  // Orders
  getOrders: (params) => api.get('/admin/orders', { params }),
  updateOrderStatus: (id, status) => api.put(`/admin/orders/${id}/status?status=${status}`),
  
  // Settings
  getSettings: () => api.get('/admin/settings'),
  updateSettings: (data) => api.put('/admin/settings', data),
  testMercadoPago: () => api.post('/admin/settings/test-mercadopago'),
  testCora: () => api.post('/admin/settings/test-cora'),
  testEmail: (email) => api.post(`/admin/settings/test-email?test_email=${email}`),
  
  // Dashboard
  getStats: () => api.get('/admin/dashboard/stats'),
  
  // Users
  getUsers: (params) => api.get('/admin/users', { params }),
  addUserPoints: (userId, points, description) => 
    api.put(`/admin/users/${userId}/add-points?points=${points}&description=${description}`),
  
  // Comments (moderation)
  getComments: (params) => api.get('/admin/comments', { params }),
  approveComment: (id) => api.put(`/admin/comments/${id}/approve`),
  rejectComment: (id, reason) => api.put(`/admin/comments/${id}/reject${reason ? `?reason=${reason}` : ''}`),
  
  // Loyalty
  getLoyaltyLevels: () => api.get('/admin/loyalty/levels'),
  updateLoyaltyLevel: (id, data) => api.put(`/admin/loyalty/levels/${id}`, data),
  
  // Campaigns
  getCampaigns: (params) => api.get('/admin/campaigns', { params }),
  createCampaign: (data) => api.post('/admin/campaigns', data),
  sendCampaign: (id) => api.post(`/admin/campaigns/${id}/send`),
  
  // Coupons
  getCoupons: (params) => api.get('/admin/coupons', { params }),
  createCoupon: (data) => api.post('/admin/coupons', data),
  updateCoupon: (id, data) => api.put(`/admin/coupons/${id}`, data),
  deleteCoupon: (id) => api.delete(`/admin/coupons/${id}`),
  toggleCoupon: (id) => api.put(`/admin/coupons/${id}/toggle`),
  
  // Reports
  getSalesReport: (params) => api.get('/admin/reports/sales', { params }),
  getLeadsReport: (params) => api.get('/admin/reports/leads', { params }),
  
  // WhatsApp/WAHA
  getWhatsAppStatus: () => api.get('/admin/whatsapp/status'),
  testWhatsApp: (phone, message) => api.post(`/admin/whatsapp/test?phone=${phone}&message=${message}`),
  getWhatsAppMessages: (params) => api.get('/admin/whatsapp/messages', { params }),
  
  // Order Tracking
  addOrderTracking: (orderId, data) => api.post(`/admin/orders/${orderId}/tracking`, data),
  
  // Analytics
  getAnalyticsDashboard: (period) => api.get('/admin/analytics/dashboard', { params: { period } }),
  getSalesAnalytics: (period) => api.get('/admin/analytics/sales', { params: { period } }),
  getProductAnalytics: (period, limit) => api.get('/admin/analytics/products', { params: { period, limit } }),
  getCustomerAnalytics: (period) => api.get('/admin/analytics/customers', { params: { period } }),
  getMarketingAnalytics: (period) => api.get('/admin/analytics/marketing', { params: { period } }),
  getLoyaltyAnalytics: (period) => api.get('/admin/analytics/loyalty', { params: { period } }),
  
  // Cart Abandonment
  getAbandonedCarts: (params) => api.get('/admin/abandoned-carts', { params }),
  getAbandonmentStats: () => api.get('/admin/abandoned-carts/stats'),
  createNotifications: (data, adminId) => api.post(`/admin/abandoned-carts/notify?admin_id=${adminId}`, data),
  authorizeNotifications: (data, adminId) => api.post(`/admin/abandoned-carts/authorize?admin_id=${adminId}`, data),
  sendNotification: (notificationId) => api.post(`/admin/abandoned-carts/send/${notificationId}`),
  sendAllNotifications: () => api.post('/admin/abandoned-carts/send-all'),
  getNotifications: (params) => api.get('/admin/abandoned-carts/notifications', { params }),
  updateAbandonmentSettings: (params) => api.put('/admin/settings/abandonment', null, { params }),
};

export const checkoutApi = {
  calculate: (cartId, userId, useLoyaltyDiscount, usePoints) => 
    api.post(`/checkout/calculate?cart_id=${cartId}&user_id=${userId || ''}&use_loyalty_discount=${useLoyaltyDiscount}&use_points=${usePoints}`),
  createOrder: (data, userId) => 
    api.post(`/checkout/create-order${userId ? `?user_id=${userId}` : ''}`, data),
  getOrder: (orderId) => api.get(`/checkout/order/${orderId}`),
  checkPaymentStatus: (orderId) => api.get(`/checkout/order/${orderId}/status`),
};

export const loyaltyApi = {
  getLevels: () => api.get('/loyalty/levels'),
  getMyStatus: () => api.get('/loyalty/my-status'),
  getMyTransactions: (limit) => api.get('/loyalty/my-transactions', { params: { limit } }),
};

export const chatApi = {
  send: (message, sessionId, leadId) => api.post('/chat', { message, session_id: sessionId, lead_id: leadId }),
};

export const settingsApi = {
  get: () => api.get('/settings'),
};

export const promotionApi = {
  getActive: () => api.get('/promotions/active'),
};

export const couponApi = {
  validate: (data) => api.post('/coupons/validate', data),
};

export const orderTrackingApi = {
  track: (orderId) => api.get(`/orders/${orderId}/track`),
};

export default api;
