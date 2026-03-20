import axios from 'axios';
import { store } from '../store/store';
import { logout } from '../store/slices/authSlice';
import toast from 'react-hot-toast';

// Create a centralized Axios instance
const api = axios.create({
  // Point to the Vite proxy or environment variable URL
  baseURL: import.meta.env.VITE_BACKEND_URL || '/api', 
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach JWT token to headers
api.interceptors.request.use(
  (config) => {
    // Access Redux store directly outside of React components
    const state = store.getState();
    const token = state.auth.userInfo?.token;

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle global 401 Unauthorized errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || 'An unexpected error occurred';
    
    // If the token is invalid or expired, forcefully log the user out
    if (error.response?.status === 401) {
      toast.error('Session expired. Please log in again.');
      store.dispatch(logout());
      // Optional: redirect to login if you aren't already using ProtectedRoutes
      window.location.href = '/login'; 
    } else {
      toast.error(message);
    }

    return Promise.reject(error);
  }
);

export default api;