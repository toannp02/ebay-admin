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
  FormControlLabel,
  Switch,
  Divider,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import PersonAddAlt1RoundedIcon from '@mui/icons-material/PersonAddAlt1Rounded';
import PeopleAltRoundedIcon from '@mui/icons-material/PeopleAltRounded';
import ShoppingBagRoundedIcon from '@mui/icons-material/ShoppingBagRounded';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import LockPersonRoundedIcon from '@mui/icons-material/LockPersonRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import LockOpenRoundedIcon from '@mui/icons-material/LockOpenRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CancelRoundedIcon from '@mui/icons-material/CancelRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import FilterAltOffOutlinedIcon from '@mui/icons-material/FilterAltOffOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import adminApi from '../../../services/adminApi';
import { ROLES } from '../../../utils/roles';
import UpdateUser from './UpdateUser';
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

export default function ManageUser() {
  const { handleSetDashboardTitle, userRole, isReadOnlyRole } = useOutletContext() || {};
  const isSuperAdmin = userRole === ROLES.ADMIN;

  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    buyers: 0,
    sellers: 0,
    staff: 0,
    locked: 0,
    pending: 0,
  });
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalMatching, setTotalMatching] = useState(0);

  // Filters
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [actionFilter, setActionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [includeStaff, setIncludeStaff] = useState(false);

  // Modals
  const [editingUser, setEditingUser] = useState(null);
  const [detailUser, setDetailUser] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [lockTarget, setLockTarget] = useState(null);
  const [lockReason, setLockReason] = useState('');
  const [lockSaving, setLockSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Create Staff Modal
  const [createStaffOpen, setCreateStaffOpen] = useState(false);
  const [staffForm, setStaffForm] = useState({
    username: '',
    fullname: '',
    email: '',
    password: '',
    role: 'support',
  });
  const [creatingStaff, setCreatingStaff] = useState(false);

  useEffect(() => {
    if (handleSetDashboardTitle) {
      handleSetDashboardTitle('Quản lý Người dùng & Nhân sự');
    }
  }, [handleSetDashboardTitle]);

  // Debounce search cleanly without double-fetching on mount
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

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 10,
        includeStaff: includeStaff ? 'true' : 'false',
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (roleFilter !== 'all') params.role = roleFilter;
      if (actionFilter !== 'all') params.action = actionFilter;
      if (statusFilter !== 'all') params.accountStatus = statusFilter;

      const res = await adminApi.getUsers(params);
      if (res.data?.success) {
        setUsers(res.data.data || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalMatching(res.data.total || 0);
        if (res.data.stats) setStats(res.data.stats);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể tải danh sách người dùng');
    } finally {
      setLoading(false);
    }
  }, [currentPage, debouncedSearch, roleFilter, actionFilter, statusFilter, includeStaff]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setRoleFilter('all');
    setActionFilter('all');
    setStatusFilter('all');
    setCurrentPage(1);
  };

  const handleViewDetails = async (u) => {
    try {
      setDetailUser(u);
      setDetailLoading(true);
      const res = await adminApi.getUserDetails(u._id);
      if (res.data?.success) {
        setDetailUser(res.data.data);
      }
    } catch (err) {
      toast.error('Không thể tải chi tiết người dùng');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleConfirmLockToggle = async () => {
    if (!lockTarget) return;
    const nextAction = lockTarget.action === 'lock' ? 'unlock' : 'lock';
    try {
      setLockSaving(true);
      const res = await adminApi.updateUser(lockTarget._id, {
        action: nextAction,
        lockReason: nextAction === 'lock' ? lockReason || 'Vi phạm quy định sàn' : '',
      });
      if (res.data?.success) {
        toast.success(
          nextAction === 'lock'
            ? `Đã khóa tài khoản @${lockTarget.username}`
            : `Đã mở khóa tài khoản @${lockTarget.username}`
        );
        setLockTarget(null);
        setLockReason('');
        fetchUsers();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể cập nhật trạng thái khóa');
    } finally {
      setLockSaving(false);
    }
  };

  const handleApproveReject = async (user, approved) => {
    try {
      const res = await adminApi.approveUser(user._id, {
        approved,
        rejectionReason: approved ? '' : 'Hồ sơ chưa đáp ứng điều kiện xét duyệt',
      });
      if (res.data?.success) {
        toast.success(res.data.message);
        fetchUsers();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi xét duyệt tài khoản');
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await adminApi.deleteUser(deleteTarget._id);
      if (res.data?.success) {
        toast.success(`Đã xóa người dùng @${deleteTarget.username}`);
        setDeleteTarget(null);
        fetchUsers();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể xóa người dùng');
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    if (!staffForm.username.trim() || !staffForm.email.trim() || !staffForm.password) {
      toast.warning('Vui lòng nhập đầy đủ Username, Email và Mật khẩu');
      return;
    }
    try {
      setCreatingStaff(true);
      const res = await adminApi.createAdminUser(staffForm);
      if (res.data?.success) {
        toast.success(res.data.message || 'Đã tạo tài khoản nhân sự mới');
        setCreateStaffOpen(false);
        setStaffForm({
          username: '',
          fullname: '',
          email: '',
          password: '',
          role: 'support',
        });
        setIncludeStaff(true);
        fetchUsers();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi tạo tài khoản nhân sự');
    } finally {
      setCreatingStaff(false);
    }
  };

  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    roleFilter !== 'all' ||
    actionFilter !== 'all' ||
    statusFilter !== 'all';

  return (
    <Box>
      <PageHeader
        title="Quản lý Người dùng & Nhân sự"
        subtitle="Kiểm soát tài khoản người mua, người bán, phê duyệt hồ sơ và phân quyền vận hành"
        actions={
          <>
            <Button
              variant="outlined"
              size="small"
              startIcon={<RefreshRoundedIcon />}
              onClick={fetchUsers}
              disabled={loading}
              sx={{ bgcolor: '#fff', borderColor: '#e2e8f0', color: '#334155', borderRadius: 2 }}
            >
              Làm mới
            </Button>
            {isSuperAdmin && !isReadOnlyRole && (
              <Button
                variant="contained"
                size="small"
                startIcon={<PersonAddAlt1RoundedIcon />}
                onClick={() => setCreateStaffOpen(true)}
                sx={{ borderRadius: 2, px: 2 }}
              >
                Thêm Nhân sự Quản trị
              </Button>
            )}
          </>
        }
      />

      {/* Database-wide KPI Cards */}
      <Grid container spacing={{ xs: 1.5, sm: 2 }} sx={{ mb: 3 }}>
        <Grid item xs={6} lg={3}>
          <StatCard
            title="Tổng thành viên"
            value={formatNumber(stats.total)}
            subtitle={`${formatNumber(stats.newUsers || 0)} tài khoản mới trong 14 ngày`}
            icon={<PeopleAltRoundedIcon />}
            tone="info"
            active={roleFilter === 'all' && actionFilter === 'all'}
            onClick={handleResetFilters}
          />
        </Grid>
        <Grid item xs={6} lg={3}>
          <StatCard
            title="Người mua"
            value={formatNumber(stats.buyers)}
            icon={<ShoppingBagRoundedIcon />}
            tone="success"
            active={roleFilter === 'buyer'}
            onClick={() => {
              setRoleFilter(roleFilter === 'buyer' ? 'all' : 'buyer');
              setCurrentPage(1);
            }}
          />
        </Grid>
        <Grid item xs={6} lg={3}>
          <StatCard
            title="Người bán"
            value={formatNumber(stats.sellers)}
            icon={<StorefrontRoundedIcon />}
            tone="purple"
            active={roleFilter === 'seller'}
            onClick={() => {
              setRoleFilter(roleFilter === 'seller' ? 'all' : 'seller');
              setCurrentPage(1);
            }}
          />
        </Grid>
        <Grid item xs={6} lg={3}>
          <StatCard
            title="Đang khóa / Chờ duyệt"
            value={`${formatNumber(stats.locked)} / ${formatNumber(stats.pending)}`}
            subtitle={`Nhân sự quản trị: ${formatNumber(stats.staff)} tài khoản`}
            icon={<LockPersonRoundedIcon />}
            tone={stats.locked > 0 || stats.pending > 0 ? 'danger' : 'neutral'}
            active={actionFilter === 'lock'}
            onClick={() => {
              setActionFilter(actionFilter === 'lock' ? 'all' : 'lock');
              setCurrentPage(1);
            }}
          />
        </Grid>
      </Grid>

      {/* Filter Bar & Table Card */}
      <Paper elevation={0} sx={ADMIN_CARD_SX}>
        <Box sx={ADMIN_FILTER_BAR_SX}>
          <Stack {...ADMIN_FILTER_LAYOUT_PROPS}>
            <TextField
              size="small"
              label="Tìm người dùng"
              placeholder="Tên, email hoặc ID"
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
                label="Vai trò"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setCurrentPage(1);
                }}
                sx={{ minWidth: 145 }}
              >
                <MenuItem value="all">Tất cả vai trò</MenuItem>
                <MenuItem value="buyer">Người mua</MenuItem>
                <MenuItem value="seller">Người bán</MenuItem>
                {includeStaff && <MenuItem value="support">CSKH (Support)</MenuItem>}
                {includeStaff && <MenuItem value="finance">Tài chính (Finance)</MenuItem>}
                {includeStaff && <MenuItem value="monitor">Giám sát (Monitor)</MenuItem>}
                {includeStaff && <MenuItem value="admin">Admin</MenuItem>}
              </TextField>

              <TextField
                select
                size="small"
                label="Trạng thái"
                value={actionFilter}
                onChange={(e) => {
                  setActionFilter(e.target.value);
                  setCurrentPage(1);
                }}
                sx={{ minWidth: 145 }}
              >
                <MenuItem value="all">Mọi trạng thái</MenuItem>
                <MenuItem value="unlock">Đang hoạt động</MenuItem>
                <MenuItem value="lock">Đã khóa</MenuItem>
              </TextField>

              <TextField
                select
                size="small"
                label="Xét duyệt"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                sx={{ minWidth: 140 }}
              >
                <MenuItem value="all">Tất cả hồ sơ</MenuItem>
                <MenuItem value="approved">Đã duyệt</MenuItem>
                <MenuItem value="pending">Chờ duyệt</MenuItem>
                <MenuItem value="rejected">Từ chối</MenuItem>
              </TextField>

              <FormControlLabel
                control={
                  <Switch
                    size="small"
                    checked={includeStaff}
                    onChange={(e) => {
                      setIncludeStaff(e.target.checked);
                      setCurrentPage(1);
                    }}
                  />
                }
                label={
                  <Typography variant="caption" fontWeight={600} color="#475569">
                    Hiện nhân sự
                  </Typography>
                }
                sx={{ ml: 0.5 }}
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

        <TableContainer role="region" aria-label="Bảng người dùng" tabIndex={0}>
          <Table>
            <TableHead sx={ADMIN_TABLE_HEAD_SX}>
              <TableRow>
                <TableCell sx={{ minWidth: 176 }}>Thành viên</TableCell>
                <TableCell>Email liên hệ</TableCell>
                <TableCell align="center">Vai trò</TableCell>
                <TableCell align="center">Truy cập</TableCell>
                <TableCell align="center">Xét duyệt</TableCell>
                <TableCell>Ngày tham gia</TableCell>
                <TableCell align="right">Thao tác</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableSkeletonRows rows={6} columns={7} />
              ) : users.length === 0 ? (
                <EmptyStateRow
                  colSpan={7}
                  title="Không tìm thấy người dùng nào"
                  onReset={hasActiveFilters ? handleResetFilters : undefined}
                />
              ) : (
                users.map((u) => {
                  const effAccountStatus = u.accountStatus || 'approved';
                  return (
                    <TableRow key={u._id} sx={ADMIN_TABLE_ROW_SX}>
                      <TableCell>
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Avatar
                            src={u.avatarURL || ''}
                            alt={u.fullname || u.username}
                            sx={{
                              width: 38,
                              height: 38,
                              bgcolor: '#e0e7ff',
                              color: '#3730a3',
                              fontWeight: 700,
                              fontSize: '0.88rem',
                            }}
                          >
                            {(u.fullname || u.username || 'U')[0]?.toUpperCase()}
                          </Avatar>
                          <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                            <Typography variant="body2" fontWeight={700} color="#0f172a">
                              {u.fullname || u.username}
                            </Typography>
                            <Typography variant="caption" color="#64748b">
                              @{u.username}
                            </Typography>
                          </Box>
                        </Stack>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" color="#334155">
                          {u.email}
                        </Typography>
                      </TableCell>

                      <TableCell align="center">
                        <StatusBadge status={u.role} showDot={false} />
                      </TableCell>

                      <TableCell align="center">
                        <StatusBadge status={u.action || 'unlock'} />
                      </TableCell>

                      <TableCell align="center">
                        <StatusBadge status={effAccountStatus} />
                      </TableCell>

                      <TableCell sx={{ color: '#64748b', ...TABULAR_NUMS_SX }}>
                        {formatDateVN(u.createdAt)}
                      </TableCell>

                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          <Tooltip title="Xem chi tiết">
                            <IconButton
                              size="small"
                              onClick={() => handleViewDetails(u)}
                              aria-label="Xem chi tiết người dùng"
                            >
                              <VisibilityRoundedIcon fontSize="small" sx={{ color: '#475569' }} />
                            </IconButton>
                          </Tooltip>

                          {!isReadOnlyRole && (
                            <>
                              <Tooltip title="Chỉnh sửa">
                                <IconButton
                                  size="small"
                                  onClick={() => setEditingUser(u)}
                                  aria-label="Chỉnh sửa người dùng"
                                >
                                  <EditRoundedIcon fontSize="small" sx={{ color: '#2563eb' }} />
                                </IconButton>
                              </Tooltip>

                              {effAccountStatus === 'pending' && (
                                <>
                                  <Tooltip title="Duyệt tài khoản">
                                    <IconButton
                                      size="small"
                                      onClick={() => handleApproveReject(u, true)}
                                      aria-label="Duyệt tài khoản"
                                    >
                                      <CheckCircleRoundedIcon
                                        fontSize="small"
                                        sx={{ color: '#059669' }}
                                      />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="Từ chối tài khoản">
                                    <IconButton
                                      size="small"
                                      onClick={() => handleApproveReject(u, false)}
                                      aria-label="Từ chối tài khoản"
                                    >
                                      <CancelRoundedIcon
                                        fontSize="small"
                                        sx={{ color: '#d97706' }}
                                      />
                                    </IconButton>
                                  </Tooltip>
                                </>
                              )}

                              <Tooltip
                                title={
                                  u.action === 'lock' ? 'Mở khóa tài khoản' : 'Khóa tài khoản'
                                }
                              >
                                <IconButton
                                  size="small"
                                  onClick={() => {
                                    setLockTarget(u);
                                    setLockReason(u.lockReason || '');
                                  }}
                                  aria-label="Khóa hoặc mở khóa tài khoản"
                                >
                                  {u.action === 'lock' ? (
                                    <LockOpenRoundedIcon
                                      fontSize="small"
                                      sx={{ color: '#059669' }}
                                    />
                                  ) : (
                                    <LockRoundedIcon fontSize="small" sx={{ color: '#e11d48' }} />
                                  )}
                                </IconButton>
                              </Tooltip>

                              {isSuperAdmin && (
                                <Tooltip title="Xóa tài khoản">
                                  <IconButton
                                    size="small"
                                    onClick={() => setDeleteTarget(u)}
                                    aria-label="Xóa người dùng"
                                  >
                                    <DeleteOutlineRoundedIcon
                                      fontSize="small"
                                      sx={{ color: '#ef4444' }}
                                    />
                                  </IconButton>
                                </Tooltip>
                              )}
                            </>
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

        {/* Pagination Footer */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems="center"
          spacing={1.5}
          sx={{ px: 3, py: 2, borderTop: '1px solid #e2e8f0', bgcolor: '#fcfcfd' }}
        >
          <Typography variant="caption" color="#64748b" sx={TABULAR_NUMS_SX}>
            Hiển thị {users.length} trên tổng số {formatNumber(totalMatching)} kết quả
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

      {/* Edit User Dialog */}
      <UpdateUser
        open={Boolean(editingUser)}
        user={editingUser}
        canAssignStaffRoles={isSuperAdmin}
        onClose={() => setEditingUser(null)}
        onUpdated={fetchUsers}
      />

      {/* User Detail Dialog */}
      <Dialog
        open={Boolean(detailUser)}
        onClose={() => setDetailUser(null)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>Hồ sơ chi tiết người dùng</DialogTitle>
        <DialogContent dividers>
          {detailUser && (
            <Stack spacing={2}>
              <Stack direction="row" spacing={2} alignItems="center">
                <Avatar
                  src={detailUser.avatarURL || ''}
                  sx={{ width: 56, height: 56, bgcolor: '#2563eb', fontWeight: 700 }}
                >
                  {(detailUser.fullname || detailUser.username || 'U')[0]?.toUpperCase()}
                </Avatar>
                <Box>
                  <Typography variant="h6" fontWeight={700}>
                    {detailUser.fullname || detailUser.username}
                  </Typography>
                  <Typography variant="body2" color="#64748b">
                    @{detailUser.username} • {detailUser.email}
                  </Typography>
                </Box>
              </Stack>

              <Divider />

              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="#64748b" display="block">
                    Vai trò
                  </Typography>
                  <StatusBadge status={detailUser.role} showDot={false} />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="#64748b" display="block">
                    Trạng thái truy cập
                  </Typography>
                  <StatusBadge status={detailUser.action || 'unlock'} />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="#64748b" display="block">
                    Trạng thái xét duyệt
                  </Typography>
                  <StatusBadge status={detailUser.accountStatus || 'approved'} />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="#64748b" display="block">
                    Ngày tạo tài khoản
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {formatDateVN(detailUser.createdAt, true)}
                  </Typography>
                </Grid>
                {!detailLoading && detailUser.ordersCount !== undefined && (
                  <Grid item xs={6}>
                    <Typography variant="caption" color="#64748b" display="block">
                      Tổng số đơn đã mua
                    </Typography>
                    <Typography variant="body2" fontWeight={700} sx={TABULAR_NUMS_SX}>
                      {detailUser.ordersCount} đơn hàng
                    </Typography>
                  </Grid>
                )}
                {!detailLoading && detailUser.store && (
                  <Grid item xs={6}>
                    <Typography variant="caption" color="#64748b" display="block">
                      Cửa hàng sở hữu
                    </Typography>
                    <Typography variant="body2" fontWeight={700}>
                      {detailUser.store.storeName} ({detailUser.store.status})
                    </Typography>
                  </Grid>
                )}
              </Grid>

              {detailUser.action === 'lock' && detailUser.lockReason && (
                <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#fef2f2', border: '1px solid #fecdd3' }}>
                  <Typography variant="caption" fontWeight={700} color="#be123c" display="block">
                    Lý do khóa tài khoản:
                  </Typography>
                  <Typography variant="body2" color="#881337">
                    {detailUser.lockReason}
                  </Typography>
                </Box>
              )}
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setDetailUser(null)} variant="contained" sx={{ borderRadius: 2 }}>
            Đóng
          </Button>
        </DialogActions>
      </Dialog>

      {/* Lock / Unlock Dialog */}
      <Dialog
        open={Boolean(lockTarget)}
        onClose={lockSaving ? undefined : () => setLockTarget(null)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          {lockTarget?.action === 'lock' ? 'Mở khóa tài khoản' : 'Khóa tài khoản người dùng'}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="#475569" mb={2}>
            {lockTarget?.action === 'lock'
              ? `Bạn có chắc chắn muốn mở khóa cho tài khoản @${lockTarget?.username}?`
              : `Khóa tài khoản @${lockTarget?.username} sẽ chặn đăng nhập (và tạm ngưng cửa hàng nếu là Seller).`}
          </Typography>
          {lockTarget?.action !== 'lock' && (
            <TextField
              label="Lý do khóa tài khoản"
              placeholder="Ví dụ: Vi phạm chính sách giao dịch..."
              value={lockReason}
              onChange={(e) => setLockReason(e.target.value)}
              fullWidth
              multiline
              rows={2}
              size="small"
            />
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setLockTarget(null)}
            disabled={lockSaving}
            variant="outlined"
            color="inherit"
            sx={{ borderRadius: 2 }}
          >
            Hủy
          </Button>
          <Button
            onClick={handleConfirmLockToggle}
            disabled={lockSaving}
            variant="contained"
            color={lockTarget?.action === 'lock' ? 'success' : 'error'}
            sx={{ borderRadius: 2 }}
          >
            {lockSaving
              ? 'Đang xử lý...'
              : lockTarget?.action === 'lock'
              ? 'Xác nhận Mở khóa'
              : 'Xác nhận Khóa'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa vĩnh viễn người dùng"
        description={`Bạn có chắc chắn muốn xóa tài khoản @${deleteTarget?.username} (${deleteTarget?.email})? Hành động này không thể hoàn tác.`}
        confirmLabel="Xóa người dùng"
        loading={deleting}
        onConfirm={handleDeleteUser}
        onClose={() => setDeleteTarget(null)}
      />

      {/* Create Admin Staff Modal */}
      <Dialog
        open={createStaffOpen}
        onClose={creatingStaff ? undefined : () => setCreateStaffOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <form onSubmit={handleCreateStaff}>
          <DialogTitle sx={{ fontWeight: 800 }}>
            Tạo tài khoản Nhân sự Quản trị
            <Typography variant="body2" color="#64748b">
              Cấp quyền vận hành chuyên trách (CSKH, Tài chính, Giám sát hoặc Admin)
            </Typography>
          </DialogTitle>
          <DialogContent dividers sx={{ py: 2.5 }}>
            <Stack spacing={2}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="Username"
                  required
                  size="small"
                  fullWidth
                  value={staffForm.username}
                  onChange={(e) => setStaffForm({ ...staffForm, username: e.target.value })}
                />
                <TextField
                  label="Họ và tên"
                  size="small"
                  fullWidth
                  value={staffForm.fullname}
                  onChange={(e) => setStaffForm({ ...staffForm, fullname: e.target.value })}
                />
              </Stack>
              <TextField
                label="Email công việc"
                type="email"
                required
                size="small"
                fullWidth
                value={staffForm.email}
                onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
              />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="Mật khẩu khởi tạo (>= 6 ký tự)"
                  type="password"
                  required
                  size="small"
                  fullWidth
                  value={staffForm.password}
                  onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                />
                <TextField
                  select
                  label="Vai trò phân quyền"
                  size="small"
                  fullWidth
                  value={staffForm.role}
                  onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
                >
                  <MenuItem value="support">CSKH (Support)</MenuItem>
                  <MenuItem value="finance">Tài chính (Finance)</MenuItem>
                  <MenuItem value="monitor">Giám sát (Monitor - Chỉ xem)</MenuItem>
                  <MenuItem value="admin">Quản trị toàn quyền (Admin)</MenuItem>
                </TextField>
              </Stack>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button
              onClick={() => setCreateStaffOpen(false)}
              disabled={creatingStaff}
              variant="outlined"
              color="inherit"
              sx={{ borderRadius: 2 }}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={creatingStaff}
              variant="contained"
              sx={{ borderRadius: 2, px: 3 }}
            >
              {creatingStaff ? 'Đang tạo...' : 'Tạo tài khoản'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
