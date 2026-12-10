import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate, useOutletContext } from 'react-router-dom';
import {
  Box,
  Grid,
  Paper,
  Typography,
  Stack,
  Button,
  ButtonBase,
  ToggleButtonGroup,
  ToggleButton,
  Avatar,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Skeleton,
  Alert,
  Divider,
} from '@mui/material';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid,
} from 'recharts';
import adminApi from '../../../services/adminApi';
import {
  ADMIN_CARD_SX,
  ADMIN_TABLE_HEAD_SX,
  ADMIN_TABLE_ROW_SX,
  TABULAR_NUMS_SX,
  StatCard,
  StatusBadge,
  PageHeader,
  formatCurrencyUSD,
  formatNumber,
  formatDateVN,
} from '../shared/AdminComponents';

const STATUS_COLORS = {
  shipped: '#10b981',
  shipping: '#7284aa',
  processing: '#3b82f6',
  pending: '#f59e0b',
  'failed to ship': '#f43f5e',
  rejected: '#ef4444',
};

const STATUS_LABELS = {
  shipped: 'Đã giao',
  shipping: 'Đang vận chuyển',
  processing: 'Đang xử lý',
  pending: 'Chờ xử lý',
  'failed to ship': 'Giao thất bại',
  rejected: 'Đã từ chối',
};

