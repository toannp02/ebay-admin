import { lazy, Suspense } from "react";
import {
  createBrowserRouter,
  RouterProvider,
  Outlet,
  createRoutesFromElements,
  Route,
  ScrollRestoration,
} from "react-router-dom";
import StorefrontLayout from "./components/home/Marketplace/StorefrontLayout";
import AccountLayout from "./components/AccountLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import ErrorPage from "./pages/ErrorPage.jsx";
import { ROLES, ADMIN_ROLES } from "./utils/roles";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// Seller Dashboard (lazy-loaded)
const ManagerDashboardSellerLaydout = lazy(() =>
  import("./pages/DashboardSeller/ManagerDashboardSellerLaydout")
);
const ManageProduct = lazy(() =>
  import("./pages/DashboardSeller/ManageProduct/ManageProduct")
);
const ProductDetail = lazy(() =>
  import("./pages/DashboardSeller/ManageProduct/ProductDetail")
);
const ManageStoreProfile = lazy(() =>
  import("./pages/DashboardSeller/ManageStoreProfile/ManageStoreProfile")
);
const ManageInventory = lazy(() =>
  import("./pages/DashboardSeller/ManageProduct/ManageInventory")
);
const ManageOrder = lazy(() =>
  import("./pages/DashboardSeller/ManageOrder/ManageOrderHistory")
);
const ManageDispute = lazy(() =>
  import("./pages/DashboardSeller/ManageDispute/ManageDispute")
);
const ManageReturnRequest = lazy(() =>
  import("./pages/DashboardSeller/ManageReturnRequest/ManageReturnRequest")
);
const ManageShipping = lazy(() =>
  import("./pages/DashboardSeller/ManageShipping/ManageShipping")
);
const Overview = lazy(() =>
  import("./pages/DashboardSeller/Overview/Overview")
);

// Admin Dashboard (lazy-loaded)
const AdminDashboardLayout = lazy(() =>
  import("./pages/DashboardAdmin/ManagerDashboardAdminLaydout")
);
const OverviewA = lazy(() =>
  import("./pages/DashboardAdmin/Overview/Overview")
);
const ManageUser = lazy(() =>
  import("./pages/DashboardAdmin/ManageUser/ManageUser")
);
const ManageStore = lazy(() =>
  import("./pages/DashboardAdmin/ManageShop/ManageStore")
);
const ManageProductA = lazy(() =>
  import("./pages/DashboardAdmin/ManageProduct/ManageProduct")
);
const ManageVoucher = lazy(() =>
  import("./pages/DashboardAdmin/ManageVoucher/ManageVoucher")
);
const ManageOrderAdmin = lazy(() =>
  import("./pages/DashboardAdmin/ManageOrder/ManageOrder")
);
const ManageReturnRequestAdmin = lazy(() =>
  import("./pages/DashboardAdmin/ManageReturnRequest/ManageReturnRequest")
);
const ManageReviews = lazy(() =>
  import("./pages/DashboardAdmin/ManageReview/ManageReviews")
);
const ManageDisputes = lazy(() =>
  import("./pages/DashboardAdmin/ManageDispute/ManageDisputes")
);

