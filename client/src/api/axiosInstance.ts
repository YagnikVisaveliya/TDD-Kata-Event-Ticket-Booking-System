import axios from 'axios';
import Cookies from 'js-cookie';
import { emitUnauthorized } from './authEvents';

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosInstance.interceptors.request.use((config) => {
  const token = Cookies.get('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      Cookies.remove('token');
      Cookies.remove('user');
      emitUnauthorized();
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
