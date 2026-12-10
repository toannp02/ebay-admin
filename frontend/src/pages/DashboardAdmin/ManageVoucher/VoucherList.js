import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Box,
  Grid,
  Paper,
  Stack,
  Typography,
  Button,
  TextField,
  MenuItem,
  InputAdornment,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  IconButton,
  Tooltip,
  Switch,
  LinearProgress,
  Pagination,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import LocalOfferRoundedIcon from '@mui/icons-material/LocalOfferRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import EventBusyRoundedIcon from '@mui/icons-material/EventBusyRounded';
import ConfirmationNumberRoundedIcon from '@mui/icons-material/ConfirmationNumberRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import FilterAltOffOutlinedIcon from '@mui/icons-material/FilterAltOffOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import voucherService from './VoucherService';
import VoucherForm from './VoucherForm';
import {
  ADMIN_CARD_SX,
  ADMIN_FILTER_BAR_SX,
  ADMIN_FILTER_LAYOUT_PROPS,
  ADMIN_TABLE_HEAD_SX,
  ADMIN_TABLE_ROW_SX,
  TABULAR_NUMS_SX,
  PageHeader,
  StatCard,
  StatusBadge,
  TableSkeletonRows,
  EmptyStateRow,
  ConfirmDialog,
  formatCurrencyUSD,
  formatDateVN,
  formatNumber,
} from '../shared/AdminComponents';
import { toast } from 'react-toastify';

const PAGE_SIZE = 10;

