import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

export const notesAPI = {
  getAll: (params) => api.get('/notes', { params }),
  getOne: (id) => api.get(`/notes/${id}`),
  create: (data) => api.post('/notes', data),
  update: (id, data) => api.put(`/notes/${id}`, data),
  delete: (id) => api.delete(`/notes/${id}`),
  getStats: () => api.get('/notes/stats'),
};

export const sectionsAPI = {
  getAll: () => api.get('/sections'),
  create: (data) => api.post('/sections', data),
  update: (id, data) => api.put(`/sections/${id}`, data),
  delete: (id) => api.delete(`/sections/${id}`),
  addSubsection: (id, data) => api.post(`/sections/${id}/subsections`, data),
  removeSubsection: (id, subId) => api.delete(`/sections/${id}/subsections/${subId}`),
  // Recursive operations with path array
  addChild: (id, data) => api.post(`/sections/${id}/children`, data), // data = { name, icon, path: [id1, id2...] }
  removeChild: (id, childId, path) => api.delete(`/sections/${id}/children/${childId}`, { data: { path } }),
};

export const searchAPI = {
  search: (params) => api.get('/search', { params }),
};

export const aiAPI = {
  chat: (data) => api.post('/ai/chat', data),
  summarize: (data) => api.post('/ai/summarize', data),
  classify: (data) => api.post('/ai/classify', data),
  modify: (data) => api.post('/ai/modify', data),
  getSuggestions: () => api.get('/ai/suggestions'),
};

export default api;
