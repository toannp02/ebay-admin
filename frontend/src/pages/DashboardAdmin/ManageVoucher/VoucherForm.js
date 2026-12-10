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
  InputAdornment,
} from '@mui/material';
import voucherService from './VoucherService';
import { toast } from 'react-toastify';

export default function VoucherForm({ open, voucher, onClose, onSaved }) {
  const isEditing = Boolean(voucher?._id);

  const getDefaultExpiry = () => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  };

  const [form, setForm] = useState({
    code: '',
    discountType: 'percentage',
    discount: 10,
    maxDiscount: 0,
    minOrderValue: 0,
    usageLimit: 100,
    expirationDate: getDefaultExpiry(),
    isActive: true,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (voucher) {
      const expStr = voucher.expirationDate
        ? new Date(voucher.expirationDate).toISOString().split('T')[0]
        : getDefaultExpiry();
      setForm({
        code: voucher.code || '',
        discountType: voucher.discountType || 'percentage',
        discount: voucher.discount ?? 10,
        maxDiscount: voucher.maxDiscount ?? 0,
        minOrderValue: voucher.minOrderValue ?? 0,
        usageLimit: voucher.usageLimit ?? 1,
        expirationDate: expStr,
        isActive: voucher.isActive !== undefined ? voucher.isActive : true,
      });
    } else if (open) {
      setForm({
        code: '',
        discountType: 'percentage',
        discount: 10,
        maxDiscount: 0,
        minOrderValue: 0,
        usageLimit: 100,
        expirationDate: getDefaultExpiry(),
        isActive: true,
      });
    }
  }, [voucher, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanCode = String(form.code || '').trim().toUpperCase();
    if (!cleanCode) {
      toast.warning('Vui lòng nhập mã Voucher');
      return;
    }
    const numDiscount = Number(form.discount);
    if (!Number.isFinite(numDiscount) || numDiscount <= 0) {
      toast.warning('Mức giảm giá phải lớn hơn 0');
      return;
    }
    if (form.discountType === 'percentage' && numDiscount > 100) {
      toast.warning('Mức giảm theo phần trăm không được vượt quá 100%');
      return;
    }

    const payload = {
      code: cleanCode,
      discountType: form.discountType,
      discount: numDiscount,
      maxDiscount: form.discountType === 'fixed' ? 0 : Math.max(0, Number(form.maxDiscount) || 0),
      minOrderValue: Math.max(0, Number(form.minOrderValue) || 0),
      usageLimit: Math.max(1, parseInt(form.usageLimit, 10) || 1),
      expirationDate: new Date(`${form.expirationDate}T23:59:59.999Z`).toISOString(),
      isActive: Boolean(form.isActive),
    };

    try {
      setSaving(true);
      if (isEditing) {
        await voucherService.updateVoucher(voucher._id, payload);
        toast.success(`Đã cập nhật voucher "${cleanCode}"`);
      } else {
        await voucherService.createVoucher(payload);
        toast.success(`Đã tạo mã voucher "${cleanCode}"`);
      }
      if (onSaved) onSaved();
      if (onClose) onClose();
    } catch (err) {
      toast.error(err.message || 'Lỗi khi lưu voucher');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={Boolean(open)}
      onClose={saving ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 800 }}>
          {isEditing ? `Chỉnh sửa Voucher ${voucher.code}` : 'Tạo Mã Khuyến mãi (Voucher) mới'}
          <Typography variant="body2" color="#64748b">
            Thiết lập điều kiện giảm giá theo phần trăm hoặc số tiền cố định (USD)
          </Typography>
        </DialogTitle>

        <DialogContent dividers sx={{ py: 2.5 }}>
          <Stack spacing={2.25}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Mã Voucher"
                placeholder="VD: SUMMER30"
                required
                fullWidth
                size="small"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                inputProps={{ style: { fontFamily: 'monospace', fontWeight: 700 } }}
              />
              <TextField
                select
                label="Loại giảm giá"
                fullWidth
                size="small"
                value={form.discountType}
                onChange={(e) => setForm({ ...form, discountType: e.target.value })}
              >
                <MenuItem value="percentage">Theo phần trăm (%)</MenuItem>
                <MenuItem value="fixed">Số tiền cố định ($ USD)</MenuItem>
              </TextField>
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label={
                  form.discountType === 'percentage'
                    ? 'Phần trăm giảm (%)'
                    : 'Số tiền giảm trực tiếp ($)'
                }
                type="number"
                required
                fullWidth
                size="small"
                inputProps={{
                  min: 0.01,
                  max: form.discountType === 'percentage' ? 100 : undefined,
                  step: '0.01',
                }}
                value={form.discount}
                onChange={(e) => setForm({ ...form, discount: e.target.value })}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      {form.discountType === 'percentage' ? '%' : '$'}
                    </InputAdornment>
                  ),
                }}
              />

              {form.discountType === 'percentage' && (
                <TextField
                  label="Giảm tối đa (0 = không giới hạn)"
                  type="number"
                  fullWidth
                  size="small"
                  inputProps={{ min: 0, step: '0.01' }}
                  value={form.maxDiscount}
                  onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })}
                  InputProps={{
                    startAdornment: <InputAdornment position="start">$</InputAdornment>,
                  }}
                />
              )}
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Đơn hàng tối thiểu"
                type="number"
                fullWidth
                size="small"
                inputProps={{ min: 0, step: '0.01' }}
                value={form.minOrderValue}
                onChange={(e) => setForm({ ...form, minOrderValue: e.target.value })}
                InputProps={{
                  startAdornment: <InputAdornment position="start">$</InputAdornment>,
                }}
              />
              <TextField
                label="Tổng lượt sử dụng tối đa"
                type="number"
                required
                fullWidth
                size="small"
                inputProps={{ min: 1, step: 1 }}
                value={form.usageLimit}
                onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
              />
            </Stack>

            <TextField
              label="Ngày hết hạn"
              type="date"
              required
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
              value={form.expirationDate}
              onChange={(e) => setForm({ ...form, expirationDate: e.target.value })}
            />

            <FormControlLabel
              control={
                <Switch
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
              }
              label={
                <Typography variant="body2" color="#334155">
                  Kích hoạt cho phép áp dụng ngay (Active)
                </Typography>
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
            {saving ? 'Đang lưu...' : isEditing ? 'Lưu cập nhật' : 'Tạo Voucher'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
