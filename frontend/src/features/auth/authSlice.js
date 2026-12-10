import { createSlice } from '@reduxjs/toolkit';
import { jwtDecode } from 'jwt-decode';

const getInitialState = () => {
  try {
    const token =
      localStorage.getItem('accessToken') || localStorage.getItem('token');
    if (token) {
      const decoded = jwtDecode(token);
      if (decoded.exp && decoded.exp * 1000 < Date.now()) {
        localStorage.removeItem('token');
        localStorage.removeItem('accessToken');
        return { user: null, token: null, isAuthenticated: false };
      }
      return {
        user: {
          id: decoded.id,
          username: decoded.username || decoded.userName || null,
          role: decoded.role,
        },
        token,
        isAuthenticated: true,
      };
    }
  } catch (error) {
    console.error('Lỗi giải mã token:', error);
    localStorage.removeItem('token');
    localStorage.removeItem('accessToken');
  }

  return {
    user: null,
    token: null,
    isAuthenticated: false,
  };
};

const authSlice = createSlice({
  name: 'auth',
  initialState: getInitialState(),
  reducers: {
    setCredentials: (state, action) => {
      const { user, token } = action.payload;
      state.user = user;
      state.token = token;
      state.isAuthenticated = Boolean(token);
      if (token) {
        localStorage.setItem('token', token);
        localStorage.setItem('accessToken', token);
      }
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      localStorage.removeItem('token');
      localStorage.removeItem('accessToken');
      localStorage.removeItem('persist:root');
    },
  },
});

export const { setCredentials, logout } = authSlice.actions;
export default authSlice.reducer;
