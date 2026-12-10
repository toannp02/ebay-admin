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
  Box,
} from '@mui/material';
import adminApi from '../../../services/adminApi';
import { toast } from 'react-toastify';

export default function UpdateStore({ open, store, onClose, onUpdated }) {
  const [form, setForm] = useState({
    storeName: '',
    description: '',
    bannerImageURL: '',
    address: '',
    contactInfo: '',
    status: 'pending',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (store) {
      setForm({
        storeName: store.storeName || '',
        description: store.description || '',
        bannerImageURL: store.bannerImageURL || '',
        address: store.address || '',
        contactInfo: store.contactInfo || '',
        status: store.status || 'pending',
      });
    }
  }, [store]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!store?._id) return;
    if (!form.storeName.trim()) {
      toast.warning('Tên cửa hàng không được để trống');
      return;
    }

    try {
      setSaving(true);
      const res = await adminApi.updateStore(store._id, form);
      if (res.data?.success) {
        toast.success('Đã cập nhật thông tin cửa hàng thành công');
        if (onUpdated) onUpdated(res.data.data);
        if (onClose) onClose();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi cập nhật cửa hàng');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={Boolean(open && store)}
      onClose={saving ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 800, pb: 1 }}>
          Chỉnh sửa thông tin Cửa hàng
          <Typography variant="body2" color="#64748b">
            Chủ sở hữu: @{store?.sellerId?.username || 'N/A'} ({store?.sellerId?.email || '—'})
          </Typography>
        </DialogTitle>

        <DialogContent dividers sx={{ py: 2.5 }}>
          <Stack spacing={2.25}>
            <TextField
              label="Tên cửa hàng"
              required
              fullWidth
              size="small"
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
            />

            <TextField
              select
              label="Trạng thái kiểm duyệt"
              fullWidth
              size="small"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <MenuItem value="approved">Đã duyệt hoạt động (Approved)</MenuItem>
              <MenuItem value="pending">Chờ duyệt (Pending)</MenuItem>
              <MenuItem value="rejected">Từ chối / Tạm ngưng (Rejected)</MenuItem>
            </TextField>

            <TextField
              label="Mô tả cửa hàng"
              multiline
              rows={3}
              fullWidth
              size="small"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />

            <TextField
              label="URL Ảnh bìa (Banner)"
              placeholder="https://example.com/banner.jpg"
              fullWidth
              size="small"
              value={form.bannerImageURL}
              onChange={(e) => setForm({ ...form, bannerImageURL: e.target.value })}
            />

            {form.bannerImageURL && (
              <Box
                component="img"
                src={form.bannerImageURL}
                alt="Banner preview"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
                sx={{
                  width: '100%',
                  height: 110,
                  objectFit: 'cover',
                  borderRadius: 2,
                  border: '1px solid #e2e8f0',
                }}
              />
            )}

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Địa chỉ kho / cửa hàng"
                fullWidth
                size="small"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
              <TextField
                label="Thông tin liên hệ"
                fullWidth
                size="small"
                value={form.contactInfo}
                onChange={(e) => setForm({ ...form, contactInfo: e.target.value })}
              />
            </Stack>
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
            {saving ? 'Đang lưu...' : 'Lưu cập nhật'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