// Auth & Account pages (lazy-loaded)
const SignIn = lazy(() => import("./pages/SignIn.jsx"));
const SignUp = lazy(() => import("./pages/SignUp"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword.jsx"));
const StoreRegistration = lazy(() => import("./pages/StoreRegistration"));
const AdminSetup2FA = lazy(() => import("./pages/AdminSetup2FA.jsx"));
const LockedAccount = lazy(() => import("./pages/LockedAccount"));
const PendingAccount = lazy(() => import("./pages/PendingAccount"));

// Storefront & Buyer pages (lazy-loaded)
const Home = lazy(() => import("./pages/Home.jsx"));
const Cart = lazy(() => import("./pages/Cart/Cart"));
const Checkout = lazy(() => import("./pages/Checkout/Checkout"));
const Address = lazy(() => import("./pages/Address/Address"));
const Payment = lazy(() => import("./pages/Payment/Payment"));
const PaymentResult = lazy(() => import("./pages/PaymentResult/PaymentResult"));
const OrderHistory = lazy(() => import("./pages/OrderHistory/OrderHistory"));
const OrderDetail = lazy(() => import("./pages/OrderHistory/OrderDetail"));
const MyReviews = lazy(() => import("./pages/MyReviews/MyReviews"));
const WriteReview = lazy(() => import("./pages/Review/WriteReview"));
const AuthProductDetail = lazy(() =>
  import("./pages/ProductDetail/AuthProductDetail")
);
const Chat = lazy(() => import("./pages/Chat/Chat"));
const MyDisputes = lazy(() => import("./pages/Disputes/MyDisputes"));
const CreateDisputeForm = lazy(() =>
  import("./pages/Disputes/CreateDisputeForm")
);
const Profile = lazy(() => import("./pages/Profile/Profile"));
const ReturnRequestsList = lazy(() =>
  import("./pages/ReturnRequests/ReturnRequestsList")
);

function PageLoader() {
  return (
    <div className="flex min-h-[240px] w-full items-center justify-center py-12">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-primeColor" />
    </div>
  );
}

const lazyRoute = (element) => (
  <Suspense fallback={<PageLoader />}>{element}</Suspense>
);

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route
      element={
        <>
          <ScrollRestoration />
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </>
      }
      errorElement={<ErrorPage />}
    >
      <Route path="/" element={<StorefrontLayout />}>
        <Route index element={lazyRoute(<Home />)} />
        <Route path="/cart" element={lazyRoute(<Cart />)} />
        <Route path="/checkout" element={lazyRoute(<Checkout />)} />
        <Route path="/address" element={lazyRoute(<Address />)} />
        <Route path="/payment" element={lazyRoute(<Payment />)} />
        <Route path="/payment-result" element={lazyRoute(<PaymentResult />)} />
        <Route path="/profile" element={lazyRoute(<Profile />)} />
        <Route path="/order-history" element={lazyRoute(<OrderHistory />)} />
        <Route path="/order-details/:id" element={lazyRoute(<OrderDetail />)} />
        <Route path="/my-reviews" element={lazyRoute(<MyReviews />)} />
        <Route path="/write-review/:productId" element={lazyRoute(<WriteReview />)} />
        <Route path="/auth/product/:productId" element={lazyRoute(<AuthProductDetail />)} />
        <Route
          path="/chat"
          element={
            <ProtectedRoute>
              {lazyRoute(<Chat />)}
            </ProtectedRoute>
          }
        />
        <Route path="/disputes" element={lazyRoute(<MyDisputes />)} />
        <Route path="/create-dispute/:orderItemId" element={lazyRoute(<CreateDisputeForm />)} />
        <Route path="/return-requests" element={lazyRoute(<ReturnRequestsList />)} />
      </Route>

      {/* Admin routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={ADMIN_ROLES}>
            <AdminDashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={lazyRoute(<OverviewA />)} />

        <Route
          path="manage-users"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.SUPPORT, ROLES.MONITOR]}>
              {lazyRoute(<ManageUser />)}
            </ProtectedRoute>
          }
        />

        <Route
          path="manage-stores"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.FINANCE, ROLES.MONITOR]}>
              {lazyRoute(<ManageStore />)}
            </ProtectedRoute>
          }
        />

        <Route
          path="manage-products"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.MONITOR]}>
              {lazyRoute(<ManageProductA />)}
            </ProtectedRoute>
          }
        />

        <Route
          path="manage-orders"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.FINANCE, ROLES.MONITOR]}>
              {lazyRoute(<ManageOrderAdmin />)}
            </ProtectedRoute>
          }
        />

        <Route
          path="manage-return-requests"
          element={
            <ProtectedRoute
              allowedRoles={[ROLES.ADMIN, ROLES.SUPPORT, ROLES.FINANCE, ROLES.MONITOR]}
            >
              {lazyRoute(<ManageReturnRequestAdmin />)}
            </ProtectedRoute>
          }
        />

        <Route
          path="manage-disputes"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.SUPPORT, ROLES.MONITOR]}>
              {lazyRoute(<ManageDisputes />)}
            </ProtectedRoute>
          }
        />

        <Route
          path="manage-reviews"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.SUPPORT, ROLES.MONITOR]}>
              {lazyRoute(<ManageReviews />)}
            </ProtectedRoute>
          }
        />

        <Route
          path="manage-vouchers"
          element={
            <ProtectedRoute
              allowedRoles={[ROLES.ADMIN, ROLES.SUPPORT, ROLES.FINANCE, ROLES.MONITOR]}
            >
              {lazyRoute(<ManageVoucher />)}
            </ProtectedRoute>
          }
        />

        <Route
          path="chat"
          element={
            <ProtectedRoute allowedRoles={ADMIN_ROLES}>
              {lazyRoute(<Chat />)}
            </ProtectedRoute>
          }
        />

        <Route
          path="security"
          element={
            <ProtectedRoute allowedRoles={ADMIN_ROLES}>
              {lazyRoute(<AdminSetup2FA />)}
            </ProtectedRoute>
          }
        />
      </Route>

      {/* Seller Dashboard routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute allowedRoles={[ROLES.SELLER]}>
            <ManagerDashboardSellerLaydout />
          </ProtectedRoute>
        }
        errorElement={<ErrorPage />}
      >
        <Route path="overview" element={lazyRoute(<Overview />)} />
        <Route path="manage-product" element={lazyRoute(<ManageProduct />)} />
        <Route path="manage-inventory" element={lazyRoute(<ManageInventory />)} />
        <Route path="manage-store" element={lazyRoute(<ManageStoreProfile />)} />
        <Route path="product/:id" element={lazyRoute(<ProductDetail />)} errorElement={<ErrorPage />} />
        <Route path="manage-order" element={lazyRoute(<ManageOrder />)} />
        <Route path="manage-shipping" element={lazyRoute(<ManageShipping />)} />
        <Route path="manage-dispute" element={lazyRoute(<ManageDispute />)} />
        <Route path="manage-return-request" element={lazyRoute(<ManageReturnRequest />)} />
      </Route>

      <Route element={<AccountLayout />}>
        <Route path="/locked-account" element={lazyRoute(<LockedAccount />)} />
        <Route path="/pending-account" element={lazyRoute(<PendingAccount />)} />
        <Route path="/signin" element={lazyRoute(<SignIn />)} />
        <Route path="/admin/setup-2fa" element={lazyRoute(<AdminSetup2FA />)} />
        <Route path="/signup" element={lazyRoute(<SignUp />)} />
        <Route path="/store-registration" element={lazyRoute(<StoreRegistration />)} />
        <Route path="/forgot-password" element={lazyRoute(<ForgotPassword />)} />
      </Route>
      <Route path="*" element={<ErrorPage />} />
    </Route>
  )
);

function App() {
  return (
    <div className="font-bodyFont">
      <ToastContainer
        position="top-right"
        autoClose={2800}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
      />
      <RouterProvider router={router} />
    </div>
  );
}

export default App;
