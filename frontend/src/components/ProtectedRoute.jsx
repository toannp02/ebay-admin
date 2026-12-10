import React from 'react';
import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';
import { ADMIN_ROLES } from '../utils/roles';

const ProtectedRoute = ({ allowedRoles = [], children }) => {
  const auth = useSelector((state) => state.auth);
  const user = auth?.user;
  const storedToken =
    auth?.token ||
    localStorage.getItem('accessToken') ||
    localStorage.getItem('token');

  if (!auth?.isAuthenticated || !storedToken) {
    return <Navigate to="/signin" replace />;
  }

  if (!allowedRoles || allowedRoles.length === 0) {
    return children;
  }

  if (user && allowedRoles.includes(user.role)) {
    return children;
  }

  // If an admin-staff role visits an admin sub-tab outside their permission, keep them inside /admin
  if (user && ADMIN_ROLES.includes(user.role)) {
    return <Navigate to="/admin" replace />;
  }

  return <Navigate to="/" replace />;
};

export default ProtectedRoute;
