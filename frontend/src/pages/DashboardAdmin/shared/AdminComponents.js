import React from 'react';
import {
  Box,
  Paper,
  Typography,
  Stack,
  Skeleton,
  TableRow,
  TableCell,
  Button,
  ButtonBase,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import FilterAltOffOutlinedIcon from '@mui/icons-material/FilterAltOffOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';

export const TABULAR_NUMS_SX = {
  fontVariantNumeric: 'tabular-nums',
};

export const ADMIN_CARD_SX = {
  borderRadius: 1.5,
  border: 1,
  borderColor: 'divider',
  boxShadow: 'none',
  bgcolor: 'background.paper',
  minWidth: 0,
};

export const ADMIN_FILTER_BAR_SX = {
  p: { xs: 2, sm: 2.5 },
  borderBottom: 1,
  borderColor: 'divider',
};

export const ADMIN_FILTER_LAYOUT_PROPS = {
  direction: { xs: 'column', lg: 'row' },
  alignItems: { xs: 'stretch', lg: 'center' },
  justifyContent: 'space-between',
  spacing: 1.5,
  useFlexGap: true,
};

export const ADMIN_TABLE_HEAD_SX = {
  bgcolor: 'background.default',
  '& .MuiTableCell-head': {
    bgcolor: 'background.default',
    color: 'text.secondary',
    fontWeight: 650,
    fontSize: '0.875rem',
    borderBottom: 1,
    borderColor: 'divider',
    py: 1.25,
    px: { xs: 1.5, sm: 2 },
    whiteSpace: 'nowrap',
  },
};

export const ADMIN_TABLE_ROW_SX = {
  '&:hover': {
    bgcolor: 'background.default',
  },
  '& .MuiTableCell-body': {
    borderColor: 'divider',
    py: 1.5,
    px: { xs: 1.5, sm: 2 },
    fontSize: '0.9375rem',
  },
  '&:last-child .MuiTableCell-body': { borderBottom: 0 },
};

// --- Formatters ---
export const formatCurrencyUSD = (value) => {
  const num = Number(value || 0);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
};

export const formatNumber = (value) =>
  new Intl.NumberFormat('en-US').format(Number(value || 0));

export const formatDateVN = (dateInput, includeTime = false) => {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
};

// --- Semantic Status Palette (WCAG AA contrast >= 4.5:1) ---
const TONE_MAP = {
  success: { bg: '#e9f4ee', text: '#226148' },
  warning: { bg: '#fff2dc', text: '#805118' },
  info: { bg: '#e9f1fb', text: '#174d91' },
  danger: { bg: '#f9e9e9', text: '#992e36' },
  purple: { bg: '#edf0f7', text: '#435481' },
  neutral: { bg: '#eef0f3', text: '#48576a' },
};

export const STATUS_PRESETS = {
  // User action / status
  unlock: { label: 'Hoạt động', tone: 'success' },
  lock: { label: 'Đã khóa', tone: 'danger' },
  approved: { label: 'Đã duyệt', tone: 'success' },
  pending: { label: 'Chờ duyệt', tone: 'warning' },
  rejected: { label: 'Từ chối', tone: 'danger' },

  // Roles
  buyer: { label: 'Người mua', tone: 'info' },
  seller: { label: 'Người bán', tone: 'purple' },
  admin: { label: 'Quản trị viên', tone: 'danger' },
  monitor: { label: 'Giám sát', tone: 'neutral' },
  support: { label: 'CSKH', tone: 'success' },
  finance: { label: 'Tài chính', tone: 'warning' },

  // Product status
  available: { label: 'Đang bán', tone: 'success' },
  out_of_stock: { label: 'Hết hàng', tone: 'warning' },
  hidden: { label: 'Đã ẩn', tone: 'danger' },

  // Order status
  processing: { label: 'Đang xử lý', tone: 'info' },
  shipping: { label: 'Đang giao', tone: 'purple' },
  shipped: { label: 'Đã giao', tone: 'success' },
  'failed to ship': { label: 'Giao thất bại', tone: 'danger' },
  failedToShip: { label: 'Giao thất bại', tone: 'danger' },

  // Dispute status
  open: { label: 'Mới mở', tone: 'danger' },
  under_review: { label: 'Đang xem xét', tone: 'warning' },
  resolved: { label: 'Đã giải quyết', tone: 'success' },
  closed: { label: 'Đã đóng', tone: 'neutral' },

  // Return Request & Payment status
  completed: { label: 'Hoàn tất', tone: 'success' },
  paid: { label: 'Đã thanh toán', tone: 'success' },
  failed: { label: 'Thất bại', tone: 'danger' },
};

export const StatusBadge = ({ status, customLabel, customTone, showDot = true, wrap = false }) => {
  const preset = STATUS_PRESETS[status] || {
    label: customLabel || String(status || 'Không rõ'),
    tone: customTone || 'neutral',
  };
  const label = customLabel || preset.label;
  const palette = TONE_MAP[customTone || preset.tone] || TONE_MAP.neutral;

  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        px: 1,
        py: 0.375,
        borderRadius: 0.75,
        bgcolor: palette.bg,
        color: palette.text,
        fontSize: '0.8125rem',
        fontWeight: 600,
        lineHeight: 1.4,
        maxWidth: '100%',
        whiteSpace: wrap ? 'normal' : 'nowrap',
        overflowWrap: wrap ? 'anywhere' : 'normal',
      }}
    >
      {showDot && (
        <Box
          component="span"
          sx={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            bgcolor: 'currentColor',
            flexShrink: 0,
          }}
        />
      )}
      {label}
    </Box>
  );
};

