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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import GavelRoundedIcon from '@mui/icons-material/GavelRounded';
import ReportProblemRoundedIcon from '@mui/icons-material/ReportProblemRounded';
import PolicyRoundedIcon from '@mui/icons-material/PolicyRounded';
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded';
import EditNoteRoundedIcon from '@mui/icons-material/EditNoteRounded';
import FilterAltOffOutlinedIcon from '@mui/icons-material/FilterAltOffOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import adminDisputeService from './AdminDisputeService';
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
  formatDateVN,
  formatNumber,
} from '../shared/AdminComponents';
import { toast } from 'react-toastify';

export default function ManageDisputes() {
  const { handleSetDashboardTitle, isReadOnlyRole } = useOutletContext() || {};

  const [disputes, setDisputes] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    under_review: 0,
    resolved: 0,
    closed: 0,
  });
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalMatching, setTotalMatching] = useState(0);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [selected, setSelected] = useState(null);
  const [editStatus, setEditStatus] = useState('open');
  const [editResolution, setEditResolution] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (handleSetDashboardTitle) {
      handleSetDashboardTitle('Giải quyết Khiếu nại (Disputes)');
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

  const fetchDisputes = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 10,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter !== 'all') params.status = statusFilter;

      const res = await adminDisputeService.getDisputes(params);
      if (res?.success) {
        setDisputes(res.data || []);
        setTotalPages(res.totalPages || 1);
        setTotalMatching(res.total ?? res.count ?? 0);
        if (res.stats) setStats(res.stats);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi tải danh sách khiếu nại');
    } finally {
      setLoading(false);
    }
  }, [currentPage, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchDisputes();
  }, [fetchDisputes]);

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('all');
    setCurrentPage(1);
  };

  const handleOpenModal = (dispute) => {
    setSelected(dispute);
    setEditStatus(dispute.status || 'open');
    setEditResolution(dispute.resolution || '');
  };

  const handleSaveDispute = async (e) => {
    e.preventDefault();
    if (!selected?._id) return;
    try {
      setSaving(true);
      await adminDisputeService.updateDispute(selected._id, {
        status: editStatus,
        resolution: editResolution,
      });
      toast.success('Đã cập nhật phán quyết khiếu nại');
      setSelected(null);
      fetchDisputes();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi cập nhật khiếu nại');
    } finally {
      setSaving(false);
    }
  };

  const hasActiveFilters = Boolean(debouncedSearch) || statusFilter !== 'all';

  return (
    <Box>
      <PageHeader
        title="Trung tâm Giải quyết Khiếu nại"
        subtitle="Phân xử tranh chấp giữa Người mua và Người bán, lưu biên bản giải quyết minh bạch"
        actions={
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshRoundedIcon />}
            onClick={fetchDisputes}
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
            title="Tổng số khiếu nại"
            value={formatNumber(stats.total)}
            subtitle="Tất cả hồ sơ tranh chấp"
            icon={<GavelRoundedIcon />}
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
            title="Khiếu nại mới mở"
            value={formatNumber(stats.open)}
            subtitle="Cần tiếp nhận xử lý ngay"
            icon={<ReportProblemRoundedIcon />}
            tone="danger"
            active={statusFilter === 'open'}
            onClick={() => {
              setStatusFilter(statusFilter === 'open' ? 'all' : 'open');
              setCurrentPage(1);
            }}
          />
        </Grid>
        <Grid item xs={6} lg={3}>
          <StatCard
            title="Đang xác minh"
            value={formatNumber(stats.under_review)}
            subtitle="Đang thu thập bằng chứng"
            icon={<PolicyRoundedIcon />}
            tone="warning"
            active={statusFilter === 'under_review'}
            onClick={() => {
              setStatusFilter(statusFilter === 'under_review' ? 'all' : 'under_review');
              setCurrentPage(1);
            }}
          />
        </Grid>
        <Grid item xs={6} lg={3}>
          <StatCard
            title="Đã giải quyết / Đóng"
            value={formatNumber((stats.resolved || 0) + (stats.closed || 0))}
            subtitle={`Đã xử lý: ${stats.resolved} • Đã đóng: ${stats.closed}`}
            icon={<VerifiedRoundedIcon />}
            tone="success"
            active={statusFilter === 'resolved'}
            onClick={() => {
              setStatusFilter(statusFilter === 'resolved' ? 'all' : 'resolved');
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
              label="Tìm khiếu nại"
              placeholder="Nội dung, người gửi hoặc mã đơn"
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
                sx={{ minWidth: 175 }}
              >
                <MenuItem value="all">Tất cả trạng thái</MenuItem>
                <MenuItem value="open">Mới mở (Open)</MenuItem>
                <MenuItem value="under_review">Đang xem xét (Under Review)</MenuItem>
                <MenuItem value="resolved">Đã giải quyết (Resolved)</MenuItem>
                <MenuItem value="closed">Đã đóng (Closed)</MenuItem>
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

        <TableContainer role="region" aria-label="Bảng khiếu nại" tabIndex={0}>
          <Table>
            <TableHead sx={ADMIN_TABLE_HEAD_SX}>
              <TableRow>
                <TableCell>Mã KN</TableCell>
                <TableCell>Người khiếu nại</TableCell>
                <TableCell>Sản phẩm tranh chấp</TableCell>
                <TableCell>Nội dung phản ánh</TableCell>
                <TableCell>Hướng giải quyết</TableCell>
                <TableCell align="center">Trạng thái</TableCell>
                <TableCell>Ngày tạo</TableCell>
                <TableCell align="right">Thao tác</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableSkeletonRows rows={5} columns={8} />
              ) : disputes.length === 0 ? (
                <EmptyStateRow
                  colSpan={8}
                  title="Không tìm thấy khiếu nại nào"
                  onReset={hasActiveFilters ? handleResetFilters : undefined}
                />
              ) : (
                disputes.map((d) => (
                  <TableRow key={d._id} sx={ADMIN_TABLE_ROW_SX}>
                    <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700, color: '#2563eb' }}>
                      #{String(d._id).slice(-8).toUpperCase()}
                    </TableCell>

                    <TableCell>
                      <Typography variant="body2" fontWeight={600} color="#0f172a">
                        {d.raisedBy?.fullname || d.raisedBy?.username || 'Người dùng'}
                      </Typography>
                      <Typography variant="caption" color="#64748b">
                        {d.raisedBy?.email || '—'}
                      </Typography>
                    </TableCell>

                    <TableCell sx={{ maxWidth: 200 }}>
                      <Typography variant="body2" fontWeight={600} color="#334155" noWrap>
                        {d.orderItemId?.productId?.title || 'Mặt hàng đơn hàng'}
                      </Typography>
                      <Typography variant="caption" color="#94a3b8" sx={{ fontFamily: 'monospace' }}>
                        Item: #{String(d.orderItemId?._id || '').slice(-6).toUpperCase()}
                      </Typography>
                    </TableCell>

                    <TableCell sx={{ maxWidth: 230 }}>
                      <Typography variant="body2" color="#1e293b" noWrap>
                        {d.description}
                      </Typography>
                    </TableCell>

                    <TableCell sx={{ maxWidth: 210 }}>
                      <Typography
                        variant="body2"
                        color={d.resolution ? '#047857' : '#94a3b8'}
                        noWrap
                      >
                        {d.resolution || 'Chưa có kết luận'}
                      </Typography>
                    </TableCell>

                    <TableCell align="center">
                      <StatusBadge status={d.status} />
                    </TableCell>

                    <TableCell sx={{ color: '#64748b', ...TABULAR_NUMS_SX }}>
                      {formatDateVN(d.createdAt)}
                    </TableCell>

                    <TableCell align="right">
                      <Tooltip title={isReadOnlyRole ? 'Xem chi tiết' : 'Phân xử khiếu nại'}>
                        <IconButton
                          size="small"
                          onClick={() => handleOpenModal(d)}
                          aria-label="Phân xử khiếu nại"
                        >
                          <EditNoteRoundedIcon fontSize="small" sx={{ color: '#2563eb' }} />
                        </IconButton>
                      </Tooltip>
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
            Hiển thị {disputes.length} trên tổng số {formatNumber(totalMatching)} khiếu nại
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

      {/* Proper MUI Dialog (z-index >= 1300, above AppBar & Drawer!) */}
      <Dialog
        open={Boolean(selected)}
        onClose={saving ? undefined : () => setSelected(null)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <form onSubmit={handleSaveDispute}>
          <DialogTitle sx={{ fontWeight: 800 }}>
            Hồ sơ Khiếu nại #{String(selected?._id || '').slice(-8).toUpperCase()}
          </DialogTitle>
          <DialogContent dividers sx={{ py: 2.5 }}>
            {selected && (
              <Stack spacing={2.25}>
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="#64748b" display="block">
                      Người gửi khiếu nại
                    </Typography>
                    <Typography variant="body2" fontWeight={700}>
                      {selected.raisedBy?.fullname || selected.raisedBy?.username || '—'}
                    </Typography>
                    <Typography variant="caption" color="#64748b">
                      {selected.raisedBy?.email}
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="#64748b" display="block">
                      Sản phẩm liên quan
                    </Typography>
                    <Typography variant="body2" fontWeight={700}>
                      {selected.orderItemId?.productId?.title || 'Mặt hàng đơn hàng'}
                    </Typography>
                    <Typography variant="caption" color="#64748b">
                      Ngày tạo: {formatDateVN(selected.createdAt, true)}
                    </Typography>
                  </Grid>
                </Grid>

                <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#fef2f2', border: '1px solid #fecdd3' }}>
                  <Typography variant="caption" fontWeight={700} color="#be123c" display="block" mb={0.5}>
                    Nội dung khiếu nại từ người dùng:
                  </Typography>
                  <Typography variant="body2" color="#881337">
                    “{selected.description}”
                  </Typography>
                </Box>

                <Divider />

                <TextField
                  select
                  label="Trạng thái xử lý"
                  fullWidth
                  size="small"
                  disabled={isReadOnlyRole}
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                >
                  <MenuItem value="open">Mới mở (Open)</MenuItem>
                  <MenuItem value="under_review">Đang xác minh (Under Review)</MenuItem>
                  <MenuItem value="resolved">Đã giải quyết (Resolved)</MenuItem>
                  <MenuItem value="closed">Đóng hồ sơ (Closed)</MenuItem>
                </TextField>

                <TextField
                  label="Biên bản phán quyết / Hướng giải quyết"
                  placeholder="Nhập phương án giải quyết (VD: Hoàn tiền 100%, đổi sản phẩm mới...)"
                  multiline
                  rows={3}
                  fullWidth
                  size="small"
                  disabled={isReadOnlyRole}
                  value={editResolution}
                  onChange={(e) => setEditResolution(e.target.value)}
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
                {saving ? 'Đang lưu...' : 'Lưu phán quyết'}
              </Button>
            )}
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
