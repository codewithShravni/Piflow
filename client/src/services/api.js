import axios from 'axios';

// Use relative path — Vite's proxy forwards /api → http://localhost:5000/api
const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,        // Required when server uses credentials: true
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('piflow_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Auth ─────────────────────────────────────────────────────────────────────
export const register = (name, email, password) =>
  api.post('/auth/register', { name, email, password });

export const login = (email, password) =>
  api.post('/auth/login', { email, password });

// ── Tasks ─────────────────────────────────────────────────────────────────────
export const createTask = (taskData) => api.post('/tasks', taskData);
export const fetchAllTasks = () => api.get('/tasks');
export const fetchQueue = () => api.get('/tasks/queue');
export const fetchHead = () => api.get('/tasks/head');
export const updateTask = (id, data) => api.put(`/tasks/${id}`, data);
export const deleteTask = (id) => api.delete(`/tasks/${id}`);
export const completeTask = (id) => api.patch(`/tasks/${id}/complete`);
export const updateSchedulingMode = (mode) => api.patch('/tasks/mode', { mode });
