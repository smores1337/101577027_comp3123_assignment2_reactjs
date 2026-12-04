import axios from 'axios';
import { getToken } from '../utils/session';

// Base URL of the backend API, e.g. http://localhost:3000 (set in frontend/.env).
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');

// Single shared Axios instance used by every API module.
const api = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  timeout: 15000,
});

// Attach the JWT to every request.
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Endpoints where a 401 means "wrong credentials", not "session expired".
const AUTH_ENDPOINTS = ['/user/login', '/user/signup'];

// On 401 from a protected endpoint, tell the app the session is over.
// AuthContext listens for this event, clears the session and redirects to /login.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    if (status === 401 && !AUTH_ENDPOINTS.some((p) => url.endsWith(p))) {
      window.dispatchEvent(
        new CustomEvent('auth:unauthorized', {
          detail: error.response?.data?.message || 'Your session has expired. Please log in again.',
        })
      );
    }
    return Promise.reject(error);
  }
);

// Turns a stored relative path such as /uploads/abc.png into a full image URL.
export function imageUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL}${path}`;
}

export default api;
