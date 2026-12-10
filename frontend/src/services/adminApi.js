import { api } from './index';

// Unified Admin API client using shared Axios instance (with Auth token, cookies & X-Forwarded-For)
const adminApi = {
  // Profile & Dashboard Report
  getProfile: () => api.get('/profile'),
  getReport: (period = '') =>
    api.get('/admin/report', { params: period ? { period } : {} }),

  // Users & Staff
  getUsers: (params = {}) => api.get('/admin/users', { params }),
  getUserDetails: (userId) => api.get(`/admin/users/${userId}`),
  updateUser: (userId, data) => api.put(`/admin/users/${userId}`, data),
  approveUser: (userId, data) => api.put(`/admin/users/${userId}/approve`, data),
  updateUserRole: (userId, role) => api.put(`/admin/users/${userId}/role`, { role }),
  deleteUser: (userId) => api.delete(`/admin/users/${userId}`),
  createAdminUser: (data) => api.post('/admin/create-admin-user', data),

  // Stores
  getStores: (params = {}) => api.get('/admin/stores', { params }),
  getStoreDetails: (storeId) => api.get(`/admin/stores/${storeId}`),
  updateStore: (storeId, data) => api.put(`/admin/stores/${storeId}`, data),
  updateStoreStatus: (storeId, status) =>
    api.put(`/admin/stores/${storeId}/status`, { status }),
  deleteStore: (storeId) => api.delete(`/admin/stores/${storeId}`),

  // Categories
  getCategories: () => api.get('/admin/categories'),
  createCategory: (data) => api.post('/admin/categories', data),
  updateCategory: (categoryId, data) =>
    api.put(`/admin/categories/${categoryId}`, data),
  deleteCategory: (categoryId) => api.delete(`/admin/categories/${categoryId}`),

  // Products
  getProducts: (params = {}) => api.get('/admin/products', { params }),
  getProductDetails: (productId) => api.get(`/admin/products/${productId}`),
  getProductStats: () => api.get('/admin/products/stats'),
  updateProduct: (productId, data) =>
    api.put(`/admin/products/${productId}/status`, data),
  deleteProduct: (productId) => api.delete(`/admin/products/${productId}`),
  getProductReviews: (productId) => api.get(`/admin/products/${productId}/reviews`),

  // Orders
  getOrders: (params = {}) => api.get('/admin/orders', { params }),
  getOrderDetails: (orderId) => api.get(`/admin/orders/${orderId}`),
  updateOrderStatus: (orderId, status) =>
    api.put(`/admin/orders/${orderId}/status`, { status }),

  // Disputes
  getDisputes: (params = {}) => api.get('/admin/disputes', { params }),
  updateDispute: (disputeId, data) =>
    api.put(`/admin/disputes/${disputeId}`, data),

  // Return Requests
  getReturnRequests: (params = {}) =>
    api.get('/admin/return-requests', { params }),
  updateReturnRequest: (id, data) =>
    api.put(`/admin/return-requests/${id}`, data),

  // Reviews
  getReviews: (params = {}) => api.get('/admin/reviews', { params }),
  deleteReview: (reviewId) => api.delete(`/admin/reviews/${reviewId}`),

  // Vouchers
  getVouchers: (params = {}) => api.get('/admin/vouchers', { params }),
  getVoucherById: (id) => api.get(`/admin/vouchers/${id}`),
  createVoucher: (data) => api.post('/admin/vouchers', data),
  updateVoucher: (id, data) => api.put(`/admin/vouchers/${id}`, data),
  deleteVoucher: (id) => api.delete(`/admin/vouchers/${id}`),
  toggleVoucherStatus: (id) => api.put(`/admin/vouchers/${id}/toggle-active`),
};

export default adminApi;
