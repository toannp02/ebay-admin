import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Grid,
  Stack,
  Divider,
  Avatar,
  CircularProgress,
  Paper,
} from '@mui/material';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import PaymentRoundedIcon from '@mui/icons-material/PaymentRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import adminApi from '../../../services/adminApi';
import {
  StatusBadge,
  TABULAR_NUMS_SX,
  formatCurrencyUSD,
  formatDateVN,
} from '../shared/AdminComponents';

export default function OrderDetailDialog({ open, orderId, initialOrder, onClose }) {
  const [order, setOrder] = useState(initialOrder || null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !orderId) return;
    let mounted = true;
    const loadDetail = async () => {
      try {
        setLoading(true);
        const res = await adminApi.getOrderDetails(orderId);
        if (mounted && res.data?.success) {
          setOrder(res.data.data);
        }
      } catch (err) {
        console.error('Lỗi tải chi tiết đơn hàng:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadDetail();
    return () => {
      mounted = false;
    };
  }, [open, orderId]);

  const addr = order?.addressId;
  const buyer = order?.buyerId;
  const payment = order?.payment;
  const items = order?.items || [];

  return (
    <Dialog
      open={Boolean(open && orderId)}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <DialogTitle sx={{ pb: 1.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography variant="h6" fontWeight={800}>
              Chi tiết Đơn hàng #{String(orderId || '').slice(-8).toUpperCase()}
            </Typography>
            <Typography variant="caption" color="#64748b">
              Mã đầy đủ: {orderId} • Ngày đặt: {formatDateVN(order?.orderDate, true)}
            </Typography>
          </Box>
          {order?.status && <StatusBadge status={order.status} />}
        </Stack>
      </DialogTitle>

      <DialogContent dividers sx={{ bgcolor: '#f8fafc', py: 2.5 }}>
        {loading && !order ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <CircularProgress size={34} />
          </Box>
        ) : !order ? (
          <Typography align="center" color="#64748b" sx={{ py: 4 }}>
            Không tìm thấy thông tin đơn hàng.
          </Typography>
        ) : (
          <Stack spacing={2.5}>
            {/* Buyer, Shipping Address & Payment Info */}
            <Grid container spacing={2}>
              <Grid item xs={12} md={4}>
                <Paper
                  elevation={0}
                  sx={{ p: 2, borderRadius: 2.5, border: '1px solid #e2e8f0', height: '100%' }}
                >
                  <Stack direction="row" spacing={1} alignItems="center" mb={1.25}>
                    <PersonRoundedIcon fontSize="small" sx={{ color: '#2563eb' }} />
                    <Typography variant="subtitle2" fontWeight={700}>
                      Thông tin Người mua
                    </Typography>
                  </Stack>
                  <Typography variant="body2" fontWeight={700} color="#0f172a">
                    {buyer?.fullname || buyer?.username || 'Khách hàng'}
                  </Typography>
                  <Typography variant="caption" color="#64748b" display="block">
                    Username: @{buyer?.username || '—'}
                  </Typography>
                  <Typography variant="caption" color="#64748b" display="block">
                    Email: {buyer?.email || '—'}
                  </Typography>
                </Paper>
              </Grid>

              <Grid item xs={12} md={4}>
                <Paper
                  elevation={0}
                  sx={{ p: 2, borderRadius: 2.5, border: '1px solid #e2e8f0', height: '100%' }}
                >
                  <Stack direction="row" spacing={1} alignItems="center" mb={1.25}>
                    <LocalShippingRoundedIcon fontSize="small" sx={{ color: '#8b5cf6' }} />
                    <Typography variant="subtitle2" fontWeight={700}>
                      Địa chỉ Giao hàng
                    </Typography>
                  </Stack>
                  {addr ? (
                    <>
                      <Typography variant="body2" fontWeight={700} color="#0f172a">
                        {addr.fullName || buyer?.fullname || '—'} • {addr.phone || '—'}
                      </Typography>
                      <Typography variant="caption" color="#475569" display="block" mt={0.5}>
                        {[addr.street, addr.city, addr.state, addr.country]
                          .filter(Boolean)
                          .join(', ')}
                      </Typography>
                    </>
                  ) : (
                    <Typography variant="caption" color="#64748b">
                      Không có thông tin địa chỉ giao nhận
                    </Typography>
                  )}
                </Paper>
              </Grid>

              <Grid item xs={12} md={4}>
                <Paper
                  elevation={0}
                  sx={{ p: 2, borderRadius: 2.5, border: '1px solid #e2e8f0', height: '100%' }}
                >
                  <Stack direction="row" spacing={1} alignItems="center" mb={1.25}>
                    <PaymentRoundedIcon fontSize="small" sx={{ color: '#059669' }} />
                    <Typography variant="subtitle2" fontWeight={700}>
                      Thanh toán
                    </Typography>
                  </Stack>
                  {payment ? (
                    <Stack spacing={0.5}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="caption" color="#64748b">
                          Phương thức:
                        </Typography>
                        <Typography variant="body2" fontWeight={700}>
                          {payment.method}
                        </Typography>
                      </Stack>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="caption" color="#64748b">
                          Trạng thái:
                        </Typography>
                        <StatusBadge status={payment.status} />
                      </Stack>
                      {payment.transactionId && (
                        <Typography variant="caption" color="#64748b" noWrap>
                          Mã GD: {payment.transactionId}
                        </Typography>
                      )}
                    </Stack>
                  ) : (
                    <Typography variant="caption" color="#64748b">
                      Chưa ghi nhận giao dịch thanh toán
                    </Typography>
                  )}
                </Paper>
              </Grid>
            </Grid>

            {/* Order Items List */}
            <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2.5, border: '1px solid #e2e8f0' }}>
              <Typography variant="subtitle2" fontWeight={700} mb={2}>
                Danh sách Sản phẩm trong đơn ({items.length})
              </Typography>

              <Stack spacing={1.5} divider={<Divider />}>
                {items.map((item) => {
                  const prod = item.productId;
                  const ship = item.shippingInfo;
                  return (
                    <Stack
                      key={item._id}
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent="space-between"
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                      spacing={1.5}
                    >
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Avatar
                          variant="rounded"
                          src={prod?.image || ''}
                          alt={prod?.title}
                          sx={{ width: 48, height: 48, bgcolor: '#f1f5f9' }}
                        >
                          {(prod?.title || 'P')[0]}
                        </Avatar>
                        <Box>
                          <Typography variant="body2" fontWeight={700} color="#0f172a">
                            {prod?.title || 'Sản phẩm đã ngừng kinh doanh'}
                          </Typography>
                          <Typography variant="caption" color="#64748b" display="block">
                            Người bán: @{prod?.sellerId?.username || 'N/A'} • SL: {item.quantity} ×{' '}
                            {formatCurrencyUSD(item.unitPrice)}
                          </Typography>
                          {ship && (
                            <Typography variant="caption" color="#2563eb" fontWeight={600}>
                              Vận đơn: {ship.carrier || 'ĐVVC'} — {ship.trackingNumber || 'Chưa có mã'} (
                              {ship.status})
                            </Typography>
                          )}
                        </Box>
                      </Stack>

                      <Typography
                        variant="body2"
                        fontWeight={800}
                        color="#0f172a"
                        sx={TABULAR_NUMS_SX}
                      >
                        {formatCurrencyUSD((item.quantity || 0) * (item.unitPrice || 0))}
                      </Typography>
                    </Stack>
                  );
                })}
              </Stack>

              <Divider sx={{ my: 2 }} />

              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="subtitle1" fontWeight={700} color="#334155">
                  Tổng giá trị đơn hàng
                </Typography>
                <Typography
                  variant="h6"
                  fontWeight={800}
                  color="#047857"
                  sx={TABULAR_NUMS_SX}
                >
                  {formatCurrencyUSD(order.totalPrice)}
                </Typography>
              </Stack>
            </Paper>
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} variant="contained" sx={{ borderRadius: 2, px: 3 }}>
          Đóng
        </Button>
      </DialogActions>
    </Dialog>
  );
}
