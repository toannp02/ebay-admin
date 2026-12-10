const express = require("express");
const router = express.Router();

const {
  authMiddleware,
  authorizeRoles,
} = require("../middleware/auth.middleware");
const adminAccessGuard = require("../middleware/adminAccessGuard");
const { ADMIN_ROLES, PERMISSIONS, authorize } = require("../middleware/rbac");

const {
  // User Management
  getAllUsers,
  getUserDetails,
  updateUserByAdmin,
  deleteUserByAdmin,
  approveUser,
  createAdminUser,
  updateUserRole,

  // Store Management
  getAllStoresAdmin,
  getStoreDetails,
  updateStoreStatusByAdmin,
  updateStoreByAdmin,
  deleteStoreByAdmin,

  // Category Management
  createCategoryAdmin,
  getCategoriesAdmin,
  updateCategoryAdmin,
  deleteCategoryAdmin,

  // Dispute Management
  getAllDisputesAdmin,
  updateDisputeByAdmin,

  // Return Request Management
  getAllReturnRequestsAdmin,
  updateReturnRequestByAdmin,

  // Product Management by Admin
  getAllProductsAdmin,
  getProductDetailsAdmin,
  deleteProductAdmin,
  deleteReviewAdmin,
  getProductStatsAdmin,
  updateProductStatusAdmin,
  getProductReviewsAndStats,

  // Order Management by Admin
  getAllOrdersAdmin,
  getOrderDetailsAdmin,
  updateOrderStatusAdmin,

  // Review and Feedback Moderation
  getAllReviewsAdmin,
  getAllSellerFeedbackAdmin,

  // Admin Dashboard Report
  getAdminReport,
} = require("../controllers/adminController");

const {
  createVoucher,
  getVouchers,
  getVoucherById,
  updateVoucher,
  deleteVoucher,
  toggleVoucherActive,
} = require("../controllers/voucherController");

// Global admin authentication, role check, and external-IP 2FA guard
router.use(authMiddleware);
router.use(authorizeRoles(...ADMIN_ROLES));
router.use(adminAccessGuard);

// --- Dashboard Overview Report ---
router.get("/report", authorize(PERMISSIONS.VIEW_DASHBOARD, PERMISSIONS.VIEW_REPORTS), getAdminReport);

// --- User Management Routes ---
router.get("/users", authorize(PERMISSIONS.MANAGE_USERS), getAllUsers);
router.get("/users/:userId", authorize(PERMISSIONS.MANAGE_USERS), getUserDetails);
router.put("/users/:userId", authorize(PERMISSIONS.MANAGE_USERS), updateUserByAdmin);
router.put("/users/:userId/approve", authorize(PERMISSIONS.MANAGE_USERS), approveUser);
router.put("/users/:userId/role", authorize(PERMISSIONS.MANAGE_USERS), updateUserRole);
router.post("/create-admin-user", authorize(PERMISSIONS.MANAGE_USERS), createAdminUser);
router.delete("/users/:userId", authorize(PERMISSIONS.MANAGE_USERS), deleteUserByAdmin);

// --- Store Management Routes ---
router.get("/stores", authorize(PERMISSIONS.MANAGE_STORES), getAllStoresAdmin);
router.get("/stores/:storeId", authorize(PERMISSIONS.MANAGE_STORES), getStoreDetails);
router.put("/stores/:storeId", authorize(PERMISSIONS.MANAGE_STORES), updateStoreByAdmin);
router.put("/stores/:storeId/status", authorize(PERMISSIONS.MANAGE_STORES), updateStoreStatusByAdmin);
router.delete("/stores/:storeId", authorize(PERMISSIONS.MANAGE_STORES), deleteStoreByAdmin);

// --- Category Management Routes ---
router.get("/categories", authorize(PERMISSIONS.MANAGE_CATEGORIES, PERMISSIONS.MANAGE_PRODUCTS), getCategoriesAdmin);
router.post("/categories", authorize(PERMISSIONS.MANAGE_CATEGORIES, PERMISSIONS.MANAGE_PRODUCTS), createCategoryAdmin);
router.put("/categories/:categoryId", authorize(PERMISSIONS.MANAGE_CATEGORIES, PERMISSIONS.MANAGE_PRODUCTS), updateCategoryAdmin);
router.delete("/categories/:categoryId", authorize(PERMISSIONS.MANAGE_CATEGORIES, PERMISSIONS.MANAGE_PRODUCTS), deleteCategoryAdmin);

// --- Product Management Routes (NOTE: /products/stats MUST come before /products/:id) ---
router.get("/products/stats", authorize(PERMISSIONS.MANAGE_PRODUCTS, PERMISSIONS.VIEW_REPORTS), getProductStatsAdmin);
router.get("/products", authorize(PERMISSIONS.MANAGE_PRODUCTS), getAllProductsAdmin);
router.get("/products/:id", authorize(PERMISSIONS.MANAGE_PRODUCTS), getProductDetailsAdmin);
router.put("/products/:id/status", authorize(PERMISSIONS.MANAGE_PRODUCTS), updateProductStatusAdmin);
router.delete("/products/:id", authorize(PERMISSIONS.MANAGE_PRODUCTS), deleteProductAdmin);
router.get("/products/:id/reviews", authorize(PERMISSIONS.MANAGE_PRODUCTS, PERMISSIONS.MANAGE_REVIEWS), getProductReviewsAndStats);

// --- Order Management Routes ---
router.get("/orders", authorize(PERMISSIONS.MANAGE_ORDERS), getAllOrdersAdmin);
router.get("/orders/:orderId", authorize(PERMISSIONS.MANAGE_ORDERS), getOrderDetailsAdmin);
router.put("/orders/:orderId/status", authorize(PERMISSIONS.MANAGE_ORDERS), updateOrderStatusAdmin);

// --- Dispute Management Routes ---
router.get("/disputes", authorize(PERMISSIONS.MANAGE_DISPUTES), getAllDisputesAdmin);
router.put("/disputes/:disputeId", authorize(PERMISSIONS.MANAGE_DISPUTES), updateDisputeByAdmin);

// --- Return Request Management Routes ---
router.get("/return-requests", authorize(PERMISSIONS.MANAGE_RETURNS), getAllReturnRequestsAdmin);
router.put("/return-requests/:id", authorize(PERMISSIONS.MANAGE_RETURNS), updateReturnRequestByAdmin);

// --- Review and Feedback Moderation Routes ---
router.get("/reviews", authorize(PERMISSIONS.MANAGE_REVIEWS), getAllReviewsAdmin);
router.delete("/reviews/:id", authorize(PERMISSIONS.MANAGE_REVIEWS), deleteReviewAdmin);
router.get("/seller-feedbacks", authorize(PERMISSIONS.MANAGE_REVIEWS, PERMISSIONS.MANAGE_STORES), getAllSellerFeedbackAdmin);

// --- Voucher Management Routes ---
router.post("/vouchers", authorize(PERMISSIONS.MANAGE_VOUCHERS), createVoucher);
router.get("/vouchers", authorize(PERMISSIONS.MANAGE_VOUCHERS), getVouchers);
router.get("/vouchers/:id", authorize(PERMISSIONS.MANAGE_VOUCHERS), getVoucherById);
router.put("/vouchers/:id", authorize(PERMISSIONS.MANAGE_VOUCHERS), updateVoucher);
router.delete("/vouchers/:id", authorize(PERMISSIONS.MANAGE_VOUCHERS), deleteVoucher);
router.put("/vouchers/:id/toggle-active", authorize(PERMISSIONS.MANAGE_VOUCHERS), toggleVoucherActive);

module.exports = router;
