import * as React from 'react';
import { styled, createTheme, ThemeProvider } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { shopiiColors, shopiiFontFamily, shopiiPalette } from '../../styles/shopiiTheme';
import CssBaseline from '@mui/material/CssBaseline';
import MuiDrawer from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import MuiAppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import List from '@mui/material/List';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import { Chip, Avatar } from '@mui/material'
import IconButton from '@mui/material/IconButton';
import Container from '@mui/material/Container';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import AccountBoxIcon from '@mui/icons-material/AccountBox';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import Link from '@mui/material/Link';
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import AuthenService from '../../services/api/AuthenService';
import SellerService from '../../services/api/SellerService';
import { resetUserInfo } from "../../redux/slices/orebi.slice";
import { useDispatch } from "react-redux";
import { logout } from "../../features/auth/authSlice";
import WarehouseIcon from '@mui/icons-material/Warehouse';   // Tồn kho
import StorefrontIcon from '@mui/icons-material/Storefront';
import WidgetsIcon from '@mui/icons-material/Widgets';
import ConfirmationNumberIcon from '@mui/icons-material/ConfirmationNumber';
import FeedbackIcon from '@mui/icons-material/Feedback';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import KeyboardReturnIcon from '@mui/icons-material/KeyboardReturn';
import Collapse from '@mui/material/Collapse';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import LocalShippingIcon from '@mui/icons-material/LocalShipping'; // Thêm icon mới
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DashboardIcon from '@mui/icons-material/Dashboard';
import HomeIcon from '@mui/icons-material/Home'; // Add Home icon

import {
  Outlet,
  useLocation,
  useNavigate
} from "react-router-dom";
import { useState } from 'react';
import { useEffect } from 'react';
import axios from 'axios';

function Copyright(props) {
  return (
    <Typography variant="body2" color="text.secondary" align="center" {...props}>
      {'Copyright © '}
      <Link color="inherit" href="#!">
        EKay
      </Link>{' '}
      {new Date().getFullYear()}
      {'.'}
    </Typography>
  );
}

const drawerWidth = 260;

const theme = createTheme({
  palette: {
    ...shopiiPalette,
    secondary: {
      main: '#476586',
    },
    success: {
      main: '#10b981', // Green
      light: '#34d399',
      dark: '#059669'
    },
    error: {
      main: '#ef4444', // Red
      light: '#f87171',
      dark: '#dc2626'
    },
    warning: {
      main: '#f59e0b', // Amber
      light: '#fbbf24',
      dark: '#d97706'
    },
    info: {
      main: '#0ea5e9', // Sky blue
      light: '#38bdf8',
      dark: '#0284c7'
    },
  },
  shape: {
    borderRadius: 8
  },
  typography: {
    fontFamily: shopiiFontFamily,
    h1: { fontWeight: 700 },
    h2: { fontWeight: 700 },
    h3: { fontWeight: 700 },
    h4: { fontWeight: 600 },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
    subtitle1: { fontWeight: 500 },
    subtitle2: { fontWeight: 500 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 8,
          textTransform: 'none',
          fontWeight: 650,
        }
      }
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          border: `1px solid ${shopiiColors.line}`,
          boxShadow: 'none',
        }
      }
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 10
        }
      }
    }
  }
});

const AppBar = styled(MuiAppBar, {
  shouldForwardProp: (prop) => prop !== 'open',
})(({ theme, open }) => ({
  zIndex: theme.zIndex.drawer + 1,
  [theme.breakpoints.down('md')]: { zIndex: theme.zIndex.appBar },
  transition: theme.transitions.create(['width', 'margin'], {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen,
  }),
  background: theme.palette.background.paper,
  color: theme.palette.text.primary,
  borderBottom: `1px solid ${theme.palette.divider}`,
  boxShadow: 'none',
  ...(open && {
    marginLeft: drawerWidth,
    width: `calc(100% - ${drawerWidth}px)`,
    transition: theme.transitions.create(['width', 'margin'], {
      easing: theme.transitions.easing.sharp,
      duration: theme.transitions.duration.enteringScreen,
    }),
  }),
}));

