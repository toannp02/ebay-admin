const Voucher = require('../models/Voucher');

// @desc    Create a new voucher
// @route   POST /api/admin/vouchers
// @access  Private/Admin
const createVoucher = async (req, res, next) => {
  try {
    const {
      code,
      discount,
      discountType = 'percentage',
      expirationDate,
      minOrderValue = 0,
      usageLimit = 1,
      maxDiscount = 0,
      isActive = true,
    } = req.body;

    if (!code || !String(code).trim()) {
      return res.status(400).json({ success: false, message: 'Mã voucher là bắt buộc' });
    }

    const normalizedCode = String(code).trim().toUpperCase();
    const existing = await Voucher.findOne({ code: normalizedCode });
    if (existing) {
      return res.status(400).json({ success: false, message: `Mã voucher "${normalizedCode}" đã tồn tại` });
    }

    const numDiscount = Number(discount);
    if (!Number.isFinite(numDiscount) || numDiscount <= 0) {
      return res.status(400).json({ success: false, message: 'Mức giảm giá phải lớn hơn 0' });
    }
    if (discountType === 'percentage' && numDiscount > 100) {
      return res.status(400).json({ success: false, message: 'Giảm giá theo % không được vượt quá 100%' });
    }

    const voucher = new Voucher({
      code: normalizedCode,
      discount: numDiscount,
      discountType: ['percentage', 'fixed'].includes(discountType) ? discountType : 'percentage',
      expirationDate,
      minOrderValue: Number(minOrderValue) || 0,
      usageLimit: Math.max(1, Number(usageLimit) || 1),
      maxDiscount: discountType === 'fixed' ? 0 : (Number(maxDiscount) || 0),
      isActive: Boolean(isActive),
    });

    const createdVoucher = await voucher.save();
    res.status(201).json(createdVoucher);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all vouchers
// @route   GET /api/admin/vouchers
// @access  Private/Admin
const getVouchers = async (req, res, next) => {
  try {
    const { search, status, discountType } = req.query;
    const query = {};

    if (search && String(search).trim()) {
      query.code = { $regex: String(search).trim(), $options: 'i' };
    }
    if (discountType && ['percentage', 'fixed'].includes(discountType)) {
      query.discountType = discountType;
    }
    if (status === 'active') {
      query.isActive = true;
      query.expirationDate = { $gte: new Date() };
    } else if (status === 'inactive') {
      query.$or = [
        { isActive: false },
        { expirationDate: { $lt: new Date() } },
      ];
    }

    const vouchers = await Voucher.find(query).sort({ createdAt: -1 });
    res.json(vouchers);
  } catch (error) {
    next(error);
  }
};

// @desc    Get voucher by ID
// @route   GET /api/admin/vouchers/:id
// @access  Private/Admin
const getVoucherById = async (req, res, next) => {
  try {
    const voucher = await Voucher.findById(req.params.id);

    if (voucher) {
      res.json(voucher);
    } else {
      res.status(404).json({ success: false, message: 'Không tìm thấy voucher' });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Update a voucher
// @route   PUT /api/admin/vouchers/:id
// @access  Private/Admin
const updateVoucher = async (req, res, next) => {
  try {
    const {
      code,
      discount,
      discountType,
      expirationDate,
      minOrderValue,
      usageLimit,
      maxDiscount,
      isActive,
    } = req.body;

    const voucher = await Voucher.findById(req.params.id);
    if (!voucher) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy voucher' });
    }

    if (code !== undefined && String(code).trim()) {
      const normalizedCode = String(code).trim().toUpperCase();
      if (normalizedCode !== voucher.code) {
        const duplicate = await Voucher.findOne({ code: normalizedCode, _id: { $ne: voucher._id } });
        if (duplicate) {
          return res.status(400).json({ success: false, message: `Mã voucher "${normalizedCode}" đã tồn tại` });
        }
        voucher.code = normalizedCode;
      }
    }

    const nextType = discountType && ['percentage', 'fixed'].includes(discountType)
      ? discountType
      : voucher.discountType;
    voucher.discountType = nextType;

    if (discount !== undefined) {
      const numDiscount = Number(discount);
      if (!Number.isFinite(numDiscount) || numDiscount <= 0) {
        return res.status(400).json({ success: false, message: 'Mức giảm giá phải lớn hơn 0' });
      }
      if (nextType === 'percentage' && numDiscount > 100) {
        return res.status(400).json({ success: false, message: 'Giảm giá theo % không được vượt quá 100%' });
      }
      voucher.discount = numDiscount;
    }

    if (expirationDate !== undefined) voucher.expirationDate = expirationDate;
    if (minOrderValue !== undefined) voucher.minOrderValue = Math.max(0, Number(minOrderValue) || 0);
    if (usageLimit !== undefined) voucher.usageLimit = Math.max(1, Number(usageLimit) || 1);
    if (maxDiscount !== undefined) {
      voucher.maxDiscount = nextType === 'fixed' ? 0 : Math.max(0, Number(maxDiscount) || 0);
    } else if (nextType === 'fixed') {
      voucher.maxDiscount = 0;
    }
    if (isActive !== undefined) voucher.isActive = Boolean(isActive);

    const updatedVoucher = await voucher.save();
    res.json(updatedVoucher);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a voucher
// @route   DELETE /api/admin/vouchers/:id
// @access  Private/Admin
const deleteVoucher = async (req, res, next) => {
  try {
    const voucher = await Voucher.findByIdAndDelete(req.params.id);

    if (voucher) {
      res.json({ success: true, message: 'Đã xóa voucher thành công' });
    } else {
      res.status(404).json({ success: false, message: 'Không tìm thấy voucher' });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle voucher active status
// @route   PUT /api/admin/vouchers/:id/toggle-active
// @access  Private/Admin
const toggleVoucherActive = async (req, res, next) => {
  try {
    const voucher = await Voucher.findById(req.params.id);

    if (!voucher) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy voucher' });
    }

    const now = new Date();
    if (!voucher.isActive && (voucher.expirationDate < now || voucher.usedCount >= voucher.usageLimit)) {
      return res.status(400).json({
        success: false,
        message: 'Không thể kích hoạt lại voucher đã hết hạn hoặc hết lượt sử dụng. Vui lòng cập nhật ngày hết hạn / giới hạn sử dụng trước.',
      });
    }

    voucher.isActive = !voucher.isActive;
    const updatedVoucher = await voucher.save();
    res.json(updatedVoucher);
  } catch (error) {
    next(error);
  }
};

// @desc    Tìm kiếm voucher theo mã code
// @route   GET /api/buyers/vouchers/code/:code
// @access  Private
const getVoucherByCode = async (req, res, next) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const now = new Date();

    const voucher = await Voucher.findOne({ code });
    if (!voucher) {
      return res.status(404).json({ message: 'Không tìm thấy voucher' });
    }

    if (!voucher.isActive) {
      return res.status(400).json({ message: 'Voucher hiện đang tạm ngưng hoặc đã hết hiệu lực' });
    }

    if (voucher.expirationDate < now) {
      return res.status(400).json({ message: 'Voucher đã hết hạn' });
    }

    if (voucher.usedCount >= voucher.usageLimit) {
      return res.status(400).json({ message: 'Voucher đã hết lượt sử dụng' });
    }

    res.json(voucher);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createVoucher,
  getVouchers,
  getVoucherById,
  updateVoucher,
  deleteVoucher,
  toggleVoucherActive,
  getVoucherByCode,
};
