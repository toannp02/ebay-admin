import React, { useEffect, useState } from 'react';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { shopiiColors, shopiiFontFamily, shopiiPalette } from '../../styles/shopiiTheme';
import ebayLogo from '../../assets/images/ebayLogo.png';
import {
  Box,
  CssBaseline,
  AppBar,
  Toolbar,
  Drawer,
  List,
  ListSubheader,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Divider,
  IconButton,
  Container,
  Avatar,
  Tooltip,
  Stack,
  Link,
  useMediaQuery,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded';
import PeopleAltRoundedIcon from '@mui/icons-material/PeopleAltRounded';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import Inventory2RoundedIcon from '@mui/icons-material/Inventory2Rounded';
import ShoppingBagRoundedIcon from '@mui/icons-material/ShoppingBagRounded';
import AssignmentReturnRoundedIcon from '@mui/icons-material/AssignmentReturnRounded';
import GavelRoundedIcon from '@mui/icons-material/GavelRounded';
import ReviewsRoundedIcon from '@mui/icons-material/ReviewsRounded';
import LocalOfferRoundedIcon from '@mui/icons-material/LocalOfferRounded';
import SupportAgentRoundedIcon from '@mui/icons-material/SupportAgentRounded';
import SecurityRoundedIcon from '@mui/icons-material/SecurityRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import { Link as RouterLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../features/auth/authSlice';
import adminApi from '../../services/adminApi';
import { ROLES, ADMIN_ROLES } from '../../utils/roles';
import { StatusBadge } from './shared/AdminComponents';
import { toast } from 'react-toastify';

const DRAWER_WIDTH = 240;
const COLLAPSED_WIDTH = 64;
const HEADER_HEIGHT = 60;
const WORKSPACE_GUTTER = { xs: 2, sm: 3, lg: 4 };

const adminTheme = createTheme({
  palette: {
    ...shopiiPalette,
    primary: {
      ...shopiiPalette.primary,
      light: shopiiColors.tint,
    },
  },
  typography: {
    fontFamily: shopiiFontFamily,
    h5: { fontSize: '1.75rem', fontWeight: 650, lineHeight: 1.2, letterSpacing: '-0.02em' },
    subtitle1: { fontSize: '1.0625rem', fontWeight: 650, lineHeight: 1.35 },
    body2: { fontSize: '0.9375rem', lineHeight: 1.45 },
    caption: { fontSize: '0.8125rem', lineHeight: 1.4 },
    button: {
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 6,
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { minHeight: 36 } },
    },
    MuiButtonBase: {
      styleOverrides: {
        root: { '&.Mui-focusVisible': { outline: `2px solid ${shopiiColors.primary}`, outlineOffset: 2 } },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: { root: { backgroundColor: '#fff' } },
    },
    MuiTableContainer: {
      styleOverrides: { root: { '&:focus-visible': { outline: `2px solid ${shopiiColors.primary}`, outlineOffset: -2 } } },
    },
  },
});

const NAV_GROUPS = [
  {
    header: 'Tổng quan',
    items: [
      {
        label: 'Bảng điều khiển',
        path: '/admin',
        exact: true,
        icon: <DashboardRoundedIcon fontSize="small" />,
        roles: ADMIN_ROLES,
      },
    ],
  },
  {
    header: 'Vận hành sàn',
    items: [
      {
        label: 'Người dùng & Nhân sự',
        path: '/admin/manage-users',
        icon: <PeopleAltRoundedIcon fontSize="small" />,
        roles: [ROLES.ADMIN, ROLES.SUPPORT, ROLES.MONITOR],
      },
      {
        label: 'Quản lý Cửa hàng',
        path: '/admin/manage-stores',
        icon: <StorefrontRoundedIcon fontSize="small" />,
        roles: [ROLES.ADMIN, ROLES.FINANCE, ROLES.MONITOR],
      },
      {
        label: 'Sản phẩm & Danh mục',
        path: '/admin/manage-products',
        icon: <Inventory2RoundedIcon fontSize="small" />,
        roles: [ROLES.ADMIN, ROLES.MONITOR],
      },
      {
        label: 'Quản lý Đơn hàng',
        path: '/admin/manage-orders',
        icon: <ShoppingBagRoundedIcon fontSize="small" />,
        roles: [ROLES.ADMIN, ROLES.FINANCE, ROLES.MONITOR],
      },
      {
        label: 'Khuyến mãi (Voucher)',
        path: '/admin/manage-vouchers',
        icon: <LocalOfferRoundedIcon fontSize="small" />,
        roles: [ROLES.ADMIN, ROLES.SUPPORT, ROLES.FINANCE, ROLES.MONITOR],
      },
    ],
  },
  {
    header: 'Hậu mãi & Kiểm duyệt',
    items: [
      {
        label: 'Trả hàng / Hoàn tiền',
        path: '/admin/manage-return-requests',
        icon: <AssignmentReturnRoundedIcon fontSize="small" />,
        roles: [ROLES.ADMIN, ROLES.SUPPORT, ROLES.FINANCE, ROLES.MONITOR],
      },
      {
        label: 'Giải quyết Khiếu nại',
        path: '/admin/manage-disputes',
        icon: <GavelRoundedIcon fontSize="small" />,
        roles: [ROLES.ADMIN, ROLES.SUPPORT, ROLES.MONITOR],
      },
      {
        label: 'Kiểm duyệt Đánh giá',
        path: '/admin/manage-reviews',
        icon: <ReviewsRoundedIcon fontSize="small" />,
        roles: [ROLES.ADMIN, ROLES.SUPPORT, ROLES.MONITOR],
      },
      {
        label: 'Hỗ trợ trực tuyến',
        path: '/admin/chat',
        icon: <SupportAgentRoundedIcon fontSize="small" />,
        roles: ADMIN_ROLES,
      },
    ],
  },
  {
    header: 'Bảo mật',
    items: [
      {
        label: 'Xác thực 2 lớp (2FA)',
        path: '/admin/security',
        icon: <SecurityRoundedIcon fontSize="small" />,
        roles: ADMIN_ROLES,
      },
    ],
  },
];

export default function AdminDashboardLayout() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();
  const isMobile = useMediaQuery('(max-width:960px)');

  const authUser = useSelector((state) => state.auth?.user);
  const userRole = authUser?.role;

  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dashboardTitle, setDashboardTitle] = useState('Bảng điều khiển quản trị');
  const [adminInfo, setAdminInfo] = useState(null);

  useEffect(() => {
    let mounted = true;
    const fetchProfile = async () => {
      try {
        const res = await adminApi.getProfile();
        if (mounted && res.data?.success && res.data?.data) {
          setAdminInfo(res.data.data);
        }
      } catch (err) {
        console.warn('Không tải được thông tin hồ sơ admin:', err?.message);
      }
    };
    fetchProfile();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSetDashboardTitle = (title) => {
    if (title) setDashboardTitle(title);
  };

  const handleSignOut = () => {
    dispatch(logout());
    sessionStorage.removeItem('temp2fa');
    toast.info('Đã đăng xuất khỏi trang quản trị');
    navigate('/signin', { replace: true });
  };

  const isPathActive = (item) => {
    if (item.exact) {
      return location.pathname === item.path || location.pathname === `${item.path}/`;
    }
    return location.pathname.startsWith(item.path);
  };

  const showFullLabels = isMobile || desktopOpen;
  const currentWidth = isMobile
    ? 0
    : desktopOpen
    ? DRAWER_WIDTH
    : COLLAPSED_WIDTH;

  const displayUser = adminInfo || authUser || {};
  const isReadOnlyRole = userRole === ROLES.MONITOR;

  const drawerContent = (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.paper',
        color: 'text.primary',
      }}
    >
      {/* Brand Header */}
      <Stack
        direction="row"
        alignItems="center"
        justifyContent={showFullLabels ? 'space-between' : 'center'}
        sx={{
          px: showFullLabels ? 2.5 : 1,
          height: HEADER_HEIGHT,
          borderBottom: 1,
          borderColor: 'divider',
          flexShrink: 0,
        }}
      >
        {showFullLabels && (
          <Link
            component={RouterLink}
            to="/admin"
            onClick={() => setMobileOpen(false)}
            aria-label="eBay Admin"
            underline="none"
            sx={{ display: 'inline-flex', alignItems: 'center' }}
          >
            <Box
              component="img"
              src={ebayLogo}
              alt="eBay"
              sx={{ height: 32, width: 'auto', display: 'block' }}
            />
          </Link>
        )}

        <IconButton
          size="small"
          onClick={() => (isMobile ? setMobileOpen(false) : setDesktopOpen(!desktopOpen))}
          aria-label={isMobile ? 'Đóng menu' : desktopOpen ? 'Thu gọn menu' : 'Mở rộng menu'}
        >
          {showFullLabels ? <ChevronLeftIcon /> : <MenuIcon />}
        </IconButton>
      </Stack>

      {/* Navigation List */}
      <Box
        component="nav"
        aria-label="Điều hướng quản trị"
        sx={{
          flexGrow: 1,
          overflowY: 'auto',
          overflowX: 'hidden',
          py: 2,
          px: 1.5,
        }}
      >
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (it) => !userRole || it.roles.includes(userRole)
          );
          if (visibleItems.length === 0) return null;

          return (
            <List
              key={group.header}
              disablePadding
              sx={{ mb: 2 }}
              subheader={
                showFullLabels ? (
                  <ListSubheader
                    disableSticky
                    sx={{
                      bgcolor: 'transparent',
                      color: 'text.secondary',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      lineHeight: '28px',
                      px: 1.5,
                      mb: 0.25,
                    }}
                  >
                    {group.header}
                  </ListSubheader>
                ) : null
              }
            >
              {visibleItems.map((item) => {
                const active = isPathActive(item);
                const btn = (
                  <ListItemButton
                    key={item.path}
                    component={RouterLink}
                    to={item.path}
                    selected={active}
                    aria-current={active ? 'page' : undefined}
                    aria-label={showFullLabels ? undefined : item.label}
                    onClick={() => {
                      if (isMobile) setMobileOpen(false);
                    }}
                    sx={{
                      minHeight: isMobile ? 44 : 40,
                      borderRadius: 1,
                      mb: 0.5,
                      py: 0.5,
                      px: showFullLabels ? 1.5 : 0,
                      justifyContent: showFullLabels ? 'initial' : 'center',
                      color: 'text.secondary',
                      '&.Mui-selected, &.Mui-selected:hover': {
                        bgcolor: 'primary.light',
                        color: 'primary.dark',
                      },
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        minWidth: 0,
                        mr: showFullLabels ? 1.5 : 0,
                        justifyContent: 'center',
                        color: 'inherit',
                      }}
                    >
                      {item.icon}
                    </ListItemIcon>
                    {showFullLabels && (
                      <ListItemText
                        primary={item.label}
                        primaryTypographyProps={{
                          fontSize: '0.9375rem',
                          fontWeight: active ? 650 : 500,
                          noWrap: true,
                        }}
                      />
                    )}
                  </ListItemButton>
                );

                return showFullLabels ? (
                  btn
                ) : (
                  <Tooltip key={item.path} title={item.label} placement="right" arrow>
                    {btn}
                  </Tooltip>
                );
              })}
            </List>
          );
        })}
      </Box>

      {/* Bottom Footer Actions */}
      <Divider />
      <Box sx={{ p: 1.25 }}>
        <Tooltip title={showFullLabels ? '' : 'Xem trang người mua'} placement="right" arrow>
          <ListItemButton
            component={RouterLink}
            to="/"
            aria-label={showFullLabels ? undefined : 'Xem trang cửa hàng'}
            sx={{
              minHeight: 40,
              borderRadius: 1,
              mb: 0.5,
              px: showFullLabels ? 1.5 : 0,
              justifyContent: showFullLabels ? 'initial' : 'center',
              color: 'text.secondary',
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: 0,
                mr: showFullLabels ? 1.5 : 0,
                justifyContent: 'center',
                color: 'inherit',
              }}
            >
              <OpenInNewRoundedIcon fontSize="small" />
            </ListItemIcon>
            {showFullLabels && (
              <ListItemText
                primary="Xem trang cửa hàng"
                primaryTypographyProps={{ fontSize: '0.84rem', fontWeight: 500 }}
              />
            )}
          </ListItemButton>
        </Tooltip>

        <Tooltip title={showFullLabels ? '' : 'Đăng xuất'} placement="right" arrow>
          <ListItemButton
            component="button"
            onClick={handleSignOut}
            aria-label={showFullLabels ? undefined : 'Đăng xuất'}
            sx={{
              width: '100%',
              minHeight: 40,
              borderRadius: 1,
              px: showFullLabels ? 1.5 : 0,
              justifyContent: showFullLabels ? 'initial' : 'center',
              color: 'text.secondary',
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: 0,
                mr: showFullLabels ? 1.5 : 0,
                justifyContent: 'center',
                color: 'inherit',
              }}
            >
              <LogoutRoundedIcon fontSize="small" />
            </ListItemIcon>
            {showFullLabels && (
              <ListItemText
                primary="Đăng xuất"
                primaryTypographyProps={{ fontSize: '0.84rem', fontWeight: 600 }}
              />
            )}
          </ListItemButton>
        </Tooltip>
      </Box>
    </Box>
  );

  return (
    <ThemeProvider theme={adminTheme}>
      <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
        <CssBaseline />

        {/* Sticky Top AppBar */}
        <AppBar
          position="fixed"
          elevation={0}
          sx={{
            bgcolor: 'background.paper',
            color: 'text.primary',
            borderBottom: 1,
            borderColor: 'divider',
            width: isMobile ? '100%' : `calc(100% - ${currentWidth}px)`,
            ml: isMobile ? 0 : `${currentWidth}px`,
            transition: 'width 0.2s ease, margin-left 0.2s ease',
          }}
        >
          <Toolbar disableGutters sx={{ height: HEADER_HEIGHT, minHeight: { sm: HEADER_HEIGHT }, px: WORKSPACE_GUTTER, gap: 1.5 }}>
            {isMobile && (
              <IconButton
                edge="start"
                onClick={() => setMobileOpen(true)}
                sx={{ color: 'text.primary' }}
                aria-label="Mở menu"
                aria-expanded={mobileOpen}
              >
                <MenuIcon />
              </IconButton>
            )}

            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography
                component="span"
                variant="body2"
                noWrap
                sx={{ display: 'block', fontWeight: 600 }}
              >
                {dashboardTitle}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1.5} alignItems="center">
              {isReadOnlyRole && (
                <StatusBadge status="monitor" customLabel="Chỉ xem" showDot={false} />
              )}

              <Stack
                direction="row"
                spacing={1.25}
                alignItems="center"
              >
                <Avatar
                  src={displayUser.avatarURL || ''}
                  alt={displayUser.fullname || displayUser.username || 'Admin'}
                  sx={{ width: 32, height: 32, bgcolor: 'primary.light', color: 'primary.dark', fontSize: '0.875rem', fontWeight: 650 }}
                >
                  {(displayUser.fullname || displayUser.username || 'A')[0]?.toUpperCase()}
                </Avatar>
                <Box sx={{ display: { xs: 'none', sm: 'block' }, maxWidth: 160 }}>
                  <Typography
                    variant="body2"
                    noWrap
                    sx={{ fontWeight: 650, lineHeight: 1.25 }}
                  >
                    {displayUser.fullname || displayUser.username || 'Admin'}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: 'text.secondary', display: 'block', textTransform: 'capitalize' }}
                  >
                    {displayUser.role || 'admin'}
                  </Typography>
                </Box>
              </Stack>

            </Stack>
          </Toolbar>
        </AppBar>

        {/* Responsive Navigation Drawer */}
        {isMobile ? (
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            ModalProps={{ keepMounted: true }}
            sx={{
              '& .MuiDrawer-paper': {
                width: DRAWER_WIDTH,
                boxSizing: 'border-box',
                borderRight: 1,
                borderColor: 'divider',
              },
            }}
          >
            {drawerContent}
          </Drawer>
        ) : (
          <Drawer
            variant="permanent"
            open={desktopOpen}
            sx={{
              width: currentWidth,
              flexShrink: 0,
              transition: 'width 0.2s ease',
              '& .MuiDrawer-paper': {
                width: currentWidth,
                boxSizing: 'border-box',
                borderRight: 1,
                borderColor: 'divider',
                overflowX: 'hidden',
                transition: 'width 0.2s ease',
              },
            }}
          >
            {drawerContent}
          </Drawer>
        )}

        {/* Main Workspace Canvas */}
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            minWidth: 0,
            minHeight: '100vh',
            bgcolor: 'background.default',
            pt: `${HEADER_HEIGHT}px`,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <Container disableGutters maxWidth="xl" sx={{ py: { xs: 3, lg: 4 }, px: WORKSPACE_GUTTER, flexGrow: 1 }}>
            <Outlet context={{ handleSetDashboardTitle, userRole, isReadOnlyRole }} />
          </Container>

        </Box>
      </Box>
    </ThemeProvider>
  );
}
