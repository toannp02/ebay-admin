import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  Pagination,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import ShoppingBagRoundedIcon from '@mui/icons-material/ShoppingBagRounded';
import PendingActionsRoundedIcon from '@mui/icons-material/PendingActionsRounded';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import EditNoteRoundedIcon from '@mui/icons-material/EditNoteRounded';
import FilterAltOffOutlinedIcon from '@mui/icons-material/FilterAltOffOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import adminApi from '../../../services/adminApi';
import OrderDetailDialog from './OrderDetailDialog';
import UpdateOrderStatusDialog from './UpdateOrderStatusDialog';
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
  formatCurrencyUSD,
  formatDateVN,
  formatNumber,
} from '../shared/AdminComponents';
import { toast } from 'react-toastify';

export default function ManageOrder() {
  const { handleSetDashboardTitle, isReadOnlyRole } = useOutletContext() || {};

  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    processing: 0,
    shipping: 0,
    shipped: 0,
    'failed to ship': 0,
    rejected: 0,
    shippedRevenue: 0,
  });
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalMatching, setTotalMatching] = useState(0);

  // Filters
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Independent modal states (fixes bug where closing menu cleared selectedOrder!)
  const [detailOrder, setDetailOrder] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);

  useEffect(() => {
    if (handleSetDashboardTitle) {
      handleSetDashboardTitle('Quản lý Đơn hàng');
    }
  }, [handleSetDashboardTitle]);

  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 10,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await adminApi.getOrders(params);
      if (res.data?.success) {
        setOrders(res.data.data || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalMatching(res.data.total || 0);
        if (res.data.stats) setStats(res.data.stats);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi tải danh sách đơn hàng');
    } finally {
      setLoading(false);
    }
  }, [currentPage, debouncedSearch, statusFilter, startDate, endDate]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('all');
    setStartDate('');
    setEndDate('');
    setCurrentPage(1);
  };

  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    statusFilter !== 'all' ||
    Boolean(startDate) ||
    Boolean(endDate);

  return (
    <Box>
      <PageHeader
        title="Quản lý Đơn hàng toàn sàn"
        subtitle="Tra cứu đơn hàng theo mã rút gọn/người mua, theo dõi thanh toán và điều phối vận chuyển"
        actions={
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshRoundedIcon />}
            onClick={fetchOrders}
            disabled={loading}
            sx={{ bgcolor: '#fff', borderColor: '#e2e8f0', color: '#334155', borderRadius: 2 }}
          >
            Làm mới
          </Button>
        }
      />

      {/* Order Status KPIs */}
      <Grid container spacing={{ xs: 1.5, sm: 2 }} sx={{ mb: 3 }}>
        <Grid item xs={6} lg={3}>
          <StatCard
            title="Tổng số đơn hàng"
            value={formatNumber(stats.total)}
            subtitle={`Doanh thu đã giao: ${formatCurrencyUSD(stats.shippedRevenue)}`}
            icon={<ShoppingBagRoundedIcon />}
            tone="info"
            active={statusFilter === 'all'}
            onClick={() => {
              setStatusFilter('all');
              setCurrentPage(1);
            }}
          />
        </Grid>
        <Grid item xs={6} lg={3}>
          <StatCard
            title="Chờ xử lý"
            value={formatNumber(stats.pending)}
            subtitle={`Đang đóng gói: ${formatNumber(stats.processing)} đơn`}
            icon={<PendingActionsRoundedIcon />}
            tone="warning"
            active={statusFilter === 'pending'}
            onClick={() => {
              setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending');
              setCurrentPage(1);
            }}
          />
        </Grid>
        <Grid item xs={6} lg={3}>
          <StatCard
            title="Đang vận chuyển"
            value={formatNumber(stats.shipping)}
            subtitle={`Giao thất bại: ${formatNumber(stats['failed to ship'] || 0)} đơn`}
            icon={<LocalShippingRoundedIcon />}
            tone="purple"
            active={statusFilter === 'shipping'}
            onClick={() => {
              setStatusFilter(statusFilter === 'shipping' ? 'all' : 'shipping');
              setCurrentPage(1);
            }}
          />
        </Grid>
        <Grid item xs={6} lg={3}>
          <StatCard
            title="Đã giao hoàn tất"
            value={formatNumber(stats.shipped)}
            subtitle={`Đã từ chối/hủy: ${formatNumber(stats.rejected)} đơn`}
            icon={<TaskAltRoundedIcon />}
            tone="success"
            active={statusFilter === 'shipped'}
            onClick={() => {
              setStatusFilter(statusFilter === 'shipped' ? 'all' : 'shipped');
              setCurrentPage(1);
            }}
          />
        </Grid>
      </Grid>

      <Paper elevation={0} sx={ADMIN_CARD_SX}>
        <Box sx={ADMIN_FILTER_BAR_SX}>
          <Stack {...ADMIN_FILTER_LAYOUT_PROPS}>
            <TextField
              size="small"
              label="Tìm đơn hàng"
              placeholder="Mã đơn, tên hoặc email khách"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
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
                label="Trạng thái đơn"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                sx={{ minWidth: 165 }}
              >
                <MenuItem value="all">Tất cả trạng thái</MenuItem>
                <MenuItem value="pending">Chờ xử lý</MenuItem>
                <MenuItem value="processing">Đang xử lý</MenuItem>
                <MenuItem value="shipping">Đang vận chuyển</MenuItem>
                <MenuItem value="shipped">Đã giao hàng</MenuItem>
                <MenuItem value="failed to ship">Giao thất bại</MenuItem>
                <MenuItem value="rejected">Đã từ chối</MenuItem>
              </TextField>

              <TextField
                type="date"
                size="small"
                label="Từ ngày"
                InputLabelProps={{ shrink: true }}
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setCurrentPage(1);
                }}
              />

              <TextField
                type="date"
                size="small"
                label="Đến ngày"
                InputLabelProps={{ shrink: true }}
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setCurrentPage(1);
                }}
              />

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

        <TableContainer role="region" aria-label="Bảng đơn hàng" tabIndex={0}>
          <Table>
            <TableHead sx={ADMIN_TABLE_HEAD_SX}>
              <TableRow>
                <TableCell>Mã đơn</TableCell>
                <TableCell>Người mua</TableCell>
                <TableCell align="right">Sản phẩm</TableCell>
                <TableCell align="center">Thanh toán</TableCell>
                <TableCell align="center">Trạng thái đơn</TableCell>
                <TableCell>Ngày đặt</TableCell>
                <TableCell align="right">Tổng tiền</TableCell>
                <TableCell align="right">Thao tác</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableSkeletonRows rows={6} columns={8} />
              ) : orders.length === 0 ? (
                <EmptyStateRow
                  colSpan={8}
                  title="Không tìm thấy đơn hàng nào"
                  onReset={hasActiveFilters ? handleResetFilters : undefined}
                />
              ) : (
                orders.map((ord) => {
                  const shortCode = `#${String(ord._id).slice(-8).toUpperCase()}`;
                  const itemCount = (ord.items || []).reduce(
                    (sum, i) => sum + (i.quantity || 0),
                    0
                  );
                  return (
                    <TableRow key={ord._id} sx={ADMIN_TABLE_ROW_SX}>
                      <TableCell>
                        <Typography
                          variant="body2"
                          onClick={() => setDetailOrder(ord)}
                          sx={{
                            fontFamily: 'monospace',
                            fontWeight: 700,
                            color: '#2563eb',
                            cursor: 'pointer',
                            '&:hover': { textDecoration: 'underline' },
                          }}
                        >
                          {shortCode}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" fontWeight={600} color="#0f172a">
                          {ord.buyerId?.fullname || ord.buyerId?.username || 'Khách hàng'}
                        </Typography>
                        <Typography variant="caption" color="#64748b">
                          {ord.buyerId?.email || '—'}
                        </Typography>
                      </TableCell>

                      <TableCell align="right" sx={{ fontWeight: 600, ...TABULAR_NUMS_SX }}>
                        {itemCount} SP
                      </TableCell>

                      <TableCell align="center">
                        {ord.payment ? (
                          <Stack spacing={0.25} alignItems="center">
                            <Typography variant="caption" fontWeight={700} color="#334155">
                              {ord.payment.method}
                            </Typography>
                            <StatusBadge status={ord.payment.status} showDot={false} />
                          </Stack>
                        ) : (
                          <Typography variant="caption" color="#94a3b8">
                            Chưa TT
                          </Typography>
                        )}
                      </TableCell>

                      <TableCell align="center">
                        <StatusBadge status={ord.status} />
                      </TableCell>

                      <TableCell sx={{ color: '#64748b', ...TABULAR_NUMS_SX }}>
                        {formatDateVN(ord.orderDate)}
                      </TableCell>

                      <TableCell
                        align="right"
                        sx={{ fontWeight: 800, color: '#0f172a', ...TABULAR_NUMS_SX }}
                      >
                        {formatCurrencyUSD(ord.totalPrice)}
                      </TableCell>

                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          <Tooltip title="Xem chi tiết đơn hàng">
                            <IconButton
                              size="small"
                              onClick={() => setDetailOrder(ord)}
                              aria-label="Xem chi tiết đơn hàng"
                            >
                              <VisibilityRoundedIcon fontSize="small" sx={{ color: '#475569' }} />
                            </IconButton>
                          </Tooltip>

                          {!isReadOnlyRole && (
                            <Tooltip title="Cập nhật trạng thái">
                              <IconButton
                                size="small"
                                onClick={() => setEditingOrder(ord)}
                                aria-label="Cập nhật trạng thái đơn hàng"
                              >
                                <EditNoteRoundedIcon fontSize="small" sx={{ color: '#2563eb' }} />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Stack>
                      </TableCell>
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
            Hiển thị {orders.length} trên tổng số {formatNumber(totalMatching)} đơn hàng
          </Typography>
          <Pagination
            count={Math.max(1, totalPages)}
            page={currentPage}
            onChange={(_, page) => setCurrentPage(page)}
            color="primary"
            size="small"
            shape="rounded"
          />
        </Stack>
      </Paper>

      {/* Detail Dialog */}
      <OrderDetailDialog
        open={Boolean(detailOrder)}
        orderId={detailOrder?._id}
        initialOrder={detailOrder}
        onClose={() => setDetailOrder(null)}
      />

      {/* Update Status Dialog */}
      <UpdateOrderStatusDialog
        open={Boolean(editingOrder)}
        order={editingOrder}
        onClose={() => setEditingOrder(null)}
        onStatusUpdated={fetchOrders}
      />
    </Box>
  );
}
