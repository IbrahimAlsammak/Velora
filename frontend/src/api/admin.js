import api from './client.js'

// Everything the admin panel asks the backend. All need the admin login token
// (it's attached automatically by api/client.js).

const data = (promise) => promise.then((res) => res.data)

export const getDashboard = () => data(api.get('/admin/dashboard'))

/** period = 'DAY' | 'WEEK' | 'MONTH' */
export const getSalesReport = (period) => data(api.get('/admin/reports/sales', { params: { period } }))

// Orders
export const getOrderAlerts = () => data(api.get('/admin/orders/alerts')) // waiting count + newest orders
export const getOrders = (status) => data(api.get('/admin/orders', { params: status ? { status } : {} }))
export const getAdminOrder = (orderNumber) => data(api.get(`/admin/orders/${orderNumber}`))
export const changeOrderStatus = (orderNumber, status) =>
  data(api.patch(`/admin/orders/${orderNumber}/status`, { status }))
// New list of pieces (exchange a size / product, add or remove one). Stock is fixed by the backend.
export const changeOrderItems = (orderNumber, items) => data(api.put(`/admin/orders/${orderNumber}/items`, { items }))
export const deleteOrder = (orderNumber) => api.delete(`/admin/orders/${orderNumber}`)
// New delivery fee for one order (e.g. 0 when it goes with the customer's other order)
export const changeDeliveryFee = (orderNumber, fee) => data(api.patch(`/admin/orders/${orderNumber}/delivery`, { fee }))
// A sale you made on WhatsApp / Instagram - saved as delivered
export const createManualOrder = (form) => data(api.post('/admin/orders/manual', form))

// Products
export const getAdminProducts = () => data(api.get('/admin/products'))
export const getAdminProduct = (id) => data(api.get(`/admin/products/${id}`))
export const createProduct = (form) => data(api.post('/admin/products', form))
export const updateProduct = (id, form) => data(api.put(`/admin/products/${id}`, form))
export const deleteProduct = (id) => api.delete(`/admin/products/${id}`)

// Customers
export const getCustomers = () => data(api.get('/admin/customers'))
export const setCustomerPassword = (id, newPassword) => api.put(`/admin/customers/${id}/password`, { newPassword })
export const deleteCustomer = (id) => api.delete(`/admin/customers/${id}`)

// Your own admin password (no current password needed)
export const setMyAdminPassword = (newPassword) => api.put('/admin/customers/me/password', { newPassword })

// Categories
export const getAdminCategories = () => data(api.get('/admin/categories'))
export const createCategory = (form) => data(api.post('/admin/categories', form))
export const updateCategory = (id, form) => data(api.put(`/admin/categories/${id}`, form))
export const deleteCategory = (id) => api.delete(`/admin/categories/${id}`)

// Photos: sends the file, gets back its web address, e.g. "/uploads/abc.jpg"
export function uploadPhoto(file) {
  const body = new FormData()
  body.append('file', file)
  return data(api.post('/admin/uploads', body)).then((d) => d.url)
}

// Home page banner photos: [{ imageUrl, caption, link }] - the whole list is saved at once
// The photo behind the whole home banner (imageUrl null = remove it)
export const saveHeroBackground = (imageUrl) => data(api.put('/admin/store/hero-background', { imageUrl }))
export const saveSlides = (slides) => data(api.put('/admin/store/slides', { slides }))

// Maintenance: true = close the shop ("back soon" page), false = open it again
export const setMaintenance = (maintenance) => data(api.put('/admin/store/maintenance', { maintenance }))

// Delivery fee (one for all of Lebanon) + free-delivery amount
export const updateDelivery = (fee, freeDeliveryOver) => data(api.put('/admin/delivery', { fee, freeDeliveryOver }))