export const StatCard = ({
  title,
  value,
  subtitle,
  icon,
  tone = 'info',
  onClick,
  active,
  grouped = false,
}) => {
  const palette = TONE_MAP[tone] || TONE_MAP.neutral;

  return (
    <Paper
      component={onClick ? ButtonBase : 'div'}
      {...(onClick && { onClick, 'aria-pressed': active })}
      elevation={0}
      sx={{
        ...ADMIN_CARD_SX,
        ...(grouped && { border: 0, borderRadius: 0 }),
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        justifyContent: 'flex-start',
        textAlign: 'left',
        width: '100%',
        p: { xs: 1.75, sm: 2.25 },
        height: '100%',
        ...(active && { bgcolor: 'primary.light', borderColor: 'primary.main' }),
        ...(onClick && {
          '&:hover': { bgcolor: active ? 'primary.light' : '#f6f8fb', borderColor: 'primary.main' },
          '&.Mui-focusVisible': { outlineOffset: -3 },
        }),
      }}
    >
      <Stack component="span" direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.5}>
        <Box component="span" sx={{ minWidth: 0 }}>
          <Typography
            component="span"
            variant="body2"
            sx={{
              color: 'text.secondary',
              fontWeight: 600,
              display: 'block',
              mb: 0.5,
            }}
          >
            {title}
          </Typography>
          <Typography
            component="span"
            sx={{
              display: 'block',
              fontSize: { xs: '1.375rem', sm: '1.625rem', lg: '1.875rem' },
              fontWeight: 650,
              color: 'text.primary',
              lineHeight: 1.15,
              overflowWrap: 'anywhere',
              ...TABULAR_NUMS_SX,
            }}
          >
            {value}
          </Typography>
          {subtitle && (
            <Typography
              variant="caption"
              sx={{ color: 'text.secondary', display: 'block', mt: 0.75 }}
            >
              {subtitle}
            </Typography>
          )}
        </Box>
        {icon && (
          <Box
            component="span"
            aria-hidden="true"
            sx={{
              color: palette.text,
              display: { xs: 'none', sm: 'flex' },
              flexShrink: 0,
              '& .MuiSvgIcon-root': { fontSize: 19 },
            }}
          >
            {icon}
          </Box>
        )}
      </Stack>
    </Paper>
  );
};

