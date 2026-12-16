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
  FormControlLabel,
  Switch,
  Box,
} from '@mui/material';
import adminApi from '../../../services/adminApi';
import { toast } from 'react-toastify';

export default function UpdateProduct({
  open,
  product,
  categories = [],
  onClose,
  onUpdated,
}) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    price: 0,
    image: '',
    categoryId: '',
    status: 'available',
    isAuction: true,
    inventoryQuantity: 0,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (product) {
      setForm({
        title: product.title || '',
        description: product.description || '',
        price: product.price ?? 0,
        image: product.image || '',
        categoryId: product.categoryId?._id || product.categoryId || '',
        status: product.status || 'available',
        isAuction: Boolean(product.isAuction),
        inventoryQuantity: product.inventoryQuantity ?? 0,
      });
    }
  }, [product]);

  const handleInventoryChange = (rawValue) => {
    setForm((prev) => {
      const next = { ...prev, inventoryQuantity: rawValue };
      if (rawValue !== '') {
        const qty = Math.max(0, parseInt(rawValue, 10) || 0);
        if (qty === 0 && prev.status === 'available') {
          next.status = 'out_of_stock';
        } else if (qty > 0 && prev.status === 'out_of_stock') {
          next.status = 'available';
        }
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!product?._id) return;
    if (!form.title.trim()) {
      toast.warning('Tên sản phẩm không được để trống');
      return;
    }

    try {
      setSaving(true);
      const res = await adminApi.updateProduct(product._id, {
        ...form,
        price: Number(form.price) || 0,
        inventoryQuantity: Math.max(0, parseInt(form.inventoryQuantity, 10) || 0),
      });
      if (res.data?.success) {
        toast.success('Đã cập nhật sản phẩm thành công');
        if (onUpdated) onUpdated(res.data.data);
        if (onClose) onClose();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi cập nhật sản phẩm');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={Boolean(open && product)}
      onClose={saving ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 800, pb: 1 }}>
          Chỉnh sửa Sản phẩm
          <Typography variant="body2" color="#64748b">
            Người bán: @{product?.sellerId?.username || 'N/A'} • Cửa hàng:{' '}
            {product?.storeName || 'Chưa cập nhật'}
          </Typography>
        </DialogTitle>

        <DialogContent dividers sx={{ py: 2.5 }}>
          <Stack spacing={2.25}>
            <TextField
              label="Tên sản phẩm"
              required
              fullWidth
              size="small"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Giá bán (USD)"
                type="number"
                inputProps={{ min: 0, step: '0.01' }}
                required
                fullWidth
                size="small"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
              <TextField
                label="Số lượng tồn kho"
                type="number"
                inputProps={{ min: 0, step: 1 }}
                fullWidth
                size="small"
                value={form.inventoryQuantity}
                onChange={(e) => handleInventoryChange(e.target.value)}
              />
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              {categories.length > 0 && (
                <TextField
                  select
                  label="Danh mục"
                  fullWidth
                  size="small"
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                >
                  {categories.map((cat) => (
                    <MenuItem key={cat._id} value={cat._id}>
                      {cat.name}
                    </MenuItem>
                  ))}
                </TextField>
              )}

              <TextField
                select
                label="Trạng thái kiểm duyệt"
                fullWidth
                size="small"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <MenuItem value="available">Đang bán (Available)</MenuItem>
                <MenuItem value="pending">Chờ duyệt (Pending)</MenuItem>
                <MenuItem value="out_of_stock">Hết hàng (Out of Stock)</MenuItem>
                <MenuItem value="hidden">Tạm ẩn khỏi sàn (Hidden)</MenuItem>
              </TextField>
            </Stack>

            <TextField
              label="Mô tả chi tiết"
              multiline
              rows={3}
              fullWidth
              size="small"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />

            <TextField
              label="URL Hình ảnh"
              fullWidth
              size="small"
              value={form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })}
            />

            {form.image && (
              <Box
                component="img"
                src={form.image}
                alt={form.title}
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
                sx={{
                  width: 110,
                  height: 110,
                  objectFit: 'contain',
                  borderRadius: 2,
                  border: '1px solid #e2e8f0',
                  p: 0.5,
                }}
              />
            )}

            <FormControlLabel
              control={
                <Switch
                  checked={form.isAuction}
                  onChange={(e) => setForm({ ...form, isAuction: e.target.checked })}
                />
              }
              label={
                <Box>
                  <Typography variant="body2" color="#334155">
                    Hiển thị trên trang chủ sàn giao dịch (Active Listing)
                  </Typography>
                  <Typography variant="caption" color="#64748b">
                    Nếu tắt, sản phẩm sẽ không hiện ở trang chủ công khai dù đang ở trạng thái Đang bán
                  </Typography>
                </Box>
              }
            />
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
            {saving ? 'Đang lưu...' : 'Lưu sản phẩm'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
