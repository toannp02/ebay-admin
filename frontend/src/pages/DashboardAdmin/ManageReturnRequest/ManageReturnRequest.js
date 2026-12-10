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
  Divider,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import AssignmentReturnRoundedIcon from '@mui/icons-material/AssignmentReturnRounded';
import HourglassTopRoundedIcon from '@mui/icons-material/HourglassTopRounded';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import EditNoteRoundedIcon from '@mui/icons-material/EditNoteRounded';
import FilterAltOffOutlinedIcon from '@mui/icons-material/FilterAltOffOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import adminApi from '../../../services/adminApi';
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

export default function ManageReturnRequest() {
  const { handleSetDashboardTitle, isReadOnlyRole } = useOutletContext() || {};

  const [requests, setRequests] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    completed: 0,
  });
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalMatching, setTotalMatching] = useState(0);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [selected, setSelected] = useState(null);
  const [nextStatus, setNextStatus] = useState('pending');
  const [adminNote, setAdminNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (handleSetDashboardTitle) {
      handleSetDashboardTitle('Quản lý Trả hàng & Hoàn tiền');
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

  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 10,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter !== 'all') params.status = statusFilter;

      const res = await adminApi.getReturnRequests(params);
      if (res.data?.success) {
        setRequests(res.data.data || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalMatching(res.data.total || 0);
        if (res.data.stats) setStats(res.data.stats);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi tải danh sách yêu cầu trả hàng');
    } finally {
      setLoading(false);
    }
  }, [currentPage, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('all');
    setCurrentPage(1);
  };

  const handleOpenDetail = (item) => {
    setSelected(item);
    setNextStatus(item.status || 'pending');
    setAdminNote(item.adminNote || '');
  };

  const handleSaveUpdate = async (e) => {
    e.preventDefault();
    if (!selected?._id) return;
    try {
      setSaving(true);
      const res = await adminApi.updateReturnRequest(selected._id, {
        status: nextStatus,
        adminNote,
      });
      if (res.data?.success) {
        toast.success('Đã cập nhật yêu cầu trả hàng');
        setSelected(null);
        fetchRequests();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi cập nhật yêu cầu trả hàng');
    } finally {
      setSaving(false);
    }
  };

  const hasActiveFilters = Boolean(debouncedSearch) || statusFilter !== 'all';

  return (
    <Box>
      <PageHeader
        title="Quản lý Yêu cầu Trả hàng & Hoàn tiền"
        subtitle="Xét duyệt đề nghị đổi trả hàng từ người mua, ghi chú phương án xử lý và hoàn tất hoàn tiền"
        actions={
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshRoundedIcon />}
            onClick={fetchRequests}
            disabled={loading}
            sx={{ bgcolor: '#fff', borderColor: '#e2e8f0', color: '#334155', borderRadius: 2 }}
          >
            Làm mới
          </Button>
        }
      />

      <Grid container spacing={{ xs: 1.5, sm: 2 }} sx={{ mb: 3 }}>
        <Grid item xs={6} lg={3}>
          <StatCard
            title="Tổng yêu cầu"
            value={formatNumber(stats.total)}
            subtitle="Toàn bộ yêu cầu đổi trả"
            icon={<AssignmentReturnRoundedIcon />}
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
            title="Chờ xét duyệt"
            value={formatNumber(stats.pending)}
            subtitle="Cần phản hồi sớm cho khách"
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
            title="Đã duyệt / Hoàn tất"
            value={formatNumber((stats.approved || 0) + (stats.completed || 0))}
            subtitle={`Đã duyệt: ${stats.approved} • Hoàn tất: ${stats.completed}`}
            icon={<TaskAltRoundedIcon />}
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
            title="Đã từ chối"
            value={formatNumber(stats.rejected)}
            subtitle="Không đủ điều kiện đổi trả"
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
              label="Tìm yêu cầu trả hàng"
              placeholder="Lý do, tên hoặc email khách"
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
                <MenuItem value="pending">Chờ xử lý</MenuItem>
                <MenuItem value="approved">Đã chấp thuận</MenuItem>
                <MenuItem value="completed">Đã hoàn tất</MenuItem>
                <MenuItem value="rejected">Từ chối</MenuItem>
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

        <TableContainer role="region" aria-label="Bảng yêu cầu trả hàng" tabIndex={0}>
          <Table>
            <TableHead sx={ADMIN_TABLE_HEAD_SX}>
              <TableRow>
                <TableCell>Mã yêu cầu</TableCell>
                <TableCell>Sản phẩm liên quan</TableCell>
                <TableCell>Người yêu cầu</TableCell>
                <TableCell>Lý do trả hàng</TableCell>
                <TableCell align="center">Trạng thái</TableCell>
                <TableCell>Ngày gửi</TableCell>
                <TableCell align="right">Thao tác</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableSkeletonRows rows={5} columns={7} />
              ) : requests.length === 0 ? (
                <EmptyStateRow
                  colSpan={7}
                  title="Không có yêu cầu trả hàng nào"
                  onReset={hasActiveFilters ? handleResetFilters : undefined}
                />
              ) : (
                requests.map((req) => {
                  const prod = req.orderItemId?.productId;
                  return (
                    <TableRow key={req._id} sx={ADMIN_TABLE_ROW_SX}>
                      <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700, color: '#2563eb' }}>
                        #{String(req._id).slice(-8).toUpperCase()}
                      </TableCell>

                      <TableCell>
                        <Stack direction="row" spacing={1.25} alignItems="center">
                          <Avatar
                            variant="rounded"
                            src={prod?.image || ''}
                            alt={prod?.title}
                            sx={{ width: 40, height: 40, bgcolor: '#f1f5f9' }}
                          >
                            {(prod?.title || 'P')[0]}
                          </Avatar>
                          <Box sx={{ maxWidth: 220 }}>
                            <Typography variant="body2" fontWeight={700} color="#0f172a" noWrap>
                              {prod?.title || 'Sản phẩm đơn hàng'}
                            </Typography>
                            {prod?.price !== undefined && (
                              <Typography variant="caption" color="#64748b" sx={TABULAR_NUMS_SX}>
                                Giá: {formatCurrencyUSD(prod.price)}
                              </Typography>
                            )}
                          </Box>
                        </Stack>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" fontWeight={600} color="#0f172a">
                          {req.userId?.fullname || req.userId?.username || 'Khách hàng'}
                        </Typography>
                        <Typography variant="caption" color="#64748b">
                          {req.userId?.email || '—'}
                        </Typography>
                      </TableCell>

                      <TableCell sx={{ maxWidth: 260 }}>
                        <Typography variant="body2" color="#334155" noWrap>
                          {req.reason}
                        </Typography>
                      </TableCell>

                      <TableCell align="center">
                        <StatusBadge status={req.status} />
                      </TableCell>

                      <TableCell sx={{ color: '#64748b', ...TABULAR_NUMS_SX }}>
                        {formatDateVN(req.createdAt)}
                      </TableCell>

                      <TableCell align="right">
                        <Tooltip title={isReadOnlyRole ? 'Xem chi tiết' : 'Xem & Xử lý'}>
                          <IconButton
                            size="small"
                            onClick={() => handleOpenDetail(req)}
                            aria-label="Xử lý yêu cầu trả hàng"
                          >
                            <EditNoteRoundedIcon fontSize="small" sx={{ color: '#2563eb' }} />
                          </IconButton>
                        </Tooltip>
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
            Hiển thị {requests.length} trên tổng số {formatNumber(totalMatching)} yêu cầu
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

      {/* Adjudicate Return Request Dialog */}
      <Dialog
        open={Boolean(selected)}
        onClose={saving ? undefined : () => setSelected(null)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <form onSubmit={handleSaveUpdate}>
          <DialogTitle sx={{ fontWeight: 800 }}>
            Chi tiết Yêu cầu Trả hàng #{String(selected?._id || '').slice(-8).toUpperCase()}
          </DialogTitle>
          <DialogContent dividers sx={{ py: 2.5 }}>
            {selected && (
              <Stack spacing={2.25}>
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="#64748b" display="block">
                      Khách hàng yêu cầu
                    </Typography>
                    <Typography variant="body2" fontWeight={700}>
                      {selected.userId?.fullname || selected.userId?.username || '—'}
                    </Typography>
                    <Typography variant="caption" color="#64748b">
                      {selected.userId?.email || ''}
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="#64748b" display="block">
                      Mã đơn hàng gốc
                    </Typography>
                    <Typography variant="body2" fontWeight={700} sx={{ fontFamily: 'monospace' }}>
                      {selected.orderItemId?.orderId?._id
                        ? `#${String(selected.orderItemId.orderId._id).slice(-8).toUpperCase()}`
                        : 'Đơn hàng lịch sử'}
                    </Typography>
                    <Typography variant="caption" color="#64748b">
                      Ngày gửi: {formatDateVN(selected.createdAt, true)}
                    </Typography>
                  </Grid>
                </Grid>

                <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <Typography variant="caption" fontWeight={700} color="#475569" display="block" mb={0.5}>
                    Sản phẩm & Lý do từ khách hàng:
                  </Typography>
                  <Typography variant="body2" fontWeight={700} color="#0f172a">
                    {selected.orderItemId?.productId?.title || 'Sản phẩm đơn hàng'}
                  </Typography>
                  <Typography variant="body2" color="#334155" mt={0.75}>
                    “{selected.reason}”
                  </Typography>
                </Box>

                <Divider />

                <TextField
                  select
                  label="Quyết định xử lý"
                  fullWidth
                  size="small"
                  disabled={isReadOnlyRole}
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                >
                  <MenuItem value="pending">Chờ xử lý (Pending)</MenuItem>
                  <MenuItem value="approved">Chấp thuận đổi trả (Approved)</MenuItem>
                  <MenuItem value="completed">Đã hoàn tiền / Hoàn tất (Completed)</MenuItem>
                  <MenuItem value="rejected">Từ chối yêu cầu (Rejected)</MenuItem>
                </TextField>

                <TextField
                  label="Ghi chú phản hồi cho khách hàng"
                  placeholder="Nhập hướng dẫn gửi trả hàng hoặc lý do phê duyệt/từ chối..."
                  multiline
                  rows={3}
                  fullWidth
                  size="small"
                  disabled={isReadOnlyRole}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                />
              </Stack>
            )}
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button
              onClick={() => setSelected(null)}
              disabled={saving}
              variant="outlined"
              color="inherit"
              sx={{ borderRadius: 2 }}
            >
              Đóng
            </Button>
            {!isReadOnlyRole && (
              <Button
                type="submit"
                disabled={saving}
                variant="contained"
                sx={{ borderRadius: 2, px: 3 }}
              >
                {saving ? 'Đang lưu...' : 'Lưu kết quả xử lý'}
              </Button>
            )}
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