const Drawer = styled(MuiDrawer, { shouldForwardProp: (prop) => prop !== 'open' })(
  ({ theme, open }) => ({
    '& .MuiDrawer-paper': {
      position: 'relative',
      whiteSpace: 'nowrap',
      width: drawerWidth,
      backgroundColor: theme.palette.background.paper,
      borderRight: `1px solid ${theme.palette.divider}`,
      transition: theme.transitions.create('width', {
        easing: theme.transitions.easing.sharp,
        duration: theme.transitions.duration.enteringScreen,
      }),
      boxSizing: 'border-box',
      ...(!open && {
        overflowX: 'hidden',
        transition: theme.transitions.create('width', {
          easing: theme.transitions.easing.sharp,
          duration: theme.transitions.duration.leavingScreen,
        }),
        width: theme.spacing(7),
        [theme.breakpoints.up('sm')]: {
          width: theme.spacing(9),
        },
      }),
      '& .MuiListItemButton-root': {
        borderRadius: theme.shape.borderRadius,
        margin: '0 8px',
        marginBottom: '4px',
      },
      '& .MuiListItemIcon-root': {
        color: theme.palette.primary.main,
        minWidth: 36,
      },
      '& .MuiListItemText-root': {
        fontSize: '0.9rem',
      },
    },
  }),
);

// Enhanced list item for sidebar menu
const StyledListItemButton = styled(ListItemButton)(({ theme }) => ({
  borderRadius: theme.shape.borderRadius,
  margin: '4px 8px',
  transition: 'background-color 150ms ease',
  '&:hover': {
    backgroundColor: shopiiColors.tint,
  },
  '&.Mui-selected, &.Mui-selected:hover': {
    backgroundColor: shopiiColors.tint,
    '& .MuiListItemIcon-root': {
      color: theme.palette.primary.main,
    },
    '& .MuiListItemText-primary': {
      fontWeight: 600,
      color: theme.palette.primary.main,
    },
  },
}));

