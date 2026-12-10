export const ROLES = {
  BUYER: 'buyer',
  SELLER: 'seller',
  ADMIN: 'admin',
  MONITOR: 'monitor',
  SUPPORT: 'support',
  FINANCE: 'finance',
};

export const ADMIN_ROLES = [
  ROLES.ADMIN,
  ROLES.MONITOR,
  ROLES.SUPPORT,
  ROLES.FINANCE,
];

export const PERMISSIONS = {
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
  MANAGE_PAYMENTS: 'view:payments',
};

export const ROLE_PERMISSIONS = {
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

export const hasPermission = (role, permission) => {
  if (!role) return false;
  if (role === ROLES.ADMIN) return true;
  const allowed = ROLE_PERMISSIONS[role] || [];
  return allowed.includes(permission);
};
