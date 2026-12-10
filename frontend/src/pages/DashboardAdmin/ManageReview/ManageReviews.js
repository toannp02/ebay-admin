import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Box,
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
  Rating,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import SubdirectoryArrowRightRoundedIcon from '@mui/icons-material/SubdirectoryArrowRightRounded';
import FilterAltOffOutlinedIcon from '@mui/icons-material/FilterAltOffOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import adminReviewService from './AdminReviewService';
import {
  ADMIN_CARD_SX,
  ADMIN_FILTER_BAR_SX,
  ADMIN_FILTER_LAYOUT_PROPS,
  ADMIN_TABLE_HEAD_SX,
  ADMIN_TABLE_ROW_SX,
  TABULAR_NUMS_SX,
  PageHeader,
  StatusBadge,
  TableSkeletonRows,
  EmptyStateRow,
  ConfirmDialog,
  formatDateVN,
  formatNumber,
} from '../shared/AdminComponents';
import { toast } from 'react-toastify';

export default function ManageReviews() {
  const { handleSetDashboardTitle, isReadOnlyRole } = useOutletContext() || {};

  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalMatching, setTotalMatching] = useState(0);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (handleSetDashboardTitle) {
      handleSetDashboardTitle('Kiểm duyệt Đánh giá & Bình luận');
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

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 10,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (ratingFilter !== 'all') params.rating = ratingFilter;
      if (typeFilter !== 'all') params.type = typeFilter;

      const res = await adminReviewService.getReviews(params);
      if (res?.success) {
        setReviews(res.data || []);
        setTotalPages(res.totalPages || 1);
        setTotalMatching(res.total ?? res.count ?? 0);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi tải danh sách đánh giá');
    } finally {
      setLoading(false);
    }
  }, [currentPage, debouncedSearch, ratingFilter, typeFilter]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setRatingFilter('all');
    setTypeFilter('all');
    setCurrentPage(1);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await adminReviewService.deleteReview(deleteTarget._id);
      toast.success('Đã gỡ bỏ đánh giá thành công');
      setDeleteTarget(null);
      fetchReviews();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi xóa đánh giá');
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters =
    Boolean(debouncedSearch) || ratingFilter !== 'all' || typeFilter !== 'all';

  return (
    <Box>
      <PageHeader
        title="Kiểm duyệt Đánh giá & Phản hồi"
        subtitle="Giám sát chất lượng bình luận sản phẩm, lọc đánh giá tiêu cực hoặc spam vi phạm tiêu chuẩn cộng đồng"
        actions={
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshRoundedIcon />}
            onClick={fetchReviews}
            disabled={loading}
            sx={{ bgcolor: '#fff', borderColor: '#e2e8f0', color: '#334155', borderRadius: 2 }}
          >
            Làm mới
          </Button>
        }
      />

      <Paper elevation={0} sx={ADMIN_CARD_SX}>
        <Box sx={ADMIN_FILTER_BAR_SX}>
          <Stack {...ADMIN_FILTER_LAYOUT_PROPS}>
            <TextField
              size="small"
              label="Tìm đánh giá"
              placeholder="Nội dung, sản phẩm hoặc người viết"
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
                label="Phân loại"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setCurrentPage(1);
                }}
                sx={{ minWidth: 165 }}
              >
                <MenuItem value="all">Tất cả bình luận</MenuItem>
                <MenuItem value="review">Đánh giá của khách</MenuItem>
                <MenuItem value="reply">Phản hồi từ Người bán</MenuItem>
              </TextField>

              <TextField
                select
                size="small"
                label="Mức sao"
                value={ratingFilter}
                onChange={(e) => {
                  setRatingFilter(e.target.value);
                  setCurrentPage(1);
                }}
                sx={{ minWidth: 145 }}
              >
                <MenuItem value="all">Mọi mức sao</MenuItem>
                <MenuItem value="5">5 Sao (★★★★★)</MenuItem>
                <MenuItem value="4">4 Sao (★★★★)</MenuItem>
                <MenuItem value="3">3 Sao (★★★)</MenuItem>
                <MenuItem value="2">2 Sao (★★)</MenuItem>
                <MenuItem value="1">1 Sao (★)</MenuItem>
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

        <TableContainer role="region" aria-label="Bảng đánh giá" tabIndex={0}>
          <Table>
            <TableHead sx={ADMIN_TABLE_HEAD_SX}>
              <TableRow>
                <TableCell>Sản phẩm</TableCell>
                <TableCell>Người gửi</TableCell>
                <TableCell align="center">Đánh giá / Loại</TableCell>
                <TableCell>Nội dung bình luận</TableCell>
                <TableCell>Thời gian</TableCell>
                {!isReadOnlyRole && <TableCell align="right">Thao tác</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableSkeletonRows rows={5} columns={isReadOnlyRole ? 5 : 6} />
              ) : reviews.length === 0 ? (
                <EmptyStateRow
                  colSpan={isReadOnlyRole ? 5 : 6}
                  title="Không tìm thấy đánh giá nào"
                  onReset={hasActiveFilters ? handleResetFilters : undefined}
                />
              ) : (
                reviews.map((r) => {
                  const isReply = Boolean(r.parentId);
                  return (
                    <TableRow key={r._id} sx={ADMIN_TABLE_ROW_SX}>
                      <TableCell>
                        <Stack direction="row" spacing={1.25} alignItems="center">
                          <Avatar
                            variant="rounded"
                            src={r.product?.image || ''}
                            alt={r.product?.title}
                            sx={{ width: 40, height: 40, bgcolor: '#f1f5f9' }}
                          >
                            {(r.product?.title || 'P')[0]}
                          </Avatar>
                          <Typography
                            variant="body2"
                            fontWeight={700}
                            color="#0f172a"
                            noWrap
                            sx={{ maxWidth: 220 }}
                          >
                            {r.product?.title || 'Sản phẩm'}
                          </Typography>
                        </Stack>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" fontWeight={600} color="#0f172a">
                          @{r.reviewer?.username || 'Ẩn danh'}
                        </Typography>
                        {r.reviewer?.email && (
                          <Typography variant="caption" color="#64748b">
                            {r.reviewer.email}
                          </Typography>
                        )}
                      </TableCell>

                      <TableCell align="center">
                        {isReply ? (
                          <Stack
                            direction="row"
                            spacing={0.5}
                            alignItems="center"
                            justifyContent="center"
                          >
                            <SubdirectoryArrowRightRoundedIcon
                              fontSize="small"
                              sx={{ color: '#6d28d9' }}
                            />
                            <StatusBadge
                              customTone="purple"
                              customLabel="Phản hồi Seller"
                              showDot={false}
                            />
                          </Stack>
                        ) : (
                          <Rating value={Number(r.rating || 0)} readOnly size="small" />
                        )}
                      </TableCell>

                      <TableCell sx={{ maxWidth: 340 }}>
                        <Typography variant="body2" color="#1e293b">
                          {r.comment}
                        </Typography>
                      </TableCell>

                      <TableCell sx={{ color: '#64748b', ...TABULAR_NUMS_SX }}>
                        {formatDateVN(r.createdAt, true)}
                      </TableCell>

                      {!isReadOnlyRole && (
                        <TableCell align="right">
                          <Tooltip title="Xóa đánh giá vi phạm">
                            <IconButton
                              size="small"
                              onClick={() => setDeleteTarget(r)}
                              aria-label="Xóa đánh giá"
                            >
                              <DeleteOutlineRoundedIcon
                                fontSize="small"
                                sx={{ color: '#ef4444' }}
                              />
                            </IconButton>
                          </Tooltip>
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
            Hiển thị {reviews.length} trên tổng số {formatNumber(totalMatching)} đánh giá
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Gỡ bỏ đánh giá / bình luận"
        description={`Bạn có chắc chắn muốn xóa bình luận "${deleteTarget?.comment || ''}" của @${deleteTarget?.reviewer?.username || ''}? Các phản hồi con (nếu có) cũng sẽ được dọn sạch.`}
        confirmLabel="Xóa bình luận"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </Box>
  );
}
