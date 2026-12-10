import axios from 'axios';
import { BACKEND_API_URI } from '../utils/constants';

axios.defaults.withCredentials = true;

const api = axios.create({
  baseURL: BACKEND_API_URI,
  withCredentials: true,
});

export const getStoredToken = () =>
  localStorage.getItem('accessToken') || localStorage.getItem('token') || '';

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const fakeIp = process.env.REACT_APP_FAKE_IP;
    if (fakeIp) {
      config.headers['X-Forwarded-For'] = fakeIp;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const reqUrl = error.config?.url || '';
    const isAuthEndpoint =
      reqUrl.includes('/login') ||
      reqUrl.includes('/register') ||
      reqUrl.includes('/2fa/');

    if (status === 401 && !isAuthEndpoint) {
      localStorage.removeItem('token');
      localStorage.removeItem('accessToken');
      localStorage.removeItem('persist:root');
      if (
        typeof window !== 'undefined' &&
        !window.location.pathname.startsWith('/signin')
      ) {
        window.location.href = '/signin';
      }
    }

    return Promise.reject(error);
  }
);

export { api };
