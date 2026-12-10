import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  Button,
  TextField,
  Checkbox,
  FormControlLabel,
  Chip,
  Alert,
  CircularProgress,
  Stack,
  Divider,
} from '@mui/material';
import SecurityIcon from '@mui/icons-material/Security';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import RefreshIcon from '@mui/icons-material/Refresh';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { setupAdmin2FA, verifyAdmin2FA } from '../services/authService';
import { setCredentials } from '../features/auth/authSlice';
import { toast } from 'react-toastify';

const AdminSetup2FA = () => {
  const outletCtx = useOutletContext();
  const handleSetDashboardTitle = outletCtx?.handleSetDashboardTitle;
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const storeToken = useSelector((s) => s.auth?.token);
  const tempToken =
    typeof window !== 'undefined' ? sessionStorage.getItem('temp2fa') : null;
  const activeToken =
    tempToken ||
    storeToken ||
    localStorage.getItem('accessToken') ||
    localStorage.getItem('token');

  const [qr, setQr] = useState('');
  const [secret, setSecret] = useState('');
  const [twoFAEnabled, setTwoFAEnabled] = useState(false);
  const [code, setCode] = useState('');
  const [trustDevice, setTrustDevice] = useState(true);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const fetchedRef = useRef(false);

  useEffect(() => {
    if (handleSetDashboardTitle) {
      handleSetDashboardTitle('Bảo mật & Xác thực 2 lớp (2FA)');
    }
  }, [handleSetDashboardTitle]);

  const loadSetup = async (regenerate = false) => {
    if (!activeToken) {
      toast.error('Phiên xác thực đã hết hạn. Vui lòng đăng nhập lại.');
      navigate('/signin');
      return;
    }
    try {
      setLoading(true);
      const res = await setupAdmin2FA(activeToken, regenerate);
      setQr(res.qr || '');
      setSecret(res.secret || '');
      setTwoFAEnabled(Boolean(res.twoFAEnabled));
      if (regenerate) {
        toast.info('Đã tạo mã khóa 2FA mới. Vui lòng quét lại mã QR.');
      }
    } catch (e) {
      toast.error(e.response?.data?.message || e.message || 'Không thể khởi tạo 2FA');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    loadSetup(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;
    try {
      setVerifying(true);
      const res = await verifyAdmin2FA(activeToken, code.trim(), trustDevice);
      sessionStorage.removeItem('temp2fa');
      dispatch(
        setCredentials({
          user: res.user || { role: 'admin' },
          token: res.accessToken || res.token,
        })
      );
      setTwoFAEnabled(true);
      setCode('');
      toast.success('Đã kích hoạt và xác thực 2FA thành công!');
      if (tempToken) {
        navigate('/admin');
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || 'Mã xác thực 6 chữ số không đúng'
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleCopySecret = () => {
    if (!secret) return;
    navigator.clipboard.writeText(secret);
    toast.success('Đã sao chép khóa bí mật 2FA');
  };

  const isStandalone = !handleSetDashboardTitle;

  return (
    <Box
      sx={{
        minHeight: isStandalone ? '100vh' : 'auto',
        bgcolor: isStandalone ? '#f8fafc' : 'transparent',
        py: isStandalone ? 6 : 1,
        px: isStandalone ? 2 : 0,
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      <Paper
        elevation={0}
        sx={{
          maxWidth: 640,
          width: '100%',
          p: { xs: 3, sm: 4 },
          borderRadius: 3,
          border: '1px solid #e2e8f0',
          bgcolor: '#ffffff',
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: 2.5,
                bgcolor: '#eff6ff',
                color: '#2563eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <SecurityIcon />
            </Box>
            <Box>
              <Typography variant="h6" fontWeight={700} color="#0f172a">
                Xác thực 2 lớp (TOTP 2FA)
              </Typography>
              <Typography variant="body2" color="#64748b">
                Bảo vệ tài khoản quản trị khi truy cập từ bên ngoài mạng nội bộ
              </Typography>
            </Box>
          </Stack>
          <Chip
            icon={twoFAEnabled ? <VerifiedUserIcon /> : undefined}
            label={twoFAEnabled ? 'Đã kích hoạt' : 'Chưa xác nhận'}
            size="small"
            sx={{
              fontWeight: 600,
              bgcolor: twoFAEnabled ? '#ecfdf5' : '#fffbeb',
              color: twoFAEnabled ? '#047857' : '#b45309',
              '& .MuiChip-icon': { color: '#047857' },
            }}
          />
        </Stack>

        <Divider sx={{ my: 2.5 }} />

        {loading ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <CircularProgress size={36} />
            <Typography variant="body2" color="#64748b" mt={1.5}>
              Đang tạo mã bảo mật QR...
            </Typography>
          </Box>
        ) : (
          <Stack spacing={3}>
            <Alert severity="info" sx={{ borderRadius: 2 }}>
              Mở ứng dụng <strong>Google Authenticator</strong> hoặc <strong>Authy</strong> trên điện thoại, quét mã QR bên dưới rồi nhập 6 chữ số để xác nhận.
            </Alert>

            {qr && (
              <Stack alignItems="center" spacing={2}>
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 3,
                    border: '1px solid #e2e8f0',
                    bgcolor: '#ffffff',
                    boxShadow: '0 1px 3px rgba(15,23,42,0.05)',
                  }}
                >
                  <img
                    src={qr}
                    alt="Mã QR 2FA"
                    style={{ width: 210, height: 210, display: 'block' }}
                  />
                </Box>

                {secret && (
                  <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    sx={{
                      bgcolor: '#f8fafc',
                      px: 2,
                      py: 1,
                      borderRadius: 2,
                      border: '1px dashed #cbd5e1',
                    }}
                  >
                    <Typography
                      variant="caption"
                      sx={{
                        fontFamily: 'monospace',
                        fontSize: '0.82rem',
                        color: '#334155',
                        letterSpacing: 0.8,
                      }}
                    >
                      {secret}
                    </Typography>
                    <Button
                      size="small"
                      startIcon={<ContentCopyIcon fontSize="small" />}
                      onClick={handleCopySecret}
                      sx={{ textTransform: 'none', minWidth: 'auto' }}
                    >
                      Sao chép
                    </Button>
                  </Stack>
                )}

                <Button
                  size="small"
                  variant="text"
                  color="inherit"
                  startIcon={<RefreshIcon />}
                  onClick={() => loadSetup(true)}
                  sx={{ textTransform: 'none', color: '#64748b' }}
                >
                  Tạo lại khóa QR mới
                </Button>
              </Stack>
            )}

            <Box component="form" onSubmit={handleVerify}>
              <Stack spacing={2}>
                <TextField
                  label="Mã xác thực 6 chữ số từ Authenticator"
                  placeholder="Ví dụ: 123456"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  fullWidth
                  size="small"
                  inputProps={{
                    inputMode: 'numeric',
                    maxLength: 6,
                    style: { letterSpacing: '0.25em', fontWeight: 700, fontSize: '1.05rem' },
                  }}
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={trustDevice}
                      onChange={(e) => setTrustDevice(e.target.checked)}
                      size="small"
                    />
                  }
                  label={
                    <Typography variant="body2" color="#475569">
                      Tin cậy thiết bị này trong 30 ngày
                    </Typography>
                  }
                />
                <Stack direction="row" spacing={1.5} justifyContent="flex-end">
                  {isStandalone && (
                    <Button
                      variant="outlined"
                      startIcon={<ArrowBackIcon />}
                      onClick={() => navigate('/signin')}
                      sx={{ textTransform: 'none', borderRadius: 2 }}
                    >
                      Quay lại đăng nhập
                    </Button>
                  )}
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={verifying || code.length < 6}
                    sx={{
                      textTransform: 'none',
                      borderRadius: 2,
                      px: 3,
                      fontWeight: 600,
                      bgcolor: '#2563eb',
                      '&:hover': { bgcolor: '#1d4ed8' },
                    }}
                  >
                    {verifying ? 'Đang xác thực...' : 'Xác nhận & Kích hoạt 2FA'}
                  </Button>
                </Stack>
              </Stack>
            </Box>
          </Stack>
        )}
      </Paper>
    </Box>
  );
};

export default AdminSetup2FA;