export default function Overview() {
  const { handleSetDashboardTitle } = useOutletContext() || {};
  const navigate = useNavigate();

  const [period, setPeriod] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (handleSetDashboardTitle) {
      handleSetDashboardTitle('Bảng điều khiển tổng quan');
    }
  }, [handleSetDashboardTitle]);

  const fetchReport = useCallback(async (selectedPeriod) => {
    try {
      setLoading(true);
      setError('');
      const res = await adminApi.getReport(selectedPeriod);
      if (res.data?.success) {
        setReport(res.data);
      } else {
        setError('Không thể tải dữ liệu báo cáo.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Lỗi kết nối khi tải báo cáo tổng quan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReport(period);
  }, [period, fetchReport]);

  const summary = report?.summary || {};
  const ratings = report?.ratings || {};
  const returns = report?.returns || {};
  const stock = report?.stock || {};
  const insights = report?.insights || {};
  const activities = report?.activities || {};
  const topSellers = report?.topSellers || [];

  // Merge revenueOverTime & orderOverTime by date for dual-metric trend chart
  const trendSeries = useMemo(() => {
    const revList = report?.trends?.revenueOverTime || [];
    const ordList = report?.trends?.orderOverTime || [];
    const map = {};
    revList.forEach((item) => {
      map[item.date] = { date: item.date, revenue: Number(item.revenue || 0), orders: 0 };
    });
    ordList.forEach((item) => {
      if (!map[item.date]) {
        map[item.date] = { date: item.date, revenue: 0, orders: 0 };
      }
      map[item.date].orders = Number(item.orders || 0);
    });
    return Object.values(map).sort((a, b) => a.date.localeCompare(b.date));
  }, [report?.trends]);

  // Filter out 0-value slices so pie chart never renders overlapping 0% labels
  const orderPieData = useMemo(() => {
    const raw = summary.orderStatus || {};
    return Object.entries(raw)
      .map(([key, count]) => ({
        key,
        name: STATUS_LABELS[key] || key,
        value: Number(count || 0),
        color: STATUS_COLORS[key] || '#94a3b8',
      }))
      .filter((d) => d.value > 0);
  }, [summary.orderStatus]);

  const totalOrderSlices = useMemo(
    () => orderPieData.reduce((acc, d) => acc + d.value, 0),
    [orderPieData]
  );

  const lowAndOutStockCount =
    (stock.lowStockProducts?.length || 0) + (stock.outOfStockProducts?.length || 0);

  const metrics = [
    {
      title: 'Doanh thu hoàn tất',
      value: formatCurrencyUSD(summary.totalRevenue),
      subtitle: `${formatNumber(summary.productsShipped)} sản phẩm đã giao`,
      path: '/admin/manage-orders',
    },
    {
      title: 'Tổng đơn hàng',
      value: formatNumber(summary.totalOrders),
      subtitle: `${formatNumber(summary.uniqueCustomers)} khách đã đặt đơn`,
      path: '/admin/manage-orders',
    },
    {
      title: 'Người dùng',
      value: formatNumber(summary.totalUsers),
      subtitle: `${summary.conversionRate || 0}% đã mua · ${summary.activeSellers || 0} người bán hoạt động`,
      path: '/admin/manage-users',
    },
    {
      title: 'Sản phẩm',
      value: formatNumber(summary.totalProducts),
      subtitle: `${ratings.averageRating || 0} sao · ${ratings.totalReviews || 0} đánh giá`,
      path: '/admin/manage-products',
    },
  ];
  const operations = [
    {
      label: 'Cửa hàng',
      count: summary.totalStores || 0,
      detail: `${summary.pendingStores || 0} chờ duyệt`,
      path: '/admin/manage-stores',
    },
    { label: 'Trả hàng chờ duyệt', count: returns.returnRequestsCount || 0, path: '/admin/manage-return-requests' },
    { label: 'Khiếu nại cần xử lý', count: returns.disputesCount || 0, path: '/admin/manage-disputes' },
    {
      label: 'Cảnh báo tồn kho',
      count: lowAndOutStockCount,
      detail: `${stock.outOfStockProducts?.length || 0} hết hàng · ${stock.lowStockProducts?.length || 0} sắp hết`,
      path: '/admin/manage-products',
    },
  ];

  return (
    <Box>
      <PageHeader
        title="Tổng quan hoạt động sàn"
        subtitle="Doanh thu, đơn hàng và các việc cần xử lý trên sàn."
        actions={
          <>
            <ToggleButtonGroup
              size="small"
              aria-label="Khoảng thời gian báo cáo"
              exclusive
              value={period}
              onChange={(_, val) => {
                if (val !== null) setPeriod(val);
              }}
              sx={{
                bgcolor: '#ffffff',
                '& .MuiToggleButton-root': {
                  px: { xs: 1.25, sm: 1.75 },
                  minHeight: { xs: 44, sm: 36 },
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  textTransform: 'none',
                  borderColor: '#e2e8f0',
                  '&.Mui-selected': {
                    bgcolor: 'primary.light',
                    color: 'primary.dark',
                    borderColor: 'divider',
                  },
                },
              }}
            >
              <ToggleButton value="">Toàn thời gian</ToggleButton>
              <ToggleButton value="week">7 ngày</ToggleButton>
              <ToggleButton value="month">30 ngày</ToggleButton>
              <ToggleButton value="year">1 năm</ToggleButton>
            </ToggleButtonGroup>

            <Button
              variant="outlined"
              size="small"
              startIcon={<RefreshRoundedIcon />}
              onClick={() => fetchReport(period)}
              disabled={loading}
              sx={{
                bgcolor: '#ffffff',
                borderColor: '#e2e8f0',
                color: '#334155',
                borderRadius: 2,
                px: 2,
              }}
            >
              Làm mới
            </Button>
          </>
        }
      />

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      <Box
        sx={{
          ...ADMIN_CARD_SX,
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
          gap: '1px',
          bgcolor: 'divider',
          overflow: 'hidden',
          mb: 3,
        }}
      >
        {metrics.map(({ title, value, subtitle, path }) => loading ? (
          <Box key={title} sx={{ bgcolor: 'background.paper', p: 2 }}>
            <Skeleton width="68%" />
            <Skeleton width="55%" height={36} />
            <Skeleton width="80%" />
          </Box>
        ) : (
          <StatCard
            key={title}
            grouped
            title={title}
            value={value}
            subtitle={subtitle}
            onClick={() => navigate(path)}
          />
        ))}
      </Box>

      <Box component="section" aria-labelledby="operations-heading" sx={{ ...ADMIN_CARD_SX, overflow: 'hidden', mb: 3 }}>
        <Typography
          component="h2"
          variant="subtitle1"
          id="operations-heading"
          sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}
        >
          Vận hành sàn
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
            gap: '1px',
            bgcolor: 'divider',
          }}
        >
          {operations.map(({ label, count, detail, path }) => (
            <ButtonBase
              key={path}
              component={RouterLink}
              to={path}
              sx={{
                minHeight: 62,
                px: 2,
                py: 1.25,
                gap: 1,
                justifyContent: 'space-between',
                textAlign: 'left',
                bgcolor: 'background.paper',
                '&:hover': { bgcolor: 'background.default' },
                '&.Mui-focusVisible': { outlineOffset: -3 },
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" fontWeight={600}>{label}</Typography>
                {detail && !loading && <Typography variant="caption" color="text.secondary">{detail}</Typography>}
              </Box>
              <Stack direction="row" spacing={0.5} alignItems="center">
                <Typography fontWeight={650} sx={TABULAR_NUMS_SX}>{loading ? '…' : formatNumber(count)}</Typography>
                <ChevronRightRoundedIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
              </Stack>
            </ButtonBase>
          ))}
        </Box>
      </Box>

      {/* Row 3: Revenue Trend Chart + Order Status Donut */}
      <Grid container spacing={{ xs: 2, sm: 2.5 }} sx={{ mb: 3 }}>
        <Grid item xs={12} lg={8}>
          <Paper elevation={0} sx={{ ...ADMIN_CARD_SX, p: { xs: 2, sm: 2.5 }, height: '100%' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2.5}>
              <Box>
                <Typography component="h2" variant="subtitle1">
                  Xu hướng doanh thu
                </Typography>
                <Typography variant="caption" color="#64748b">
                  Doanh thu đơn hàng đã giao theo mốc thời gian
                </Typography>
              </Box>
            </Stack>

            {loading ? (
              <Skeleton variant="rounded" height={280} />
            ) : trendSeries.length === 0 ? (
              <Box
                sx={{
                  height: 280,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748b',
                  bgcolor: '#f8fafc',
                  borderRadius: 2,
                }}
              >
                Chưa có dữ liệu giao dịch trong khoảng thời gian này
              </Box>
            ) : (
              <Box sx={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <AreaChart data={trendSeries} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      axisLine={{ stroke: '#e2e8f0' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `$${v}`}
                    />
                    <RechartsTooltip
                      formatter={(val, name) =>
                        name === 'revenue'
                          ? [formatCurrencyUSD(val), 'Doanh thu']
                          : [val, 'Số đơn hàng']
                      }
                      contentStyle={{
                        borderRadius: 6,
                        border: '1px solid #e2e8f0',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#174d91"
                      strokeWidth={2}
                      fillOpacity={0.12}
                      fill="#174d91"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </Box>
            )}
          </Paper>
        </Grid>

        <Grid item xs={12} lg={4}>
          <Paper elevation={0} sx={{ ...ADMIN_CARD_SX, p: { xs: 2, sm: 2.5 }, height: '100%' }}>
            <Typography component="h2" variant="subtitle1">
              Tỷ trọng trạng thái đơn hàng
            </Typography>
            <Typography variant="caption" color="#64748b" display="block" mb={2}>
              Phân bổ {formatNumber(totalOrderSlices)} đơn hàng ghi nhận
            </Typography>

            {loading ? (
              <Skeleton variant="rounded" height={260} />
            ) : orderPieData.length === 0 ? (
              <Box
                sx={{
                  height: 240,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748b',
                  bgcolor: '#f8fafc',
                  borderRadius: 2,
                }}
              >
                Chưa có đơn hàng nào
              </Box>
            ) : (
              <>
                <Box sx={{ width: '100%', height: 195 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={orderPieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={78}
                        paddingAngle={3}
                        isAnimationActive={false}
                      >
                        {orderPieData.map((entry) => (
                          <Cell key={entry.key} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip
                        formatter={(value, name) => [
                          `${value} đơn (${((value / totalOrderSlices) * 100).toFixed(1)}%)`,
                          name,
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </Box>

                <Stack spacing={1} mt={1}>
                  {orderPieData.map((item) => {
                    const pct = totalOrderSlices
                      ? ((item.value / totalOrderSlices) * 100).toFixed(1)
                      : 0;
                    return (
                      <Stack
                        key={item.key}
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        sx={{ fontSize: '0.82rem' }}
                      >
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Box
                            sx={{
                              width: 10,
                              height: 10,
                              borderRadius: '50%',
                              bgcolor: item.color,
                            }}
                          />
                          <Typography variant="body2" color="#334155" fontWeight={500}>
                            {item.name}
                          </Typography>
                        </Stack>
                        <Typography
                          variant="body2"
                          fontWeight={700}
                          color="#0f172a"
                          sx={TABULAR_NUMS_SX}
                        >
                          {item.value} ({pct}%)
                        </Typography>
                      </Stack>
                    );
                  })}
                </Stack>
              </>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Row 4: Revenue by Category + Top Products & Top Sellers */}
      <Grid container spacing={{ xs: 2, sm: 2.5 }} sx={{ mb: 3 }}>
        <Grid item xs={12} md={5}>
          <Paper elevation={0} sx={{ ...ADMIN_CARD_SX, p: { xs: 2, sm: 2.5 }, height: '100%' }}>
            <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
              Doanh thu theo Danh mục
            </Typography>
            <Typography variant="caption" color="#64748b" display="block" mb={2}>
              So sánh hiệu quả kinh doanh giữa các nhóm ngành hàng
            </Typography>

            {loading ? (
              <Skeleton variant="rounded" height={240} />
            ) : (insights.revenueByCategory || []).length === 0 ? (
              <Box
                sx={{
                  height: 220,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748b',
                  bgcolor: '#f8fafc',
                  borderRadius: 2,
                }}
              >
                Chưa có doanh thu theo danh mục
              </Box>
            ) : (
              <Box sx={{ width: '100%', height: 245 }}>
                <ResponsiveContainer>
                  <BarChart
                    data={insights.revenueByCategory}
                    layout="vertical"
                    margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      tickFormatter={(v) => `$${v}`}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={110}
                      tick={{ fontSize: 12, fill: '#334155', fontWeight: 600 }}
                    />
                    <RechartsTooltip
                      formatter={(val) => [formatCurrencyUSD(val), 'Doanh thu']}
                    />
                    <Bar dataKey="value" fill="#174d91" radius={[0, 3, 3, 0]} barSize={20} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            )}

            {topSellers.length > 0 && (
              <>
                <Divider sx={{ my: 2 }} />
                <Typography variant="caption" fontWeight={700} color="#475569" textTransform="uppercase">
                  Nhà bán hàng nổi bật
                </Typography>
                <Stack spacing={1.25} mt={1.25}>
                  {topSellers.map((s, idx) => (
                    <Stack
                      key={idx}
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Box>
                        <Typography variant="body2" fontWeight={700} color="#0f172a">
                          {s.storeName || s.seller}
                        </Typography>
                        <Typography variant="caption" color="#64748b">
                          @{s.seller} • {s.orderCount} đơn ({s.itemsSold || 0} SP)
                        </Typography>
                      </Box>
                      <Typography
                        variant="body2"
                        fontWeight={800}
                        color="#047857"
                        sx={TABULAR_NUMS_SX}
                      >
                        {formatCurrencyUSD(s.totalRevenue)}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </>
            )}
          </Paper>
        </Grid>

        <Grid item xs={12} md={7}>
          <Paper elevation={0} sx={{ ...ADMIN_CARD_SX, height: '100%' }}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ px: { xs: 2, sm: 2.5 }, py: 1.75, borderBottom: 1, borderColor: 'divider' }}
            >
              <Box>
                <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
                  Top sản phẩm doanh thu cao nhất
                </Typography>
                <Typography variant="caption" color="#64748b">
                  Xếp hạng theo tổng giá trị đơn hàng đã giao
                </Typography>
              </Box>
              <Button
                size="small"
                endIcon={<ArrowForwardRoundedIcon fontSize="small" />}
                onClick={() => navigate('/admin/manage-products')}
              >
                Tất cả sản phẩm
              </Button>
            </Stack>

            <TableContainer>
              <Table size="small">
                <TableHead sx={ADMIN_TABLE_HEAD_SX}>
                  <TableRow>
                    <TableCell>Sản phẩm</TableCell>
                    <TableCell align="right">Đã bán</TableCell>
                    <TableCell align="right">Doanh thu</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell colSpan={3}>
                          <Skeleton height={34} />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (insights.topProducts || []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} align="center" sx={{ py: 5, color: '#64748b' }}>
                        Chưa có dữ liệu sản phẩm bán chạy
                      </TableCell>
                    </TableRow>
                  ) : (
                    (insights.topProducts || []).map((prod, idx) => (
                      <TableRow key={idx} sx={ADMIN_TABLE_ROW_SX}>
                        <TableCell>
                          <Stack direction="row" spacing={1.5} alignItems="center">
                            <Avatar
                              variant="rounded"
                              src={prod.image || ''}
                              alt={prod.product || prod.name}
                              sx={{ width: 38, height: 38, bgcolor: '#f1f5f9', fontSize: '0.8rem' }}
                            >
                              {(prod.product || 'P')[0]}
                            </Avatar>
                            <Box sx={{ minWidth: 0 }}>
                              <Typography
                                variant="body2"
                                fontWeight={600}
                                color="#0f172a"
                                noWrap
                                sx={{ maxWidth: 280 }}
                              >
                                {prod.product || prod.name}
                              </Typography>
                              {prod.price !== undefined && (
                                <Typography variant="caption" color="#64748b" sx={TABULAR_NUMS_SX}>
                                  Đơn giá niêm yết: {formatCurrencyUSD(prod.price)}
                                </Typography>
                              )}
                            </Box>
                          </Stack>
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600, ...TABULAR_NUMS_SX }}>
                          {formatNumber(prod.quantity ?? prod.sold ?? 0)}
                        </TableCell>
                        <TableCell
                          align="right"
                          sx={{ fontWeight: 700, color: '#047857', ...TABULAR_NUMS_SX }}
                        >
                          {formatCurrencyUSD(prod.revenue)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            {(stock.lowStockProducts?.length > 0 || stock.outOfStockProducts?.length > 0) && (
              <Box sx={{ px: 3, py: 2, bgcolor: '#fffbeb', borderTop: '1px solid #fde68a' }}>
                <Typography variant="caption" fontWeight={700} color="#b45309" display="block" mb={0.5}>
                  Cảnh báo kho hàng cần chú ý:
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {[...(stock.outOfStockProducts || []), ...(stock.lowStockProducts || [])]
                    .slice(0, 5)
                    .map((item, i) => (
                      <StatusBadge
                        key={i}
                        wrap
                        customTone={item.quantity === 0 ? 'danger' : 'warning'}
                        customLabel={`${item.product}: còn ${item.quantity}`}
                      />
                    ))}
                </Stack>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Row 5: Recent Orders & Recent Users */}
      <Grid container spacing={{ xs: 2, sm: 2.5 }}>
        <Grid item xs={12} lg={7}>
          <Paper elevation={0} sx={ADMIN_CARD_SX}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ px: { xs: 2, sm: 2.5 }, py: 1.75, borderBottom: 1, borderColor: 'divider' }}
            >
              <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
                Đơn hàng gần đây
              </Typography>
              <Button
                size="small"
                endIcon={<ArrowForwardRoundedIcon fontSize="small" />}
                onClick={() => navigate('/admin/manage-orders')}
              >
                Quản lý đơn hàng
              </Button>
            </Stack>

            <TableContainer>
              <Table size="small">
                <TableHead sx={ADMIN_TABLE_HEAD_SX}>
                  <TableRow>
                    <TableCell>Mã đơn</TableCell>
                    <TableCell>Khách hàng</TableCell>
                    <TableCell>Ngày đặt</TableCell>
                    <TableCell align="center">Trạng thái</TableCell>
                    <TableCell align="right">Tổng tiền</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell colSpan={5}>
                          <Skeleton height={30} />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (activities.recentOrders || []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 4, color: '#64748b' }}>
                        Chưa có đơn hàng nào
                      </TableCell>
                    </TableRow>
                  ) : (
                    (activities.recentOrders || []).map((ord) => (
                      <TableRow key={ord._id} sx={ADMIN_TABLE_ROW_SX}>
                        <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700, color: '#2563eb' }}>
                          {ord.shortId}
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600} color="#0f172a">
                            {ord.buyerName}
                          </Typography>
                          {ord.buyerEmail && (
                            <Typography variant="caption" color="#64748b">
                              {ord.buyerEmail}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell sx={{ color: '#64748b', ...TABULAR_NUMS_SX }}>
                          {formatDateVN(ord.orderDate)}
                        </TableCell>
                        <TableCell align="center">
                          <StatusBadge status={ord.status} />
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, ...TABULAR_NUMS_SX }}>
                          {formatCurrencyUSD(ord.totalPrice)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>

        <Grid item xs={12} lg={5}>
          <Paper elevation={0} sx={{ ...ADMIN_CARD_SX, height: '100%' }}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ px: { xs: 2, sm: 2.5 }, py: 1.75, borderBottom: 1, borderColor: 'divider' }}
            >
              <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
                Thành viên mới nhất
              </Typography>
              <Button
                size="small"
                endIcon={<ArrowForwardRoundedIcon fontSize="small" />}
                onClick={() => navigate('/admin/manage-users')}
              >
                Quản lý người dùng
              </Button>
            </Stack>

            <Stack divider={<Divider sx={{ borderColor: '#f1f5f9' }} />}>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <Box key={i} sx={{ px: 3, py: 1.75 }}>
                    <Skeleton height={34} />
                  </Box>
                ))
              ) : (activities.recentUsers || []).length === 0 ? (
                <Box sx={{ py: 5, textAlign: 'center', color: '#64748b' }}>
                  Chưa có người dùng nào
                </Box>
              ) : (
                (activities.recentUsers || []).map((u) => (
                  <Stack
                    key={u._id}
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    spacing={1.5}
                    sx={{ px: 3, py: 1.6, '&:hover': { bgcolor: '#f8fafc' } }}
                  >
                    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                      <Avatar
                        src={u.avatarURL || ''}
                        alt={u.fullname || u.username}
                        sx={{ width: 36, height: 36, bgcolor: '#e0e7ff', color: '#3730a3', fontWeight: 700, fontSize: '0.85rem' }}
                      >
                        {(u.fullname || u.username || 'U')[0]?.toUpperCase()}
                      </Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" fontWeight={600} color="#0f172a" noWrap>
                          {u.fullname || u.username}
                        </Typography>
                        <Typography variant="caption" color="#64748b" noWrap display="block">
                          {u.email}
                        </Typography>
                      </Box>
                    </Stack>
                    <Stack direction="row" spacing={0.75} alignItems="center" flexShrink={0}>
                      <StatusBadge status={u.role} showDot={false} />
                      <StatusBadge status={u.action} />
                    </Stack>
                  </Stack>
                ))
              )}
            </Stack>

            {(ratings.topRatedProducts || []).length > 0 && (
              <Box sx={{ px: 3, py: 2, bgcolor: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
                <Stack direction="row" spacing={0.75} alignItems="center" mb={0.75}>
                  <StarRoundedIcon sx={{ color: '#f59e0b', fontSize: 18 }} />
                  <Typography variant="caption" fontWeight={700} color="#334155">
                    Sản phẩm được đánh giá cao nhất:
                  </Typography>
                </Stack>
                <Typography variant="caption" color="#64748b">
                  {ratings.topRatedProducts
                    .slice(0, 3)
                    .map((p) => `${p.product} (${p.avgRating}★)`)
                    .join(' • ')}
                </Typography>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
