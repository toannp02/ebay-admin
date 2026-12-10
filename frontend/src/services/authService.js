import axios from 'axios';
import { BACKEND_API_URI } from '../utils/constants';

const buildHeaders = (jwt) => {
  const headers = {};
  if (jwt) headers.Authorization = `Bearer ${jwt}`;
  if (process.env.REACT_APP_FAKE_IP) {
    headers['X-Forwarded-For'] = process.env.REACT_APP_FAKE_IP;
  }
  return headers;
};

export const login = async (credentials) => {
  try {
    const response = await axios.post(`${BACKEND_API_URI}/login`, credentials, {
      headers: buildHeaders(),
      withCredentials: true,
    });
    return response.data;
  } catch (error) {
    if (
      error.response?.data?.accountStatus === 'locked' ||
      error.response?.data?.accountStatus === 'rejected'
    ) {
      return error.response.data;
    }
    throw new Error(
      error.response?.data?.message || 'Đã xảy ra lỗi khi đăng nhập'
    );
  }
};

export const register = async (userData) => {
  try {
    const response = await axios.post(`${BACKEND_API_URI}/register`, userData, {
      withCredentials: true,
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message || 'Đã xảy ra lỗi khi đăng ký'
    );
  }
};

export const forgotPassword = async (data) => {
  try {
    const response = await axios.post(
      `${BACKEND_API_URI}/forgot-password`,
      data
    );
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        'Đã xảy ra lỗi khi yêu cầu khôi phục mật khẩu'
    );
  }
};

export const setupAdmin2FA = async (jwt, regenerate = false) => {
  const response = await axios.post(
    `${BACKEND_API_URI}/admin/2fa/setup`,
    { regenerate },
    {
      headers: buildHeaders(jwt),
      withCredentials: true,
    }
  );
  return response.data;
};

export const verifyAdmin2FA = async (tempToken, code, trustDevice) => {
  const response = await axios.post(
    `${BACKEND_API_URI}/admin/2fa/verify`,
    { token: code, trustDevice },
    {
      headers: buildHeaders(tempToken),
      withCredentials: true,
    }
  );
  return response.data;
};