// --- Page Section Header ---
export const PageHeader = ({ title, subtitle, actions }) => (
  <Stack
    component="header"
    direction={{ xs: 'column', lg: 'row' }}
    justifyContent="space-between"
    alignItems={{ xs: 'flex-start', lg: 'center' }}
    spacing={2}
    useFlexGap
    sx={{ mb: { xs: 2.5, sm: 3 } }}
  >
    <Box>
      <Typography component="h1" variant="h5" sx={{ fontSize: { xs: '1.625rem', sm: '2rem' } }}>
        {title}
      </Typography>
      {subtitle && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
          {subtitle}
        </Typography>
      )}
    </Box>
    {actions && (
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ minWidth: 0, maxWidth: '100%' }}>
        {actions}
      </Stack>
    )}
  </Stack>
);

// --- Skeleton Table Rows (eliminates layout shift during fetch) ---
export const TableSkeletonRows = ({ rows = 5, columns = 6 }) => (
  <>
    {Array.from({ length: rows }).map((_, rowIdx) => (
      <TableRow key={rowIdx}>
        {Array.from({ length: columns }).map((__, colIdx) => (
          <TableCell key={colIdx} sx={{ py: 2 }}>
            <Skeleton
              variant="rounded"
              height={20}
              width={colIdx === 0 ? '70%' : colIdx === columns - 1 ? 60 : '85%'}
            />
          </TableCell>
        ))}
      </TableRow>
    ))}
  </>
);

// --- Empty State Table Row ---
export const EmptyStateRow = ({
  colSpan = 6,
  title = 'Không tìm thấy dữ liệu phù hợp',
  description = 'Thử thay đổi từ khóa tìm kiếm hoặc điều chỉnh bộ lọc để xem thêm kết quả.',
  onReset,
}) => (
  <TableRow>
    <TableCell colSpan={colSpan} align="center" sx={{ py: 7 }}>
      <Stack alignItems="center" spacing={1.25} sx={{ maxWidth: 380, mx: 'auto' }}>
        <Box
          sx={{
            width: 52,
            height: 52,
            borderRadius: '50%',
            bgcolor: '#f1f5f9',
            color: '#64748b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 0.5,
          }}
        >
          <InboxOutlinedIcon fontSize="medium" />
        </Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1e293b' }}>
          {title}
        </Typography>
        <Typography variant="body2" sx={{ color: '#64748b', textAlign: 'center' }}>
          {description}
        </Typography>
        {onReset && (
          <Button
            size="small"
            variant="outlined"
            startIcon={<FilterAltOffOutlinedIcon />}
            onClick={onReset}
            sx={{ mt: 1, textTransform: 'none', borderRadius: 2, fontWeight: 600 }}
          >
            Xóa bộ lọc
          </Button>
        )}
      </Stack>
    </TableCell>
  </TableRow>
);

// --- Confirmation Dialog (replaces blocking window.confirm) ---
export const ConfirmDialog = ({
  open,
  title = 'Xác nhận thao tác',
  description,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy bỏ',
  confirmColor = 'error',
  loading = false,
  onConfirm,
  onClose,
}) => (
  <Dialog
    open={Boolean(open)}
    onClose={loading ? undefined : onClose}
    maxWidth="xs"
    fullWidth
    PaperProps={{ sx: { borderRadius: 3, p: 0.5 } }}
  >
    <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.25, fontWeight: 700 }}>
      <WarningAmberRoundedIcon color={confirmColor === 'error' ? 'error' : 'warning'} />
      {title}
    </DialogTitle>
    <DialogContent>
      <Typography variant="body2" sx={{ color: '#475569', lineHeight: 1.6 }}>
        {description}
      </Typography>
    </DialogContent>
    <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
      <Button
        onClick={onClose}
        disabled={loading}
        variant="outlined"
        color="inherit"
        sx={{ textTransform: 'none', borderRadius: 2, fontWeight: 600 }}
      >
        {cancelLabel}
      </Button>
      <Button
        onClick={onConfirm}
        disabled={loading}
        variant="contained"
        color={confirmColor}
        sx={{ textTransform: 'none', borderRadius: 2, fontWeight: 600 }}
      >
        {loading ? 'Đang xử lý...' : confirmLabel}
      </Button>
    </DialogActions>
  </Dialog>
);
