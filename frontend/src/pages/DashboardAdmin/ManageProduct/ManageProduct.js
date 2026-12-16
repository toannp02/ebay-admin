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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Rating,
  Divider,
  CircularProgress,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import CategoryRoundedIcon from '@mui/icons-material/CategoryRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import RateReviewRoundedIcon from '@mui/icons-material/RateReviewRounded';
import VisibilityOffRoundedIcon from '@mui/icons-material/VisibilityOffRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import FilterAltOffOutlinedIcon from '@mui/icons-material/FilterAltOffOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SubdirectoryArrowRightRoundedIcon from '@mui/icons-material/SubdirectoryArrowRightRounded';
import adminApi from '../../../services/adminApi';
import UpdateProduct from './UpdateProduct';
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
  formatCurrencyUSD,
  formatDateVN,
  formatNumber,
} from '../shared/AdminComponents';
import { toast } from 'react-toastify';

export default function ManageProduct() {
  const { handleSetDashboardTitle, isReadOnlyRole } = useOutletContext() || {};

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalMatching, setTotalMatching] = useState(0);

  // Filters
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals
  const [editingProduct, setEditingProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Product Reviews Modal
  const [reviewsProduct, setReviewsProduct] = useState(null);
  const [productReviews, setProductReviews] = useState([]);
  const [reviewsMeta, setReviewsMeta] = useState({ averageRating: '0.0', totalReviews: 0 });
  const [reviewsLoading, setReviewsLoading] = useState(false);

  // Category Manager Modal
  const [catDialogOpen, setCatDialogOpen] = useState(false);
  const [catList, setCatList] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [editingCatId, setEditingCatId] = useState(null);
  const [editingCatName, setEditingCatName] = useState('');
  const [editingCatDesc, setEditingCatDesc] = useState('');

  useEffect(() => {
    if (handleSetDashboardTitle) {
      handleSetDashboardTitle('Quản lý Sản phẩm & Danh mục');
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

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 10,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (categoryFilter !== 'all') params.categoryId = categoryFilter;
      if (statusFilter !== 'all') params.status = statusFilter;

      const res = await adminApi.getProducts(params);
      if (res.data?.success) {
        setProducts(res.data.data || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalMatching(res.data.total ?? res.data.count ?? 0);
        if (res.data.categories) {
          setCategories(res.data.categories);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi tải danh sách sản phẩm');
    } finally {
      setLoading(false);
    }
  }, [currentPage, debouncedSearch, categoryFilter, statusFilter]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategoryFilter('all');
    setStatusFilter('all');
    setCurrentPage(1);
  };

  const handleToggleVisibility = async (product) => {
    const nextHidden = product.status !== 'hidden';
    try {
      const res = await adminApi.updateProduct(product._id, {
        status: nextHidden ? 'hidden' : 'available',
      });
      if (res.data?.success) {
        toast.success(
          nextHidden
            ? `Đã tạm ẩn "${product.title}" khỏi sàn`
            : `Đã mở hiển thị lại "${product.title}"`
        );
        fetchProducts();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể đổi trạng thái sản phẩm');
    }
  };

  const handleDeleteProduct = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await adminApi.deleteProduct(deleteTarget._id);
      if (res.data?.success) {
        toast.success(`Đã xóa sản phẩm "${deleteTarget.title}"`);
        setDeleteTarget(null);
        fetchProducts();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi xóa sản phẩm');
    } finally {
      setDeleting(false);
    }
  };

  // --- Product Reviews Modal ---
  const openReviewsModal = async (product) => {
    setReviewsProduct(product);
    setReviewsLoading(true);
    try {
      const res = await adminApi.getProductReviews(product._id);
      if (res.data?.success) {
        setProductReviews(res.data.data || []);
        setReviewsMeta({
          averageRating: res.data.averageRating || '0.0',
          totalReviews: res.data.totalReviews || 0,
        });
      }
    } catch (err) {
      toast.error('Không thể tải danh sách đánh giá của sản phẩm');
    } finally {
      setReviewsLoading(false);
    }
  };

  const handleDeleteReviewInModal = async (reviewId) => {
    try {
      await adminApi.deleteReview(reviewId);
      toast.success('Đã xóa đánh giá vi phạm');
      if (reviewsProduct) {
        openReviewsModal(reviewsProduct);
      }
      fetchProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể xóa đánh giá');
    }
  };

  // --- Category Management Modal ---
  const loadCategoriesManager = async () => {
    try {
      setCatLoading(true);
      const res = await adminApi.getCategories();
      if (res.data?.success) {
        setCatList(res.data.data || []);
      }
    } catch (err) {
      toast.error('Không thể tải danh sách danh mục');
    } finally {
      setCatLoading(false);
    }
  };

  const handleOpenCategories = () => {
    setCatDialogOpen(true);
    loadCategoriesManager();
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      const res = await adminApi.createCategory({
        name: newCatName.trim(),
        description: newCatDesc.trim(),
      });
      if (res.data?.success) {
        toast.success('Đã thêm danh mục mới');
        setNewCatName('');
        setNewCatDesc('');
        loadCategoriesManager();
        fetchProducts();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể tạo danh mục');
    }
  };

  const handleUpdateCategory = async (catId) => {
    if (!editingCatName.trim()) return;
    try {
      const res = await adminApi.updateCategory(catId, {
        name: editingCatName.trim(),
        description: editingCatDesc.trim(),
      });
      if (res.data?.success) {
        toast.success('Đã cập nhật danh mục');
        setEditingCatId(null);
        loadCategoriesManager();
        fetchProducts();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi cập nhật danh mục');
    }
  };

  const handleDeleteCategory = async (catId) => {
    try {
      const res = await adminApi.deleteCategory(catId);
      if (res.data?.success) {
        toast.success('Đã xóa danh mục');
        loadCategoriesManager();
        fetchProducts();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể xóa danh mục này');
    }
  };

  const hasActiveFilters =
    Boolean(debouncedSearch) || categoryFilter !== 'all' || statusFilter !== 'all';

  return (
    <Box>
      <PageHeader
        title="Quản lý Sản phẩm & Danh mục"
        subtitle="Kiểm soát thông tin hàng hóa, tồn kho, trạng thái hiển thị và nhóm ngành hàng"
        actions={
          <>
            <Button
              variant="outlined"
              size="small"
              startIcon={<RefreshRoundedIcon />}
              onClick={fetchProducts}
              disabled={loading}
              sx={{ bgcolor: '#fff', borderColor: '#e2e8f0', color: '#334155', borderRadius: 2 }}
            >
              Làm mới
            </Button>
            <Button
              variant="contained"
              size="small"
              startIcon={<CategoryRoundedIcon />}
              onClick={handleOpenCategories}
              sx={{ borderRadius: 2, px: 2 }}
            >
              Quản lý Danh mục ({categories.length})
            </Button>
          </>
        }
      />

      <Paper elevation={0} sx={ADMIN_CARD_SX}>
        <Box sx={ADMIN_FILTER_BAR_SX}>
          <Stack {...ADMIN_FILTER_LAYOUT_PROPS}>
            <TextField
              size="small"
              label="Tìm sản phẩm"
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

            <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap alignItems="center">
              <TextField
                select
                size="small"
                label="Danh mục"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setCurrentPage(1);
                }}
                sx={{ minWidth: 165 }}
              >
                <MenuItem value="all">Tất cả danh mục</MenuItem>
                {categories.map((c) => (
                  <MenuItem key={c._id} value={c._id}>
                    {c.name}
                  </MenuItem>
                ))}
              </TextField>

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
                <MenuItem value="available">Đang bán</MenuItem>
                <MenuItem value="out_of_stock">Hết hàng</MenuItem>
                <MenuItem value="pending">Chờ duyệt</MenuItem>
                <MenuItem value="hidden">Đã tạm ẩn</MenuItem>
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

        <TableContainer role="region" aria-label="Bảng sản phẩm" tabIndex={0}>
          <Table>
            <TableHead sx={ADMIN_TABLE_HEAD_SX}>
              <TableRow>
                <TableCell>Sản phẩm</TableCell>
                <TableCell>Danh mục & Shop</TableCell>
                <TableCell align="right">Giá niêm yết</TableCell>
                <TableCell align="right">Tồn kho</TableCell>
                <TableCell align="center">Đánh giá</TableCell>
                <TableCell align="center">Trạng thái</TableCell>
                <TableCell align="right">Thao tác</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableSkeletonRows rows={6} columns={7} />
              ) : products.length === 0 ? (
                <EmptyStateRow
                  colSpan={7}
                  title="Không tìm thấy sản phẩm nào"
                  onReset={hasActiveFilters ? handleResetFilters : undefined}
                />
              ) : (
                products.map((prod) => (
                  <TableRow key={prod._id} sx={ADMIN_TABLE_ROW_SX}>
                    <TableCell>
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Avatar
                          variant="rounded"
                          src={prod.image || ''}
                          alt={prod.title}
                          sx={{
                            width: 48,
                            height: 48,
                            bgcolor: '#f1f5f9',
                            border: '1px solid #e2e8f0',
                          }}
                        >
                          {(prod.title || 'P')[0]}
                        </Avatar>
                        <Box sx={{ maxWidth: 270 }}>
                          <Typography variant="body2" fontWeight={700} color="#0f172a" noWrap>
                            {prod.title}
                          </Typography>
                          <Typography variant="caption" color="#64748b" noWrap display="block">
                            {prod.description || '—'}
                          </Typography>
                        </Box>
                      </Stack>
                    </TableCell>

                    <TableCell>
                      <Typography variant="body2" fontWeight={600} color="#334155">
                        {prod.categoryId?.name || 'Chưa phân loại'}
                      </Typography>
                      <Typography variant="caption" color="#64748b">
                        {prod.storeName || `@${prod.sellerId?.username || 'N/A'}`}
                      </Typography>
                    </TableCell>

                    <TableCell align="right" sx={{ fontWeight: 800, color: '#0f172a', ...TABULAR_NUMS_SX }}>
                      {formatCurrencyUSD(prod.price)}
                    </TableCell>

                    <TableCell align="right" sx={TABULAR_NUMS_SX}>
                      <Typography
                        variant="body2"
                        fontWeight={700}
                        color={
                          prod.inventoryQuantity === 0
                            ? '#be123c'
                            : prod.inventoryQuantity < 20
                            ? '#b45309'
                            : '#047857'
                        }
                      >
                        {formatNumber(prod.inventoryQuantity ?? 0)}
                      </Typography>
                    </TableCell>

                    <TableCell align="center">
                      <Stack
                        direction="row"
                        spacing={0.5}
                        alignItems="center"
                        justifyContent="center"
                        onClick={() => openReviewsModal(prod)}
                        sx={{ cursor: 'pointer', '&:hover': { opacity: 0.8 } }}
                      >
                        <Rating
                          value={Number(prod.averageRating || 0)}
                          precision={0.5}
                          readOnly
                          size="small"
                        />
                        <Typography variant="caption" color="#2563eb" fontWeight={600} sx={TABULAR_NUMS_SX}>
                          ({prod.totalReviews || 0})
                        </Typography>
                      </Stack>
                    </TableCell>

                    <TableCell align="center">
                      <Stack spacing={0.5} alignItems="center">
                        <StatusBadge status={prod.status || 'available'} />
                        {prod.isAuction === false && prod.status !== 'hidden' && (
                          <Typography variant="caption" color="#64748b">
                            Chưa lên trang chủ
                          </Typography>
                        )}
                      </Stack>
                    </TableCell>

                    <TableCell align="right">
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        <Tooltip title="Xem & kiểm duyệt đánh giá">
                          <IconButton
                            size="small"
                            onClick={() => openReviewsModal(prod)}
                            aria-label="Xem đánh giá sản phẩm"
                          >
                            <RateReviewRoundedIcon fontSize="small" sx={{ color: '#475569' }} />
                          </IconButton>
                        </Tooltip>

                        {!isReadOnlyRole && (
                          <>
                            <Tooltip title="Chỉnh sửa sản phẩm">
                              <IconButton
                                size="small"
                                onClick={() => setEditingProduct(prod)}
                                aria-label="Chỉnh sửa sản phẩm"
                              >
                                <EditRoundedIcon fontSize="small" sx={{ color: '#2563eb' }} />
                              </IconButton>
                            </Tooltip>

                            <Tooltip
                              title={
                                prod.status === 'hidden'
                                  ? 'Hiển thị lại trên sàn'
                                  : 'Tạm ẩn sản phẩm'
                              }
                            >
                              <IconButton
                                size="small"
                                onClick={() => handleToggleVisibility(prod)}
                                aria-label="Ẩn hoặc hiện sản phẩm"
                              >
                                {prod.status === 'hidden' ? (
                                  <VisibilityRoundedIcon fontSize="small" sx={{ color: '#059669' }} />
                                ) : (
                                  <VisibilityOffRoundedIcon
                                    fontSize="small"
                                    sx={{ color: '#d97706' }}
                                  />
                                )}
                              </IconButton>
                            </Tooltip>

                            <Tooltip title="Xóa sản phẩm vi phạm">
                              <IconButton
                                size="small"
                                onClick={() => setDeleteTarget(prod)}
                                aria-label="Xóa sản phẩm"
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
            Hiển thị {products.length} trên tổng số {formatNumber(totalMatching)} sản phẩm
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

      {/* Edit Product Dialog */}
      <UpdateProduct
        open={Boolean(editingProduct)}
        product={editingProduct}
        categories={categories}
        onClose={() => setEditingProduct(null)}
        onUpdated={fetchProducts}
      />

      {/* Delete Product Confirm */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa sản phẩm vi phạm"
        description={`Bạn có chắc chắn muốn xóa sản phẩm "${deleteTarget?.title}" cùng dữ liệu kho và đánh giá liên quan?`}
        confirmLabel="Xóa sản phẩm"
        loading={deleting}
        onConfirm={handleDeleteProduct}
        onClose={() => setDeleteTarget(null)}
      />

      {/* Product Reviews Dialog */}
      <Dialog
        open={Boolean(reviewsProduct)}
        onClose={() => setReviewsProduct(null)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          Đánh giá sản phẩm: {reviewsProduct?.title}
          <Typography variant="body2" color="#64748b">
            Trung bình: {reviewsMeta.averageRating} ★ ({reviewsMeta.totalReviews} lượt đánh giá gốc)
          </Typography>
        </DialogTitle>
        <DialogContent dividers>
          {reviewsLoading ? (
            <Box sx={{ py: 4, textAlign: 'center' }}>
              <CircularProgress size={30} />
            </Box>
          ) : productReviews.length === 0 ? (
            <Typography variant="body2" color="#64748b" align="center" sx={{ py: 4 }}>
              Sản phẩm này chưa có đánh giá nào.
            </Typography>
          ) : (
            <Stack spacing={1.75} divider={<Divider />}>
              {productReviews.map((rev) => {
                const isReply = Boolean(rev.parentId);
                return (
                  <Stack
                    key={rev._id}
                    direction="row"
                    justifyContent="space-between"
                    alignItems="flex-start"
                    spacing={1.5}
                    sx={{ pl: isReply ? 3 : 0 }}
                  >
                    <Box>
                      <Stack direction="row" spacing={1} alignItems="center" mb={0.5}>
                        {isReply ? (
                          <>
                            <SubdirectoryArrowRightRoundedIcon
                              fontSize="small"
                              sx={{ color: '#64748b' }}
                            />
                            <StatusBadge
                              customTone="purple"
                              customLabel="Phản hồi từ Người bán"
                              showDot={false}
                            />
                          </>
                        ) : (
                          <Rating value={Number(rev.rating || 0)} readOnly size="small" />
                        )}
                        <Typography variant="caption" fontWeight={700} color="#334155">
                          @{rev.reviewerId?.username || 'Ẩn danh'}
                        </Typography>
                        <Typography variant="caption" color="#94a3b8">
                          • {formatDateVN(rev.createdAt)}
                        </Typography>
                      </Stack>
                      <Typography variant="body2" color="#1e293b">
                        {rev.comment}
                      </Typography>
                    </Box>
                    {!isReadOnlyRole && (
                      <Tooltip title="Xóa bình luận này">
                        <IconButton
                          size="small"
                          onClick={() => handleDeleteReviewInModal(rev._id)}
                        >
                          <DeleteOutlineRoundedIcon fontSize="small" sx={{ color: '#ef4444' }} />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Stack>
                );
              })}
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setReviewsProduct(null)} variant="contained" sx={{ borderRadius: 2 }}>
            Đóng
          </Button>
        </DialogActions>
      </Dialog>

      {/* Category Manager Dialog */}
      <Dialog
        open={catDialogOpen}
        onClose={() => setCatDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>Quản lý Danh mục ngành hàng</DialogTitle>
        <DialogContent dividers>
          {!isReadOnlyRole && (
            <Box component="form" onSubmit={handleCreateCategory} sx={{ mb: 2.5 }}>
              <Stack spacing={1.25}>
                <Stack direction="row" spacing={1.25}>
                  <TextField
                    size="small"
                    fullWidth
                    placeholder="Nhập tên danh mục mới (VD: Phụ kiện thông minh)..."
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    startIcon={<AddRoundedIcon />}
                    disabled={!newCatName.trim()}
                    sx={{ borderRadius: 2, whiteSpace: 'nowrap', px: 2.5 }}
                  >
                    Thêm mới
                  </Button>
                </Stack>
                <TextField
                  size="small"
                  fullWidth
                  placeholder="Mô tả danh mục (tùy chọn)..."
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                />
              </Stack>
            </Box>
          )}

          {catLoading ? (
            <Box sx={{ py: 4, textAlign: 'center' }}>
              <CircularProgress size={28} />
            </Box>
          ) : catList.length === 0 ? (
            <Typography variant="body2" color="#64748b" align="center" sx={{ py: 3 }}>
              Chưa có danh mục nào
            </Typography>
          ) : (
            <Stack spacing={1} divider={<Divider />}>
              {catList.map((cat) => (
                <Stack
                  key={cat._id}
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  spacing={1.5}
                  sx={{ py: 0.5 }}
                >
                  {editingCatId === cat._id ? (
                    <Stack spacing={1} flexGrow={1}>
                      <Stack direction="row" spacing={1}>
                        <TextField
                          size="small"
                          fullWidth
                          label="Tên danh mục"
                          value={editingCatName}
                          onChange={(e) => setEditingCatName(e.target.value)}
                        />
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() => handleUpdateCategory(cat._id)}
                        >
                          Lưu
                        </Button>
                        <Button
                          size="small"
                          variant="text"
                          color="inherit"
                          onClick={() => setEditingCatId(null)}
                        >
                          Hủy
                        </Button>
                      </Stack>
                      <TextField
                        size="small"
                        fullWidth
                        label="Mô tả (tùy chọn)"
                        value={editingCatDesc}
                        onChange={(e) => setEditingCatDesc(e.target.value)}
                      />
                    </Stack>
                  ) : (
                    <>
                      <Box>
                        <Typography variant="body2" fontWeight={700} color="#0f172a">
                          {cat.name}
                        </Typography>
                        {cat.description && (
                          <Typography variant="caption" color="#475569" display="block">
                            {cat.description}
                          </Typography>
                        )}
                        <Typography variant="caption" color="#64748b" sx={TABULAR_NUMS_SX}>
                          {cat.productCount || 0} sản phẩm liên kết
                        </Typography>
                      </Box>
                      {!isReadOnlyRole && (
                        <Stack direction="row" spacing={0.5}>
                          <IconButton
                            size="small"
                            onClick={() => {
                              setEditingCatId(cat._id);
                              setEditingCatName(cat.name);
                              setEditingCatDesc(cat.description || '');
                            }}
                          >
                            <EditRoundedIcon fontSize="small" sx={{ color: '#2563eb' }} />
                          </IconButton>
                          <Tooltip
                            title={
                              cat.productCount > 0
                                ? 'Đang có sản phẩm thuộc danh mục này'
                                : 'Xóa danh mục'
                            }
                          >
                            <span>
                              <IconButton
                                size="small"
                                disabled={cat.productCount > 0}
                                onClick={() => handleDeleteCategory(cat._id)}
                              >
                                <DeleteOutlineRoundedIcon
                                  fontSize="small"
                                  sx={{ color: cat.productCount > 0 ? '#cbd5e1' : '#ef4444' }}
                                />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </Stack>
                      )}
                    </>
                  )}
                </Stack>
              ))}
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setCatDialogOpen(false)} variant="contained" sx={{ borderRadius: 2 }}>
            Đóng
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
