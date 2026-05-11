import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 30000,
})

// Request interceptor — attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Response interceptor — handle 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// ---- Auth ----
export const authAPI = {
  login: (data: { username: string; password: string }) => api.post('/auth/login', data),
  register: (data: { username: string; email: string; password: string; phone?: string }) =>
    api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  listUsers: () => api.get('/auth/users'),
  updateUser: (id: string, data: any) => api.put(`/auth/users/${id}`, data),
}

// ---- Farms ----
export const farmAPI = {
  listFarms: () => api.get('/farm/farms'),
  createFarm: (data: any) => api.post('/farm/farms', data),
  updateFarm: (id: string, data: any) => api.put(`/farm/farms/${id}`, data),
  listLofts: (farmId?: string) => api.get('/farm/lofts', { params: { farm_id: farmId } }),
  createLoft: (data: any) => api.post('/farm/lofts', data),
  updateLoft: (id: string, data: any) => api.put(`/farm/lofts/${id}`, data),
  listCages: (loftId?: string) => api.get('/farm/cages', { params: { loft_id: loftId } }),
  createCageBatch: (data: any, count: number) => api.post('/farm/cages/batch', data, { params: { count } }),
  updateCage: (id: string, data: any) => api.put(`/farm/cages/${id}`, data),
  assignUser: (data: { user_id: string; loft_id: string }) => api.post('/farm/assignments', data),
}

// ---- Pigeons ----
export const pigeonAPI = {
  list: (params?: any) => api.get('/pigeons', { params }),
  get: (id: string) => api.get(`/pigeons/${id}`),
  create: (data: any) => api.post('/pigeons', data),
  update: (id: string, data: any) => api.put(`/pigeons/${id}`, data),
  delete: (id: string) => api.delete(`/pigeons/${id}`),
  uploadPhoto: (id: string, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api.post(`/pigeons/${id}/photos`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  deletePhoto: (pigeonId: string, photoId: string) => api.delete(`/pigeons/${pigeonId}/photos/${photoId}`),
  getPedigree: (id: string) => api.get(`/pigeons/${id}/pedigree`),
  getAvailableParents: (gender: string) => api.get('/pigeons/available-parents', { params: { gender } }),
  listBreeds: () => api.get('/pigeons/breeds'),
  createBreed: (data: any) => api.post('/pigeons/breeds', data),
}

// ---- Breeding ----
export const breedingAPI = {
  listPairings: (status?: string) => api.get('/breeding/pairings', { params: { status } }),
  createPairing: (data: any) => api.post('/breeding/pairings', data),
  completePairing: (id: string) => api.put(`/breeding/pairings/${id}/complete`),
  createEggRecord: (data: any) => api.post('/breeding/egg-records', data),
  getEggRecords: (pairingId: string) => api.get(`/breeding/egg-records/${pairingId}`),
  createHatchingRecord: (data: any) => api.post('/breeding/hatching-records', data),
}

// ---- Daily ----
export const dailyAPI = {
  listFeeding: (params?: any) => api.get('/daily/feeding', { params }),
  createFeeding: (data: any) => api.post('/daily/feeding', data),
  listHealth: (params?: any) => api.get('/daily/health', { params }),
  createHealth: (data: any) => api.post('/daily/health', data),
  listVaccines: (params?: any) => api.get('/daily/vaccines', { params }),
  createVaccine: (data: any) => api.post('/daily/vaccines', data),
  listMedications: (params?: any) => api.get('/daily/medications', { params }),
  createMedication: (data: any) => api.post('/daily/medications', data),
}

// ---- Business ----
export const businessAPI = {
  listCustomers: (search?: string) => api.get('/business/customers', { params: { search } }),
  createCustomer: (data: any) => api.post('/business/customers', data),
  listSuppliers: (params?: any) => api.get('/business/suppliers', { params }),
  createSupplier: (data: any) => api.post('/business/suppliers', data),
  listSales: (params?: any) => api.get('/business/sales', { params }),
  createSale: (data: any) => api.post('/business/sales', data),
  updatePayment: (id: string, status: string) =>
    api.put(`/business/sales/${id}/payment`, null, { params: { payment_status: status } }),
  listPurchases: (params?: any) => api.get('/business/purchases', { params }),
  createPurchase: (data: any) => api.post('/business/purchases', data),
  listInventory: (params?: any) => api.get('/business/inventory', { params }),
  updateInventory: (id: string, minStockAlert: number) =>
    api.put(`/business/inventory/${id}`, null, { params: { min_stock_alert: minStockAlert } }),
}

// ---- Dashboard ----
export const dashboardAPI = {
  getStats: () => api.get('/dashboard/stats'),
  getNotifications: (params?: any) => api.get('/dashboard/notifications', { params }),
  getUnreadCount: () => api.get('/dashboard/notifications/unread-count'),
  markRead: (id: string) => api.put(`/dashboard/notifications/${id}/read`),
  markAllRead: () => api.put('/dashboard/notifications/read-all'),
}

// ---- Export ----
export const exportAPI = {
  pigeons: () => api.get('/export/pigeons', { responseType: 'blob' }),
  sales: () => api.get('/export/sales', { responseType: 'blob' }),
  purchases: () => api.get('/export/purchases', { responseType: 'blob' }),
  feeding: (loftId?: string) => api.get('/export/feeding', { params: { loft_id: loftId }, responseType: 'blob' }),
}

export default api
