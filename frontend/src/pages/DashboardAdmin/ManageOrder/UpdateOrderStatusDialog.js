import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  MenuItem,
  Typography,
  Stack,
  Alert,
} from '@mui/material';
import adminApi from '../../../services/adminApi';
import { StatusBadge } from '../shared/AdminComponents';
import { toast } from 'react-toastify';

const ORDER_STATUS_OPTIONS = [
  { value: 'pending', label: 'Chờ xử lý (Pending)' },
  { value: 'processing', label: 'Đang xử lý / Đóng gói (Processing)' },
  { value: 'shipping', label: 'Đang vận chuyển (Shipping)' },
  { value: 'shipped', label: 'Đã giao thành công (Shipped)' },
  { value: 'failed to ship', label: 'Giao hàng thất bại (Failed to Ship)' },
  { value: 'rejected', label: 'Từ chối / Hủy đơn (Rejected)' },
];

export default function UpdateOrderStatusDialog({
  open,
  order,
  onClose,
  onStatusUpdated,
}) {
  const [status, setStatus] = useState('pending');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (order?.status) {
      setStatus(order.status);
    }
  }, [order]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!order?._id) return;

    try {
      setSaving(true);
      const res = await adminApi.updateOrderStatus(order._id, status);
      if (res.data?.success) {
        toast.success(
          `Đã cập nhật đơn #${String(order._id).slice(-8).toUpperCase()} sang "${status}"`
        );
        if (onStatusUpdated) onStatusUpdated(res.data.data);
        if (onClose) onClose();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi cập nhật trạng thái đơn hàng');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={Boolean(open && order)}
      onClose={saving ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 800 }}>
          Cập nhật trạng thái Đơn hàng
          <Typography variant="body2" color="#64748b">
            Mã đơn: #{String(order?._id || '').slice(-8).toUpperCase()}
          </Typography>
        </DialogTitle>

        <DialogContent dividers sx={{ py: 2.5 }}>
          <Stack spacing={2.25}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" color="#475569">
                Trạng thái hiện tại:
              </Typography>
              {order?.status && <StatusBadge status={order.status} />}
            </Stack>

            <TextField
              select
              label="Chọn trạng thái mới"
              fullWidth
              size="small"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {ORDER_STATUS_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                </MenuItem>
              ))}
            </TextField>

            <Alert severity="info" sx={{ borderRadius: 2, fontSize: '0.8rem' }}>
              Hệ thống sẽ tự động gửi thông báo cập nhật trạng thái tới email của người mua (nếu đã cấu hình SMTP).
            </Alert>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            onClick={onClose}
            disabled={saving}
            variant="outlined"
            color="inherit"
            sx={{ borderRadius: 2 }}
          >
            Hủy
          </Button>
          <Button
            type="submit"
            disabled={saving || status === order?.status}
            variant="contained"
            sx={{ borderRadius: 2, px: 2.5 }}
          >
            {saving ? 'Đang cập nhật...' : 'Xác nhận cập nhật'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
