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

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import ManagerDashboardSellerLaydout from "./pages/DashboardSeller/ManagerDashboardSellerLaydout";
import ManageProduct from "./pages/DashboardSeller/ManageProduct/ManageProduct";
import ProductDetail from "./pages/DashboardSeller/ManageProduct/ProductDetail";
import ManageStoreProfile from "./pages/DashboardSeller/ManageStoreProfile/ManageStoreProfile";
import ManageInventory from "./pages/DashboardSeller/ManageProduct/ManageInventory";
import ManageOrder from "./pages/DashboardSeller/ManageOrder/ManageOrderHistory";
import ManageDispute from "./pages/DashboardSeller/ManageDispute/ManageDispute";
import ManageReturnRequest from "./pages/DashboardSeller/ManageReturnRequest/ManageReturnRequest";
import ManageShipping from "./pages/DashboardSeller/ManageShipping/ManageShipping";
import Overview from "./pages/DashboardSeller/Overview/Overview";
import OverviewA from "./pages/DashboardAdmin/Overview/Overview";

import SignIn from "./pages/SignIn.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ErrorPage from "./pages/ErrorPage.jsx";

import Home from "./pages/Home.jsx";
import Cart from "./pages/Cart/Cart";
import Checkout from "./pages/Checkout/Checkout";
import Address from "./pages/Address/Address";
import SignUp from "./pages/SignUp";
import Payment from "./pages/Payment/Payment";
import PaymentResult from "./pages/PaymentResult/PaymentResult";
import StoreRegistration from "./pages/StoreRegistration";
import OrderHistory from "./pages/OrderHistory/OrderHistory";
import OrderDetail from "./pages/OrderHistory/OrderDetail";
import MyReviews from "./pages/MyReviews/MyReviews";
import WriteReview from "./pages/Review/WriteReview";
import AuthProductDetail from "./pages/ProductDetail/AuthProductDetail";
import Chat from "./pages/Chat/Chat";
import MyDisputes from "./pages/Disputes/MyDisputes";
import CreateDisputeForm from "./pages/Disputes/CreateDisputeForm";
import Profile from "./pages/Profile/Profile";
import ReturnRequestsList from "./pages/ReturnRequests/ReturnRequestsList";

import ManageUser from "./pages/DashboardAdmin/ManageUser/ManageUser";
import ManageStore from "./pages/DashboardAdmin/ManageShop/ManageStore";
import ManageProductA from "./pages/DashboardAdmin/ManageProduct/ManageProduct";
import ManageVoucher from "./pages/DashboardAdmin/ManageVoucher/ManageVoucher";
import ManageOrderAdmin from "./pages/DashboardAdmin/ManageOrder/ManageOrder";
import ManageReturnRequestAdmin from "./pages/DashboardAdmin/ManageReturnRequest/ManageReturnRequest";
import ManageReviews from "./pages/DashboardAdmin/ManageReview/ManageReviews";
import ManageDisputes from "./pages/DashboardAdmin/ManageDispute/ManageDisputes";
import AdminDashboardLayout from "./pages/DashboardAdmin/ManagerDashboardAdminLaydout";
import ProtectedRoute from "./components/ProtectedRoute";
import { ROLES, ADMIN_ROLES } from "./utils/roles";
import AdminSetup2FA from "./pages/AdminSetup2FA.jsx";
import LockedAccount from "./pages/LockedAccount";
import PendingAccount from "./pages/PendingAccount";

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<><ScrollRestoration /><Outlet /></>} errorElement={<ErrorPage />}>
      <Route path="/" element={<StorefrontLayout />}>
        <Route index element={<Home />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/address" element={<Address />} />
        <Route path="/payment" element={<Payment />} />
        <Route path="/payment-result" element={<PaymentResult />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/order-history" element={<OrderHistory />} />
        <Route path="/order-details/:id" element={<OrderDetail />} />
        <Route path="/my-reviews" element={<MyReviews />} />
        <Route path="/write-review/:productId" element={<WriteReview />} />
        <Route path="/auth/product/:productId" element={<AuthProductDetail />} />
        <Route
          path="/chat"
          element={
            <ProtectedRoute>
              <Chat />
            </ProtectedRoute>
          }
        />
        <Route path="/disputes" element={<MyDisputes />} />
        <Route path="/create-dispute/:orderItemId" element={<CreateDisputeForm />} />
        <Route path="/return-requests" element={<ReturnRequestsList />} />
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
        <Route index element={<OverviewA />} />

        <Route
          path="manage-users"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.SUPPORT, ROLES.MONITOR]}>
              <ManageUser />
            </ProtectedRoute>
          }
        />

        <Route
          path="manage-stores"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.FINANCE, ROLES.MONITOR]}>
              <ManageStore />
            </ProtectedRoute>
          }
        />

        <Route
          path="manage-products"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.MONITOR]}>
              <ManageProductA />
            </ProtectedRoute>
          }
        />

        <Route
          path="manage-orders"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.FINANCE, ROLES.MONITOR]}>
              <ManageOrderAdmin />
            </ProtectedRoute>
          }
        />

        <Route
          path="manage-return-requests"
          element={
            <ProtectedRoute
              allowedRoles={[ROLES.ADMIN, ROLES.SUPPORT, ROLES.FINANCE, ROLES.MONITOR]}
            >
              <ManageReturnRequestAdmin />
            </ProtectedRoute>
          }
        />

        <Route
          path="manage-disputes"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.SUPPORT, ROLES.MONITOR]}>
              <ManageDisputes />
            </ProtectedRoute>
          }
        />

        <Route
          path="manage-reviews"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.SUPPORT, ROLES.MONITOR]}>
              <ManageReviews />
            </ProtectedRoute>
          }
        />

        <Route
          path="manage-vouchers"
          element={
            <ProtectedRoute
              allowedRoles={[ROLES.ADMIN, ROLES.SUPPORT, ROLES.FINANCE, ROLES.MONITOR]}
            >
              <ManageVoucher />
            </ProtectedRoute>
          }
        />

        <Route
          path="chat"
          element={
            <ProtectedRoute allowedRoles={ADMIN_ROLES}>
              <Chat />
            </ProtectedRoute>
          }
        />

        <Route
          path="security"
          element={
            <ProtectedRoute allowedRoles={ADMIN_ROLES}>
              <AdminSetup2FA />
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
        <Route path="overview" element={<Overview />} />
        <Route path="manage-product" element={<ManageProduct />} />
        <Route path="manage-inventory" element={<ManageInventory />} />
        <Route path="manage-store" element={<ManageStoreProfile />} />
        <Route path="product/:id" element={<ProductDetail />} errorElement={<ErrorPage />} />
        <Route path="manage-order" element={<ManageOrder />} />
        <Route path="manage-shipping" element={<ManageShipping />} />
        <Route path="manage-dispute" element={<ManageDispute />} />
        <Route path="manage-return-request" element={<ManageReturnRequest />} />
      </Route>

      <Route element={<AccountLayout />}>
        <Route path="/locked-account" element={<LockedAccount />} />
        <Route path="/pending-account" element={<PendingAccount />} />
        <Route path="/signin" element={<SignIn />} />
        <Route path="/admin/setup-2fa" element={<AdminSetup2FA />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/store-registration" element={<StoreRegistration />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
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