export default function VoucherList() {
  const { handleSetDashboardTitle, isReadOnlyRole } = useOutletContext() || {};

  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (handleSetDashboardTitle) {
      handleSetDashboardTitle('Quản lý Khuyến mãi (Vouchers)');
    }
  }, [handleSetDashboardTitle]);

  const fetchVouchers = useCallback(async () => {
    try {
      setLoading(true);
      const data = await voucherService.getVouchers();
      setVouchers(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(err.message || 'Không thể tải danh sách voucher');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVouchers();
  }, [fetchVouchers]);

  const getEffectiveStatus = (v) => {
    const now = new Date();
    const expired = v.expirationDate && new Date(v.expirationDate) < now;
    const exhausted = (v.usedCount || 0) >= (v.usageLimit || 1);
    if (expired) return 'expired';
    if (exhausted) return 'exhausted';
    return v.isActive ? 'active' : 'paused';
  };

  const stats = useMemo(() => {
    let active = 0;
    let expiredOrPaused = 0;
    let totalRedemptions = 0;
    vouchers.forEach((v) => {
      const st = getEffectiveStatus(v);
      if (st === 'active') active += 1;
      else expiredOrPaused += 1;
      totalRedemptions += Number(v.usedCount || 0);
    });
    return {
      total: vouchers.length,
      active,
      expiredOrPaused,
      totalRedemptions,
    };
  }, [vouchers]);

  const filteredVouchers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vouchers.filter((v) => {
      const codeMatch = !q || String(v.code || '').toLowerCase().includes(q);
      const st = getEffectiveStatus(v);
      const statusMatch =
        statusFilter === 'all' ||
        (statusFilter === 'active' && st === 'active') ||
        (statusFilter === 'inactive' && st !== 'active');
      const typeMatch =
        typeFilter === 'all' || (v.discountType || 'percentage') === typeFilter;
      return codeMatch && statusMatch && typeMatch;
    });
  }, [vouchers, search, statusFilter, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredVouchers.length / PAGE_SIZE));
  const paginatedVouchers = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredVouchers.slice(start, start + PAGE_SIZE);
  }, [filteredVouchers, page]);

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setTypeFilter('all');
    setPage(1);
  };

  const handleToggleActive = async (voucher) => {
    try {
      await voucherService.toggleVoucherStatus(voucher._id);
      toast.success(`Đã cập nhật trạng thái mã "${voucher.code}"`);
      fetchVouchers();
    } catch (err) {
      toast.error(err.message || 'Không thể bật/tắt voucher này');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await voucherService.deleteVoucher(deleteTarget._id);
      toast.success(`Đã xóa mã voucher "${deleteTarget.code}"`);
      setDeleteTarget(null);
      fetchVouchers();
    } catch (err) {
      toast.error(err.message || 'Không thể xóa voucher');
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters =
    Boolean(search.trim()) || statusFilter !== 'all' || typeFilter !== 'all';

  return (
    <Box>
      <PageHeader
        title="Quản lý Mã Khuyến mãi (Vouchers)"
        subtitle="Thiết lập chiến dịch giảm giá theo phần trăm hoặc mệnh giá cố định, kiểm soát hạn dùng và lượt sử dụng"
        actions={
          <>
            <Button
              variant="outlined"
              size="small"
              startIcon={<RefreshRoundedIcon />}
              onClick={fetchVouchers}
              disabled={loading}
              sx={{ bgcolor: '#fff', borderColor: '#e2e8f0', color: '#334155', borderRadius: 2 }}
            >
              Làm mới
            </Button>
            {!isReadOnlyRole && (
              <Button
                variant="contained"
                size="small"
                startIcon={<AddRoundedIcon />}
                onClick={() => {
                  setEditingVoucher(null);
                  setFormOpen(true);
                }}
                sx={{ borderRadius: 2, px: 2 }}
              >
                Tạo Voucher mới
              </Button>
            )}
          </>
        }
      />

      <Grid container spacing={{ xs: 1.5, sm: 2 }} sx={{ mb: 3 }}>
        <Grid item xs={6} lg={3}>
          <StatCard
            title="Tổng mã khuyến mãi"
            value={formatNumber(stats.total)}
            subtitle="Tất cả chiến dịch trên hệ thống"
            icon={<LocalOfferRoundedIcon />}
            tone="info"
            active={statusFilter === 'all'}
            onClick={() => {
              setStatusFilter('all');
              setPage(1);
            }}
          />
        </Grid>
        <Grid item xs={6} lg={3}>
          <StatCard
            title="Đang hiệu lực"
            value={formatNumber(stats.active)}
            subtitle="Khách hàng có thể áp dụng ngay"
            icon={<CheckCircleRoundedIcon />}
            tone="success"
            active={statusFilter === 'active'}
            onClick={() => {
              setStatusFilter(statusFilter === 'active' ? 'all' : 'active');
              setPage(1);
            }}
          />
        </Grid>
        <Grid item xs={6} lg={3}>
          <StatCard
            title="Hết hạn / Tạm ngưng"
            value={formatNumber(stats.expiredOrPaused)}
            subtitle="Đã quá hạn, hết lượt hoặc tắt"
            icon={<EventBusyRoundedIcon />}
            tone="warning"
            active={statusFilter === 'inactive'}
            onClick={() => {
              setStatusFilter(statusFilter === 'inactive' ? 'all' : 'inactive');
              setPage(1);
            }}
          />
        </Grid>
        <Grid item xs={6} lg={3}>
          <StatCard
            title="Tổng lượt đã áp dụng"
            value={formatNumber(stats.totalRedemptions)}
            subtitle="Số đơn hàng đã dùng mã"
            icon={<ConfirmationNumberRoundedIcon />}
            tone="purple"
          />
        </Grid>
      </Grid>

      <Paper elevation={0} sx={ADMIN_CARD_SX}>
        <Box sx={ADMIN_FILTER_BAR_SX}>
          <Stack {...ADMIN_FILTER_LAYOUT_PROPS}>
            <TextField
              size="small"
              label="Tìm voucher"
              placeholder="Ví dụ: WELCOME20"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              sx={{ minWidth: { lg: 248 } }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon fontSize="small" sx={{ color: '#94a3b8' }} />
                  </InputAdornment>
                ),
              }}
            />

            <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap alignItems="center">
              <TextField
                select
                size="small"
                label="Loại ưu đãi"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setPage(1);
                }}
                sx={{ minWidth: 165 }}
              >
                <MenuItem value="all">Tất cả loại giảm</MenuItem>
                <MenuItem value="percentage">Theo phần trăm (%)</MenuItem>
                <MenuItem value="fixed">Số tiền cố định ($)</MenuItem>
              </TextField>

              <TextField
                select
                size="small"
                label="Tình trạng"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                sx={{ minWidth: 165 }}
              >
                <MenuItem value="all">Mọi tình trạng</MenuItem>
                <MenuItem value="active">Đang hiệu lực</MenuItem>
                <MenuItem value="inactive">Hết hạn / Tạm ngưng</MenuItem>
              </TextField>

              {hasActiveFilters && (
                <Button
                  size="small"
                  color="inherit"
                  startIcon={<FilterAltOffOutlinedIcon />}
                  onClick={handleResetFilters}
                  sx={{ color: '#64748b' }}
                >
                  Xóa lọc
                </Button>
              )}
            </Stack>
          </Stack>
        </Box>

        <TableContainer role="region" aria-label="Bảng mã khuyến mãi" tabIndex={0}>
          <Table>
            <TableHead sx={ADMIN_TABLE_HEAD_SX}>
              <TableRow>
                <TableCell>Mã CODE</TableCell>
                <TableCell>Mức giảm giá</TableCell>
                <TableCell align="right">Đơn tối thiểu</TableCell>
                <TableCell>Tiến độ sử dụng</TableCell>
                <TableCell>Hạn sử dụng</TableCell>
                <TableCell align="center">Hiệu lực</TableCell>
                {!isReadOnlyRole && <TableCell align="right">Thao tác</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableSkeletonRows rows={5} columns={isReadOnlyRole ? 6 : 7} />
              ) : paginatedVouchers.length === 0 ? (
                <EmptyStateRow
                  colSpan={isReadOnlyRole ? 6 : 7}
                  title="Không tìm thấy mã khuyến mãi nào"
                  onReset={hasActiveFilters ? handleResetFilters : undefined}
                />
              ) : (
                paginatedVouchers.map((v) => {
                  const eff = getEffectiveStatus(v);
                  const isPct = (v.discountType || 'percentage') === 'percentage';
                  const used = Number(v.usedCount || 0);
                  const limit = Math.max(1, Number(v.usageLimit || 1));
                  const pctUsed = Math.min(100, Math.round((used / limit) * 100));

                  const badgeMap = {
                    active: { label: 'Đang hiệu lực', tone: 'success' },
                    paused: { label: 'Đang tạm tắt', tone: 'neutral' },
                    expired: { label: 'Đã hết hạn', tone: 'danger' },
                    exhausted: { label: 'Hết lượt dùng', tone: 'warning' },
                  };

                  return (
                    <TableRow key={v._id} sx={ADMIN_TABLE_ROW_SX}>
                      <TableCell>
                        <Stack direction="row" spacing={0.75} alignItems="center">
                          <Box
                            sx={{
                              px: 1.25,
                              py: 0.4,
                              borderRadius: 1.5,
                              bgcolor: '#eff6ff',
                              border: '1px dashed #93c5fd',
                              color: '#1d4ed8',
                              fontFamily: 'monospace',
                              fontWeight: 800,
                              fontSize: '0.84rem',
                            }}
                          >
                            {v.code}
                          </Box>
                          <Tooltip title="Sao chép mã">
                            <IconButton
                              size="small"
                              onClick={() => {
                                navigator.clipboard.writeText(v.code || '');
                                toast.info(`Đã sao chép mã ${v.code}`);
                              }}
                            >
                              <ContentCopyRoundedIcon sx={{ fontSize: 15, color: '#94a3b8' }} />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" fontWeight={800} color="#0f172a" sx={TABULAR_NUMS_SX}>
                          {isPct ? `Giảm ${v.discount}%` : `Giảm ${formatCurrencyUSD(v.discount)}`}
                        </Typography>
                        <Typography variant="caption" color="#64748b" sx={TABULAR_NUMS_SX}>
                          {isPct
                            ? v.maxDiscount > 0
                              ? `Tối đa ${formatCurrencyUSD(v.maxDiscount)}`
                              : 'Không giới hạn trần'
                            : 'Trừ trực tiếp vào đơn'}
                        </Typography>
                      </TableCell>

                      <TableCell align="right" sx={{ fontWeight: 600, ...TABULAR_NUMS_SX }}>
                        {formatCurrencyUSD(v.minOrderValue || 0)}
                      </TableCell>

                      <TableCell sx={{ minWidth: 150 }}>
                        <Stack spacing={0.5}>
                          <Stack direction="row" justifyContent="space-between">
                            <Typography variant="caption" fontWeight={700} color="#334155" sx={TABULAR_NUMS_SX}>
                              {used} / {limit} lượt
                            </Typography>
                            <Typography variant="caption" color="#64748b" sx={TABULAR_NUMS_SX}>
                              {pctUsed}%
                            </Typography>
                          </Stack>
                          <LinearProgress
                            variant="determinate"
                            value={pctUsed}
                            sx={{
                              height: 6,
                              borderRadius: 99,
                              bgcolor: '#e2e8f0',
                              '& .MuiLinearProgress-bar': {
                                bgcolor: pctUsed >= 100 ? '#f59e0b' : '#2563eb',
                              },
                            }}
                          />
                        </Stack>
                      </TableCell>

                      <TableCell sx={{ color: eff === 'expired' ? '#be123c' : '#64748b', ...TABULAR_NUMS_SX }}>
                        {formatDateVN(v.expirationDate)}
                      </TableCell>

                      <TableCell align="center">
                        <StatusBadge
                          customTone={badgeMap[eff].tone}
                          customLabel={badgeMap[eff].label}
                        />
                      </TableCell>

                      {!isReadOnlyRole && (
                        <TableCell align="right">
                          <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="flex-end">
                            <Tooltip
                              title={
                                eff === 'expired' || eff === 'exhausted'
                                  ? 'Cập nhật hạn dùng / số lượt trước khi bật lại'
                                  : v.isActive
                                  ? 'Tạm tắt mã'
                                  : 'Kích hoạt mã'
                              }
                            >
                              <span>
                                <Switch
                                  size="small"
                                  checked={Boolean(v.isActive) && eff === 'active'}
                                  disabled={
                                    !v.isActive && (eff === 'expired' || eff === 'exhausted')
                                  }
                                  onChange={() => handleToggleActive(v)}
                                />
                              </span>
                            </Tooltip>

                            <Tooltip title="Chỉnh sửa">
                              <IconButton
                                size="small"
                                onClick={() => {
                                  setEditingVoucher(v);
                                  setFormOpen(true);
                                }}
                              >
                                <EditRoundedIcon fontSize="small" sx={{ color: '#2563eb' }} />
                              </IconButton>
                            </Tooltip>

                            <Tooltip title="Xóa voucher">
                              <IconButton size="small" onClick={() => setDeleteTarget(v)}>
                                <DeleteOutlineRoundedIcon
                                  fontSize="small"
                                  sx={{ color: '#ef4444' }}
                                />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems="center"
          spacing={1.5}
          sx={{ px: 3, py: 2, borderTop: '1px solid #e2e8f0', bgcolor: '#fcfcfd' }}
        >
          <Typography variant="caption" color="#64748b" sx={TABULAR_NUMS_SX}>
            Hiển thị {paginatedVouchers.length} trên tổng số {formatNumber(filteredVouchers.length)} mã khuyến mãi
          </Typography>
          <Pagination
            count={totalPages}
            page={page}
            onChange={(_, p) => setPage(p)}
            color="primary"
            size="small"
            shape="rounded"
          />
        </Stack>
      </Paper>

      <VoucherForm
        open={formOpen}
        voucher={editingVoucher}
        onClose={() => {
          setFormOpen(false);
          setEditingVoucher(null);
        }}
        onSaved={fetchVouchers}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa mã khuyến mãi"
        description={`Bạn có chắc chắn muốn xóa vĩnh viễn mã voucher "${deleteTarget?.code}"?`}
        confirmLabel="Xóa voucher"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </Box>
  );
}
