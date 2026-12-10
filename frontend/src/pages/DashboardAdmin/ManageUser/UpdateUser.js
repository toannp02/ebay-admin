import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import adminApi from '../../../services/adminApi';
import { toast } from 'react-toastify';

const ROLE_OPTIONS = [
  { value: 'buyer', label: 'Người mua (Buyer)' },
  { value: 'seller', label: 'Người bán (Seller)' },
  { value: 'support', label: 'Chăm sóc khách hàng (Support)' },
  { value: 'finance', label: 'Tài chính (Finance)' },
  { value: 'monitor', label: 'Giám sát chỉ xem (Monitor)' },
  { value: 'admin', label: 'Quản trị viên (Admin)' },
];

export default function UpdateUser({ open, user, onClose, onUpdated, canAssignStaffRoles = false }) {
  const [form, setForm] = useState({
    username: '',
    fullname: '',
    email: '',
    role: 'buyer',
    action: 'unlock',
    accountStatus: 'approved',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        username: user.username || '',
        fullname: user.fullname || '',
        email: user.email || '',
        role: user.role || 'buyer',
        action: user.action || 'unlock',
        accountStatus: user.accountStatus || 'approved',
      });
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user?._id) return;
    if (!form.username.trim() || !form.email.trim()) {
      toast.warning('Username và Email không được để trống');
      return;
    }

    try {
      setSaving(true);
      const res = await adminApi.updateUser(user._id, form);
      if (res.data?.success) {
        toast.success('Đã cập nhật thông tin người dùng');
        if (onUpdated) onUpdated(res.data.data);
        if (onClose) onClose();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi cập nhật người dùng');
    } finally {
      setSaving(false);
    }
  };

  const availableRoles = canAssignStaffRoles
    ? ROLE_OPTIONS
    : ROLE_OPTIONS.filter((r) => ['buyer', 'seller'].includes(r.value) || r.value === form.role);

  return (
    <Dialog
      open={Boolean(open && user)}
      onClose={saving ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 800, pb: 1 }}>
          Chỉnh sửa tài khoản người dùng
          <Typography variant="body2" color="#64748b">
            Cập nhật hồ sơ, vai trò và trạng thái truy cập cho @{user?.username}
          </Typography>
        </DialogTitle>

        <DialogContent dividers sx={{ py: 2.5 }}>
          <Stack spacing={2.25}>
            <TextField
              label="Tên đăng nhập (Username)"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              required
              fullWidth
              size="small"
            />
            <TextField
              label="Họ và tên"
              value={form.fullname}
              onChange={(e) => setForm({ ...form, fullname: e.target.value })}
              fullWidth
              size="small"
            />
            <TextField
              label="Địa chỉ Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
              fullWidth
              size="small"
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                select
                label="Vai trò hệ thống"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                fullWidth
                size="small"
              >
                {availableRoles.map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                label="Trạng thái khóa"
                value={form.action}
                onChange={(e) => setForm({ ...form, action: e.target.value })}
                fullWidth
                size="small"
              >
                <MenuItem value="unlock">Hoạt động (Mở khóa)</MenuItem>
                <MenuItem value="lock">Tạm khóa tài khoản</MenuItem>
              </TextField>
            </Stack>

            <TextField
              select
              label="Trạng thái xét duyệt"
              value={form.accountStatus}
              onChange={(e) => setForm({ ...form, accountStatus: e.target.value })}
              fullWidth
              size="small"
            >
              <MenuItem value="approved">Đã duyệt (Approved)</MenuItem>
              <MenuItem value="pending">Chờ duyệt (Pending)</MenuItem>
              <MenuItem value="rejected">Từ chối (Rejected)</MenuItem>
            </TextField>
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
            disabled={saving}
            variant="contained"
            sx={{ borderRadius: 2, px: 3 }}
          >
            {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
