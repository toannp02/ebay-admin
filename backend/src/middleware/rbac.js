// Central RBAC definitions and middleware
// Define roles and permission sets for the application

const ROLES = {
  BUYER: 'buyer',
  SELLER: 'seller',
  ADMIN: 'admin', // full admin
  MONITOR: 'monitor', // read-only admin/observer
  SUPPORT: 'support', // customer support: manage users, disputes, reviews, return requests
  FINANCE: 'finance', // payments, orders, stores, vouchers, reports
};

const PERMISSIONS = {
  VIEW_DASHBOARD: 'view:dashboard',
  MANAGE_PRODUCTS: 'manage:products',
  MANAGE_USERS: 'manage:users',
  MANAGE_STORES: 'manage:stores',
  MANAGE_ORDERS: 'manage:orders',
  MANAGE_VOUCHERS: 'manage:vouchers',
  MANAGE_DISPUTES: 'manage:disputes',
  MANAGE_REVIEWS: 'manage:reviews',
  MANAGE_RETURNS: 'manage:returns',
  MANAGE_CATEGORIES: 'manage:categories',
  VIEW_REPORTS: 'view:reports',
  MANAGE_PAYMENTS: 'manage:payments',
};

const ROLE_PERMISSIONS = {
  [ROLES.BUYER]: [],
  [ROLES.SELLER]: [
    PERMISSIONS.MANAGE_PRODUCTS,
    PERMISSIONS.MANAGE_ORDERS,
    PERMISSIONS.VIEW_REPORTS,
  ],
  [ROLES.ADMIN]: Object.values(PERMISSIONS),
  [ROLES.MONITOR]: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_REPORTS,
  ],
  [ROLES.SUPPORT]: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.MANAGE_USERS,
    PERMISSIONS.MANAGE_DISPUTES,
    PERMISSIONS.MANAGE_REVIEWS,
    PERMISSIONS.MANAGE_RETURNS,
    PERMISSIONS.MANAGE_VOUCHERS,
  ],
  [ROLES.FINANCE]: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_REPORTS,
    PERMISSIONS.MANAGE_PAYMENTS,
    PERMISSIONS.MANAGE_ORDERS,
    PERMISSIONS.MANAGE_STORES,
    PERMISSIONS.MANAGE_VOUCHERS,
    PERMISSIONS.MANAGE_RETURNS,
  ],
};

const ADMIN_ROLES = [ROLES.ADMIN, ROLES.MONITOR, ROLES.SUPPORT, ROLES.FINANCE];

// Middleware factory to check one or more permissions (passes if user has ANY of the given permissions, or is ADMIN)
const authorize = (...requiredPermissions) => {
  return (req, res, next) => {
    const role = req.user?.role;
    if (!role) {
      return res.status(401).json({ success: false, message: 'Chưa xác thực người dùng' });
    }

    if (role === ROLES.ADMIN) {
      return next();
    }

    // Allow read-only GET requests for MONITOR on admin views
    if (role === ROLES.MONITOR && req.method === 'GET') {
      return next();
    }

    const allowed = ROLE_PERMISSIONS[role] || [];
    const hasMatch = requiredPermissions.some((perm) => allowed.includes(perm));
    if (hasMatch) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: `Vai trò (${role}) không có quyền thực hiện thao tác này`,
    });
  };
};

module.exports = {
  ROLES,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  ADMIN_ROLES,
  authorize,
};
