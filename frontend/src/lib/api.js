import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const api = axios.create({
  baseURL: `${API_URL}/api`,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Auth
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  refresh: () => api.post('/auth/refresh'),
};

// Vehicles
export const vehicleAPI = {
  search: (params) => api.get('/vehicles', { params }),
  featured: () => api.get('/vehicles/featured'),
  getById: (id) => api.get(`/vehicles/${id}`),
  makes: () => api.get('/vehicles/makes'),
  models: (make) => api.get(`/vehicles/models/${make}`),
  locations: () => api.get('/vehicles/locations'),
  filters: () => api.get('/vehicles/filters'),
  compare: (ids) => api.post('/vehicles/compare', { vehicle_ids: ids }),
};

// Dealers
export const dealerAPI = {
  list: () => api.get('/dealers'),
  getById: (id) => api.get(`/dealers/${id}`),
  vehicles: () => api.get('/dealer/vehicles'),
  createVehicle: (data) => api.post('/dealer/vehicles', data),
  updateVehicle: (id, data) => api.put(`/dealer/vehicles/${id}`, data),
  deleteVehicle: (id) => api.delete(`/dealer/vehicles/${id}`),
  enquiries: () => api.get('/dealer/enquiries'),
};

// Enquiries
export const enquiryAPI = {
  create: (data) => api.post('/enquiries', data),
  list: () => api.get('/enquiries'),
};

// Saved Vehicles
export const savedAPI = {
  toggle: (vehicleId) => api.post(`/saved-vehicles/${vehicleId}`),
  list: () => api.get('/saved-vehicles'),
};

// Stats
export const statsAPI = {
  get: () => api.get('/stats'),
};

// Upload
export const uploadAPI = {
  image: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/upload/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export function formatApiErrorDetail(detail) {
  if (detail == null) return "Something went wrong. Please try again.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail))
    return detail.map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e))).filter(Boolean).join(" ");
  if (detail && typeof detail.msg === "string") return detail.msg;
  return String(detail);
}

export default api;