export default function ManagerDashboardSellerLaydout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { key: locationKey } = useLocation();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [dashboardTitle, setDashboardTitle] = React.useState("Dashboard");
  const [open, setOpen] = React.useState(true);
  const [mobileMenu, setMobileMenu] = React.useState(false);
  const showLabels = isMobile || open;
  const DrawerView = isMobile ? MuiDrawer : Drawer;
  const [currentPath, setCurrentPath] = useState("");
  const toggleDrawer = () => {
    if (isMobile) setMobileMenu((previous) => !previous);
    else setOpen((previous) => !previous);
  };
  const [storeInfo, setStoreInfo] = useState(null);

  useEffect(() => setMobileMenu(false), [locationKey]);

  useEffect(() => {
    SellerService.getStoreProfile()
      .then(res => setStoreInfo(res.data))
      .catch(() => setStoreInfo(null));
    
    // Track current path for highlighting active menu items
    const path = window.location.pathname;
    setCurrentPath(path);
  }, []);

  const [openOrderMgmt, setOpenOrderMgmt] = React.useState(false);
  const handleToggleOrderMgmt = () => {
    setOpenOrderMgmt((prev) => !prev);
  };

  const handleSetDashboardTitle = (newDashboardTitle) => {
    setDashboardTitle(newDashboardTitle);
  }

  const isActive = (path) => {
    return currentPath.includes(path);
  };

  const handleOnclickOverview = () => {
    navigate("/overview");
    setCurrentPath("/overview");
  }
  const handleOnclickProducts = () => {
    navigate("/manage-product");
    setCurrentPath("/manage-product");
  }

  const handleOnclickStoreProfile = () => {
    navigate("/manage-store");
    setCurrentPath("/manage-store");
  };

  const handleOnclickInventory = () => {
    navigate("/manage-inventory");
    setCurrentPath("/manage-inventory");
  }

  const handleOnclickOrder = () => {
    navigate("/manage-order");
    setCurrentPath("/manage-order");
  };
  const handleOnclickDispute = () => {
    navigate("/manage-dispute");
    setCurrentPath("/manage-dispute");
  }
  const handleOnclickReturnRequest = () => {
    navigate("/manage-return-request");
    setCurrentPath("/manage-return-request");
  }

  // Thêm hàm xử lý click cho quản lý vận chuyển
  const handleOnclickShipping = () => {
    navigate("/manage-shipping");
    setCurrentPath("/manage-shipping");
  };
  
  // Add handler for home button click
  const handleOnclickHome = () => {
    navigate("/");
  };

  const handleOnclickSignout = async () => {
    try {
      // Call the AuthenService logout method which clears all tokens
      await AuthenService.logout();
      
      // Use the logout action from authSlice to clean up Redux state
      dispatch(logout());
      
      // Also reset user info in orebi slice
      dispatch(resetUserInfo());
      
      // Redirect to signin page
      navigate('/signin');
    } catch (error) {
      console.error('Logout error:', error);
      // Force navigation to signin even if there's an error
      navigate('/signin');
    }
  }

  return (
    <ThemeProvider theme={theme}>
      <Box sx={{ display: 'flex' }}>
        <CssBaseline />
        <AppBar position="absolute" open={showLabels && !isMobile}>
          <Toolbar
            sx={{
              px: { xs: 2, sm: 3 },
              '&.MuiToolbar-root': {
                height: 70
              }
            }}
          >
            <IconButton
              edge="start"
              color="inherit"
              aria-label="Open seller menu"
              aria-expanded={isMobile ? mobileMenu : open}
              onClick={toggleDrawer}
              sx={{
                mr: 1.5,
                ...(open && !isMobile && { display: 'none' }),
              }}
            >
              <MenuIcon />
            </IconButton>
            <Typography
              component="h1"
              variant="h5"
              color="inherit"
              noWrap
              sx={{ 
                flexGrow: 1,
                fontWeight: 600,
                fontSize: { xs: '1.125rem', sm: '1.375rem' },
              }}
            >
              {dashboardTitle}
            </Typography>
            {storeInfo ? (
              <Chip
                avatar={
                  <Avatar 
                    src={storeInfo.sellerId.avatarURL} 
                    alt={storeInfo.sellerId.fullname}
                    sx={{ 
                      width: 32, 
                      height: 32,
                      border: '2px solid white' 
                    }}
                  />
                }
                label={storeInfo.sellerId.fullname}
                sx={{ 
                  ml: 1,
                  fontWeight: 600,
                  maxWidth: { xs: 124, sm: 240 },
                  backgroundColor: shopiiColors.tint,
                  color: 'primary.dark',
                  height: 38
                }}
              />
            ) : (
              <Chip 
                avatar={<Avatar />} 
                label="Loading..." 
                sx={{ 
                  ml: 1,
                  backgroundColor: shopiiColors.tint,
                  color: 'primary.dark',
                }} 
              />
            )}
          </Toolbar>
        </AppBar>
        <DrawerView
          variant={isMobile ? 'temporary' : 'permanent'}
          open={isMobile ? mobileMenu : open}
          onClose={isMobile ? () => setMobileMenu(false) : undefined}
          PaperProps={isMobile ? { sx: { width: drawerWidth, maxWidth: '90vw' } } : undefined}
        >
          <Toolbar
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              px: [1],
              height: 70, // Match height with AppBar
              borderBottom: '1px solid',
              borderColor: 'divider',
            }}
          >
            {showLabels && (
              <Box sx={{ 
                display: 'flex', 
                alignItems: 'center',
                flex: 1,
                justifyContent: 'space-between'
              }}>
                <Typography
                  variant="h6"
                  component="div"
                  sx={{
                    fontWeight: 700,
                    color: theme.palette.primary.main,
                    ml: 2,
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  <StorefrontIcon sx={{ mr: 1 }} />
                  Seller Portal
                </Typography>
              </Box>
            )}
            <IconButton onClick={toggleDrawer} aria-label={showLabels ? 'Close seller menu' : 'Expand seller menu'}>
              <ChevronLeftIcon />
            </IconButton>
          </Toolbar>
          <Box 
            sx={{
              height: 'calc(100vh - 70px)', 
              overflowY: 'auto',
              py: 2,
              '&::-webkit-scrollbar': {
                width: '6px',
              },
              '&::-webkit-scrollbar-thumb': {
                backgroundColor: '#e2e8f0',
                borderRadius: '10px'
              }
            }}
          >
            <List component="nav">
              <StyledListItemButton 
                onClick={handleOnclickOverview} 
                selected={isActive("/overview")}
                sx={{ mb: 1 }}
              >
                <ListItemIcon>
                  <DashboardIcon />
                </ListItemIcon>
                {showLabels && <ListItemText primary="Dashboard" />}
              </StyledListItemButton>
              
              <StyledListItemButton 
                onClick={handleOnclickHome} 
                sx={{ mb: 1 }}
              >
                <ListItemIcon>
                  <HomeIcon />
                </ListItemIcon>
                {showLabels && <ListItemText primary="Go to Shop" />}
              </StyledListItemButton>
              
              {showLabels && (
                <Box sx={{ mx: 2, mt: 2, mb: 1 }}>
                  <Typography 
                    variant="caption" 
                    color="text.secondary" 
                    fontWeight={600}
                    sx={{ pl: 1 }}
                  >
                    STORE MANAGEMENT
                  </Typography>
                </Box>
              )}
              
              <StyledListItemButton 
                onClick={handleOnclickStoreProfile} 
                selected={isActive("/manage-store")}
              >
                <ListItemIcon>
                  <StorefrontIcon />
                </ListItemIcon>
                {showLabels && <ListItemText primary="Store Profile" />}
              </StyledListItemButton>
              
              <StyledListItemButton 
                onClick={handleOnclickProducts}
                selected={isActive("/manage-product")}
              >
                <ListItemIcon>
                  <WidgetsIcon />
                </ListItemIcon>
                {showLabels && <ListItemText primary="Products" />}
              </StyledListItemButton>
              
              <StyledListItemButton 
                onClick={handleOnclickInventory}
                selected={isActive("/manage-inventory")}
              >
                <ListItemIcon>
                  <WarehouseIcon />
                </ListItemIcon>
                {showLabels && <ListItemText primary="Inventory" />}
              </StyledListItemButton>
              
              {showLabels && (
                <Box sx={{ mx: 2, mt: 2, mb: 1 }}>
                  <Typography 
                    variant="caption" 
                    color="text.secondary" 
                    fontWeight={600}
                    sx={{ pl: 1 }}
                  >
                    ORDERS & SHIPPING
                  </Typography>
                </Box>
              )}

              <StyledListItemButton 
                onClick={handleOnclickOrder}
                selected={isActive("/manage-order")}
              >
                <ListItemIcon>
                  <ShoppingCartIcon />
                </ListItemIcon>
                {showLabels && <ListItemText primary="Orders" />}
              </StyledListItemButton>

              <StyledListItemButton 
                onClick={handleOnclickShipping}
                selected={isActive("/manage-shipping")}
              >
                <ListItemIcon>
                  <LocalShippingIcon />
                </ListItemIcon>
                {showLabels && <ListItemText primary="Shipping" />}
              </StyledListItemButton>
              
              
              
              {showLabels && (
                <Box sx={{ mx: 2, mt: 2, mb: 1 }}>
                  <Typography 
                    variant="caption" 
                    color="text.secondary" 
                    fontWeight={600}
                    sx={{ pl: 1 }}
                  >
                    CUSTOMER SERVICE
                  </Typography>
                </Box>
              )}
              
              <StyledListItemButton 
                onClick={handleOnclickReturnRequest}
                selected={isActive("/manage-return-request")}
              >
                <ListItemIcon>
                  <KeyboardReturnIcon />
                </ListItemIcon>
                {showLabels && <ListItemText primary="Return Requests" />}
              </StyledListItemButton>
              
              <StyledListItemButton 
                onClick={handleOnclickDispute}
                selected={isActive("/manage-dispute")}
              >
                <ListItemIcon>
                  <FeedbackIcon />
                </ListItemIcon>
                {showLabels && <ListItemText primary="Disputes" />}
              </StyledListItemButton>
              
              <Divider sx={{ my: 2 }} />
              
              <StyledListItemButton 
                onClick={handleOnclickSignout}
                sx={{ 
                  color: 'error.main',
                  '&:hover': {
                    bgcolor: 'error.light',
                    opacity: 0.1
                  }
                }}
              >
                <ListItemIcon sx={{ color: 'error.main' }}>
                  <MeetingRoomIcon />
                </ListItemIcon>
                {showLabels && <ListItemText primary="Sign Out" />}
              </StyledListItemButton>
            </List>
            
            {showLabels && (
              <Box sx={{ mt: 4, px: 2 }}>
                <Copyright />
                <Typography 
                  variant="caption" 
                  color="text.secondary" 
                  align="center" 
                  display="block" 
                  sx={{ mt: 1 }}
                >
                  v1.0.0
                </Typography>
              </Box>
            )}
          </Box>
        </DrawerView>
        <Box
          component="main"
          sx={{
            backgroundColor: 'background.default',
            flexGrow: 1,
            minWidth: 0,
            height: '100vh',
            overflow: 'auto',
          }}
        >
          <Toolbar sx={{ height: 70 }} />
          <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            <Box
              sx={{
                bgcolor: 'background.paper',
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider',
                p: { xs: 2, md: 3 }
              }}
            >
              <Outlet context={{ handleSetDashboardTitle }} />
            </Box>
            <Copyright sx={{ pt: 4 }} />
          </Container>
        </Box>
      </Box>
    </ThemeProvider>
  );
}
