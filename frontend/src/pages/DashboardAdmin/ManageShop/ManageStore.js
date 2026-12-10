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
  Avatar,
  IconButton,
  Tooltip,
  Pagination,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Rating,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded';
import HourglassTopRoundedIcon from '@mui/icons-material/HourglassTopRounded';
import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CancelRoundedIcon from '@mui/icons-material/CancelRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import FilterAltOffOutlinedIcon from '@mui/icons-material/FilterAltOffOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import adminApi from '../../../services/adminApi';
import UpdateStore from './UpdateStore';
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
  formatDateVN,
  formatNumber,
} from '../shared/AdminComponents';
import { toast } from 'react-toastify';

export default function ManageStore() {
  const { handleSetDashboardTitle, isReadOnlyRole } = useOutletContext() || {};

  const [stores, setStores] = useState([]);
  const [stats, setStats] = useState({ total: 0, approved: 0, pending: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalMatching, setTotalMatching] = useState(0);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [detailStore, setDetailStore] = useState(null);
  const [editingStore, setEditingStore] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (handleSetDashboardTitle) {
      handleSetDashboardTitle('Quản lý Cửa hàng (Shops)');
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

  const fetchStores = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 10,
        withRatings: 'true',
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter !== 'all') params.status = statusFilter;

      const res = await adminApi.getStores(params);
      if (res.data?.success) {
        setStores(res.data.data || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalMatching(res.data.total ?? res.data.count ?? 0);
        if (res.data.stats) setStats(res.data.stats);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi tải danh sách cửa hàng');
    } finally {
      setLoading(false);
    }
  }, [currentPage, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('all');
    setCurrentPage(1);
  };

  const handleQuickStatusChange = async (store, nextStatus) => {
    try {
      const res = await adminApi.updateStoreStatus(store._id, nextStatus);
      if (res.data?.success) {
        toast.success(
          nextStatus === 'approved'
            ? `Đã duyệt cửa hàng "${store.storeName}"`
            : `Đã từ chối cửa hàng "${store.storeName}"`
        );
        fetchStores();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể cập nhật trạng thái cửa hàng');
    }
  };

  const handleDeleteStore = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await adminApi.deleteStore(deleteTarget._id);
      if (res.data?.success) {
        toast.success(`Đã xóa cửa hàng "${deleteTarget.storeName}"`);
        setDeleteTarget(null);
        fetchStores();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể xóa cửa hàng');
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters = Boolean(debouncedSearch) || statusFilter !== 'all';

  return (
    <Box>
      <PageHeader
        title="Quản lý Cửa hàng đối tác"
        subtitle="Kiểm duyệt đăng ký gian hàng mới, theo dõi điểm uy tín và trạng thái vận hành"
        actions={
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshRoundedIcon />}
            onClick={fetchStores}
            disabled={loading}
            sx={{ bgcolor: '#fff', borderColor: '#e2e8f0', color: '#334155', borderRadius: 2 }}
          >
            Làm mới
          </Button>
        }
      />

      {/* KPI Summary Cards */}
      <Grid container spacing={{ xs: 1.5, sm: 2 }} sx={{ mb: 3 }}>
        <Grid item xs={6} lg={3}>
          <StatCard
            title="Tổng số cửa hàng"
            value={formatNumber(stats.total)}
            subtitle="Toàn bộ gian hàng trên sàn"
            icon={<StorefrontRoundedIcon />}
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
            title="Đang hoạt động"
            value={formatNumber(stats.approved)}
            subtitle="Gian hàng đã được phê duyệt"
            icon={<VerifiedRoundedIcon />}
            tone="success"
            active={statusFilter === 'approved'}
            onClick={() => {
              setStatusFilter(statusFilter === 'approved' ? 'all' : 'approved');
              setCurrentPage(1);
            }}
          />
        </Grid>
        <Grid item xs={6} lg={3}>
          <StatCard
            title="Chờ xét duyệt"
            value={formatNumber(stats.pending)}
            subtitle="Hồ sơ mở shop mới cần duyệt"
            icon={<HourglassTopRoundedIcon />}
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
            title="Từ chối / Tạm ngưng"
            value={formatNumber(stats.rejected)}
            subtitle="Gian hàng bị từ chối hoặc khóa"
            icon={<BlockRoundedIcon />}
            tone="danger"
            active={statusFilter === 'rejected'}
            onClick={() => {
              setStatusFilter(statusFilter === 'rejected' ? 'all' : 'rejected');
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
              label="Tìm cửa hàng"
              placeholder="Tên, mô tả hoặc người bán"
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

            <Stack direction="row" spacing={1.25} alignItems="center">
              <TextField
                select
                size="small"
                label="Trạng thái"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                sx={{ minWidth: 165 }}
              >
                <MenuItem value="all">Tất cả trạng thái</MenuItem>
                <MenuItem value="approved">Đã duyệt (Approved)</MenuItem>
                <MenuItem value="pending">Chờ duyệt (Pending)</MenuItem>
                <MenuItem value="rejected">Từ chối (Rejected)</MenuItem>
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

        <TableContainer role="region" aria-label="Bảng cửa hàng" tabIndex={0}>
          <Table>
            <TableHead sx={ADMIN_TABLE_HEAD_SX}>
              <TableRow>
                <TableCell>Cửa hàng</TableCell>
                <TableCell>Chủ gian hàng</TableCell>
                <TableCell align="right">Sản phẩm</TableCell>
                <TableCell align="center">Đánh giá TB</TableCell>
                <TableCell align="center">Trạng thái</TableCell>
                <TableCell>Ngày đăng ký</TableCell>
                <TableCell align="right">Thao tác</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableSkeletonRows rows={5} columns={7} />
              ) : stores.length === 0 ? (
                <EmptyStateRow
                  colSpan={7}
                  title="Không tìm thấy cửa hàng nào"
                  onReset={hasActiveFilters ? handleResetFilters : undefined}
                />
              ) : (
                stores.map((store) => (
                  <TableRow key={store._id} sx={ADMIN_TABLE_ROW_SX}>
                    <TableCell>
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Avatar
                          variant="rounded"
                          src={store.bannerImageURL || ''}
                          alt={store.storeName}
                          sx={{
                            width: 44,
                            height: 44,
                            bgcolor: '#eff6ff',
                            color: '#2563eb',
                            fontWeight: 800,
                          }}
                        >
                          {(store.storeName || 'S')[0]?.toUpperCase()}
                        </Avatar>
                        <Box sx={{ maxWidth: 260 }}>
                          <Typography variant="body2" fontWeight={700} color="#0f172a" noWrap>
                            {store.storeName}
                          </Typography>
                          <Typography variant="caption" color="#64748b" noWrap display="block">
                            {store.description || 'Chưa có mô tả gian hàng'}
                          </Typography>
                        </Box>
                      </Stack>
                    </TableCell>

                    <TableCell>
                      <Typography variant="body2" fontWeight={600} color="#0f172a">
                        {store.sellerId?.fullname || store.sellerId?.username || 'Không rõ'}
                      </Typography>
                      <Typography variant="caption" color="#64748b">
                        {store.sellerId?.email || '—'}
                      </Typography>
                    </TableCell>

                    <TableCell align="right" sx={{ fontWeight: 700, ...TABULAR_NUMS_SX }}>
                      {formatNumber(store.productCount || 0)}
                    </TableCell>

                    <TableCell align="center">
                      <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="center">
                        <Rating
                          value={Number(store.averageRating || 0)}
                          precision={0.5}
                          readOnly
                          size="small"
                        />
                        <Typography variant="caption" color="#64748b" sx={TABULAR_NUMS_SX}>
                          ({store.totalReviews || 0})
                        </Typography>
                      </Stack>
                    </TableCell>

                    <TableCell align="center">
                      <StatusBadge status={store.status} />
                    </TableCell>

                    <TableCell sx={{ color: '#64748b', ...TABULAR_NUMS_SX }}>
                      {formatDateVN(store.createdAt)}
                    </TableCell>

                    <TableCell align="right">
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        <Tooltip title="Xem chi tiết">
                          <IconButton
                            size="small"
                            onClick={() => setDetailStore(store)}
                            aria-label="Xem chi tiết cửa hàng"
                          >
                            <VisibilityRoundedIcon fontSize="small" sx={{ color: '#475569' }} />
                          </IconButton>
                        </Tooltip>

                        {!isReadOnlyRole && (
                          <>
                            <Tooltip title="Chỉnh sửa">
                              <IconButton
                                size="small"
                                onClick={() => setEditingStore(store)}
                                aria-label="Chỉnh sửa cửa hàng"
                              >
                                <EditRoundedIcon fontSize="small" sx={{ color: '#2563eb' }} />
                              </IconButton>
                            </Tooltip>

                            {store.status !== 'approved' && (
                              <Tooltip title="Duyệt cửa hàng">
                                <IconButton
                                  size="small"
                                  onClick={() => handleQuickStatusChange(store, 'approved')}
                                  aria-label="Duyệt cửa hàng"
                                >
                                  <CheckCircleRoundedIcon
                                    fontSize="small"
                                    sx={{ color: '#059669' }}
                                  />
                                </IconButton>
                              </Tooltip>
                            )}

                            {store.status !== 'rejected' && (
                              <Tooltip title="Từ chối / Tạm ngưng">
                                <IconButton
                                  size="small"
                                  onClick={() => handleQuickStatusChange(store, 'rejected')}
                                  aria-label="Từ chối cửa hàng"
                                >
                                  <CancelRoundedIcon fontSize="small" sx={{ color: '#d97706' }} />
                                </IconButton>
                              </Tooltip>
                            )}

                            <Tooltip title="Xóa cửa hàng">
                              <IconButton
                                size="small"
                                onClick={() => setDeleteTarget(store)}
                                aria-label="Xóa cửa hàng"
                              >
                                <DeleteOutlineRoundedIcon
                                  fontSize="small"
                                  sx={{ color: '#ef4444' }}
                                />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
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
            Hiển thị {stores.length} trên tổng số {formatNumber(totalMatching)} cửa hàng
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

      {/* Store Detail Modal */}
      <Dialog
        open={Boolean(detailStore)}
        onClose={() => setDetailStore(null)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>Chi tiết Cửa hàng</DialogTitle>
        <DialogContent dividers>
          {detailStore && (
            <Stack spacing={2}>
              {detailStore.bannerImageURL && (
                <Box
                  component="img"
                  src={detailStore.bannerImageURL}
                  alt={detailStore.storeName}
                  sx={{
                    width: '100%',
                    height: 150,
                    objectFit: 'cover',
                    borderRadius: 2,
                    border: '1px solid #e2e8f0',
                  }}
                />
              )}
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="h6" fontWeight={800}>
                    {detailStore.storeName}
                  </Typography>
                  <Typography variant="body2" color="#64748b">
                    Chủ shop: {detailStore.sellerId?.fullname || detailStore.sellerId?.username} (
                    {detailStore.sellerId?.email})
                  </Typography>
                </Box>
                <StatusBadge status={detailStore.status} />
              </Stack>

              <Typography variant="body2" color="#334155">
                {detailStore.description || 'Chưa cập nhật mô tả chi tiết.'}
              </Typography>

              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="#64748b" display="block">
                    Số sản phẩm đang đăng
                  </Typography>
                  <Typography variant="body2" fontWeight={700}>
                    {detailStore.productCount || 0} sản phẩm
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="#64748b" display="block">
                    Điểm đánh giá
                  </Typography>
                  <Typography variant="body2" fontWeight={700}>
                    {detailStore.averageRating || 0} ★ ({detailStore.totalReviews || 0} lượt)
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="#64748b" display="block">
                    Địa chỉ
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {detailStore.address || 'Chưa cung cấp'}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="#64748b" display="block">
                    Liên hệ
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {detailStore.contactInfo || 'Chưa cung cấp'}
                  </Typography>
                </Grid>
              </Grid>
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setDetailStore(null)} variant="contained" sx={{ borderRadius: 2 }}>
            Đóng
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Store Dialog */}
      <UpdateStore
        open={Boolean(editingStore)}
        store={editingStore}
        onClose={() => setEditingStore(null)}
        onUpdated={fetchStores}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa cửa hàng khỏi hệ thống"
        description={`Bạn có chắc chắn muốn xóa cửa hàng "${deleteTarget?.storeName}"? Thao tác này không thể hoàn tác.`}
        confirmLabel="Xóa cửa hàng"
        loading={deleting}
        onConfirm={handleDeleteStore}
        onClose={() => setDeleteTarget(null)}
      />
    </Box>
  );
}
