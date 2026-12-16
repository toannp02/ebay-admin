const {
  User,
  Store,
  Category,
  Product,
  Order,
  OrderItem,
  Dispute,
  Coupon,
  Feedback,
  Review,
  Inventory,
  Payment,
  ReturnRequest,
  ShippingInfo,
} = require("../models");
const { sendEmail } = require("../utils/email");
const logger = require("../utils/logger");
const mongoose = require("mongoose");

const handleError = (res, error, message = "Lỗi Máy Chủ", statusCode = 500) => {
  logger.error(`${message}: `, error);
  res
    .status(statusCode)
    .json({ success: false, message, error: error.message });
};

// Gửi email an toàn không làm crash luồng nghiệp vụ chính nếu SMTP chưa cấu hình hoặc lỗi mạng
const safeSendEmail = async (to, subject, text) => {
  if (!to || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return;
  }
  try {
    await sendEmail(to, subject, text);
  } catch (err) {
    logger.error(`Không thể gửi email tới ${to}: `, err.message || err);
  }
};

const escapeRegex = (str = "") =>
  String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ============================================================================
// 1. QUẢN LÝ NGƯỜI DÙNG (USER MANAGEMENT)
// ============================================================================

exports.getAllUsers = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, parseInt(req.query.limit, 10) || 10);
    const skip = (page - 1) * limit;

    const includeStaff = req.query.includeStaff === "true";
    const baseRoleCondition = includeStaff
      ? {}
      : { role: { $ne: "admin" } };

    const conditions = [];
    if (!includeStaff) {
      conditions.push({ role: { $ne: "admin" } });
    }

    // Filter by specific role
    if (req.query.role && req.query.role !== "all") {
      conditions.push({ role: req.query.role });
    }

    // Filter by lock/unlock action
    if (req.query.action && req.query.action !== "all") {
      conditions.push({ action: req.query.action });
    }

    // Filter by accountStatus
    if (req.query.accountStatus && req.query.accountStatus !== "all") {
      conditions.push({ accountStatus: req.query.accountStatus });
    }

    // Filter by new users (last 14 days)
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
    if (req.query.newUsers === "true") {
      conditions.push({ createdAt: { $gte: twoWeeksAgo } });
    }

    // Search by username, email, fullname, or full/partial _id
    if (req.query.search && String(req.query.search).trim()) {
      const rawSearch = String(req.query.search).trim().replace(/^#/, "");
      const safe = escapeRegex(rawSearch);
      const regex = new RegExp(safe, "i");

      const orSearch = [
        { username: { $regex: regex } },
        { email: { $regex: regex } },
        { fullname: { $regex: regex } },
      ];

      if (mongoose.Types.ObjectId.isValid(rawSearch)) {
        orSearch.push({ _id: new mongoose.Types.ObjectId(rawSearch) });
      } else if (/^[0-9a-fA-F]{4,23}$/.test(rawSearch)) {
        orSearch.push({
          $expr: {
            $regexMatch: {
              input: { $toString: "$_id" },
              regex: safe,
              options: "i",
            },
          },
        });
      }

      conditions.push({ $or: orSearch });
    }

    const query = conditions.length > 0 ? { $and: conditions } : {};

    const [
      users,
      totalUsers,
      allNonAdminTotal,
      buyersCount,
      sellersCount,
      staffCount,
      lockedCount,
      pendingCount,
      newUsersCount,
    ] = await Promise.all([
      User.find(query)
        .select("-password -twoFASecret -trustedDevices")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(query),
      User.countDocuments(baseRoleCondition),
      User.countDocuments({ role: "buyer" }),
      User.countDocuments({ role: "seller" }),
      User.countDocuments({ role: { $in: ["admin", "monitor", "support", "finance"] } }),
      User.countDocuments({ ...baseRoleCondition, action: "lock" }),
      User.countDocuments({ ...baseRoleCondition, accountStatus: "pending" }),
      User.countDocuments({ ...baseRoleCondition, createdAt: { $gte: twoWeeksAgo } }),
    ]);

    res.status(200).json({
      success: true,
      data: users,
      totalPages: Math.max(1, Math.ceil(totalUsers / limit)),
      currentPage: page,
      total: totalUsers,
      stats: {
        total: allNonAdminTotal,
        buyers: buyersCount,
        sellers: sellersCount,
        staff: staffCount,
        locked: lockedCount,
        pending: pendingCount,
        newUsers: newUsersCount,
      },
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi lấy danh sách người dùng");
  }
};

exports.getUserDetails = async (req, res) => {
  try {
    const user = await User.findById(req.params.userId)
      .select("-password -twoFASecret -trustedDevices")
      .lean();
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "Người dùng không tồn tại" });
    }

    const [store, ordersCount] = await Promise.all([
      Store.findOne({ sellerId: user._id }).lean(),
      Order.countDocuments({ buyerId: user._id }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        ...user,
        store: store || null,
        ordersCount,
      },
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi lấy chi tiết người dùng");
  }
};

exports.deleteUserByAdmin = async (req, res) => {
  const { userId } = req.params;
  try {
    if (req.user && String(req.user.id) === String(userId)) {
      return res.status(400).json({
        success: false,
        message: "Không thể tự xóa tài khoản quản trị đang đăng nhập",
      });
    }
    const user = await User.findById(userId);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "Người dùng không tồn tại" });
    }
    await User.findByIdAndDelete(userId);
    res
      .status(200)
      .json({ success: true, message: "Xóa người dùng thành công" });
  } catch (error) {
    handleError(res, error, "Lỗi khi xóa người dùng");
  }
};

exports.approveUser = async (req, res) => {
  const { userId } = req.params;
  const { approved, rejectionReason } = req.body;

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "Người dùng không tồn tại" });
    }

    if (approved) {
      user.accountStatus = "approved";
      user.approvedAt = new Date();
      user.approvedBy = req.user.id;
      user.rejectionReason = null;
    } else {
      user.accountStatus = "rejected";
      user.approvedAt = null;
      user.approvedBy = null;
      user.rejectionReason = rejectionReason || null;
    }

    await user.save();

    if (user.email) {
      const emailSubject = approved
        ? "Tài khoản của bạn đã được duyệt"
        : "Tài khoản của bạn chưa được duyệt";
      let emailText = approved
        ? `Kính gửi ${user.username},\n\nTài khoản của bạn đã được duyệt bởi quản trị viên. Bạn có thể bắt đầu sử dụng dịch vụ của chúng tôi.\n\nTrân trọng,\neBay Team`
        : `Kính gửi ${user.username},\n\nRất tiếc, tài khoản của bạn chưa được duyệt bởi quản trị viên.`;
      if (!approved && rejectionReason) {
        emailText += `\n\nLý do: ${rejectionReason}`;
      }
      if (!approved) {
        emailText += `\n\nVui lòng liên hệ hỗ trợ để biết thêm chi tiết.\n\nTrân trọng,\neBay Team`;
      }
      await safeSendEmail(user.email, emailSubject, emailText);
    }

    const userToReturn = user.toObject();
    delete userToReturn.password;
    delete userToReturn.twoFASecret;

    res.status(200).json({
      success: true,
      message: approved
        ? "Duyệt tài khoản thành công"
        : "Từ chối tài khoản thành công",
      data: userToReturn,
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi duyệt tài khoản");
  }
};

exports.updateUserByAdmin = async (req, res) => {
  const { userId } = req.params;
  const {
    role,
    action,
    username,
    fullname,
    email,
    accountStatus,
    lockReason,
    lockDuration,
  } = req.body;

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "Người dùng không tồn tại" });
    }

    const previousAction = user.action;
    const validRoles = ["buyer", "seller", "admin", "monitor", "support", "finance"];

    if (username !== undefined && String(username).trim()) {
      user.username = String(username).trim();
    }
    if (fullname !== undefined) {
      user.fullname = String(fullname).trim();
    }
    if (email !== undefined && String(email).trim()) {
      user.email = String(email).trim();
    }
    if (role && validRoles.includes(role)) {
      user.role = role;
    }
    if (accountStatus && ["pending", "approved", "rejected"].includes(accountStatus)) {
      user.accountStatus = accountStatus;
    }

    let lockedStore = null;
    if (action && ["lock", "unlock"].includes(action)) {
      user.action = action;
      if (action === "lock") {
        user.lockReason = lockReason || user.lockReason || "Khóa bởi quản trị viên";
        user.lockDuration = lockDuration || user.lockDuration || "Không xác định";
        if (user.role === "seller") {
          const store = await Store.findOne({ sellerId: user._id });
          if (store && store.status !== "rejected") {
            store.status = "rejected";
            await store.save();
            lockedStore = store;
          }
        }
      } else {
        user.lockReason = null;
        user.lockDuration = null;
        user.lockUntil = null;
      }
    }

    await user.save();

    // Non-blocking notifications AFTER saving
    if (lockedStore) {
      await safeSendEmail(
        user.email,
        "Cửa hàng của bạn đã bị tạm ngưng",
        `Kính gửi ${user.username},\n\nCửa hàng của bạn (${lockedStore.storeName}) đã bị tạm ngưng do tài khoản bị khóa.\n\nTrân trọng,\neBay Team`
      );
    }
    if (action && action !== previousAction) {
      const emailSubject =
        action === "lock"
          ? "Tài khoản của bạn đã bị khóa"
          : "Tài khoản của bạn đã được mở khóa";
      const emailText =
        action === "lock"
          ? `Kính gửi ${user.username},\n\nTài khoản của bạn đã bị khóa bởi quản trị viên.${user.lockReason ? `\nLý do: ${user.lockReason}` : ""}\n\nTrân trọng,\neBay Team`
          : `Kính gửi ${user.username},\n\nTài khoản của bạn đã được mở khóa. Bạn có thể tiếp tục sử dụng dịch vụ.\n\nTrân trọng,\neBay Team`;
      await safeSendEmail(user.email, emailSubject, emailText);
    }

    const userToReturn = user.toObject();
    delete userToReturn.password;
    delete userToReturn.twoFASecret;

    res.status(200).json({
      success: true,
      message: "Cập nhật người dùng thành công",
      data: userToReturn,
    });
  } catch (error) {
    if (error.code === 11000) {
      const dupField = Object.keys(error.keyPattern || {})[0] || "Thông tin";
      return handleError(res, error, `${dupField} đã được sử dụng.`, 400);
    }
    handleError(res, error, "Lỗi khi cập nhật người dùng");
  }
};

exports.createAdminUser = async (req, res) => {
  try {
    const { username, email, password, fullname, role } = req.body;

    if (!username || !email || !password) {
      return res
        .status(400)
        .json({ success: false, message: "Username, email và mật khẩu là bắt buộc" });
    }
    if (String(password).length < 6) {
      return res
        .status(400)
        .json({ success: false, message: "Mật khẩu phải có ít nhất 6 ký tự" });
    }

    const validAdminRoles = ["admin", "monitor", "support", "finance"];
    if (!role || !validAdminRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Vai trò phải là một trong: ${validAdminRoles.join(", ")}`,
      });
    }

    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    if (existingUser) {
      return res
        .status(400)
        .json({ success: false, message: "Username hoặc email đã tồn tại" });
    }

    // Không tự hash thủ công vì User.pre('save') đã tự động hash password
    const newUser = new User({
      username: String(username).trim(),
      email: String(email).trim(),
      password: String(password),
      fullname: fullname ? String(fullname).trim() : String(username).trim(),
      role,
      action: "unlock",
      accountStatus: "approved",
    });

    await newUser.save();

    res.status(201).json({
      success: true,
      message: `Tạo tài khoản nhân sự (${role}) thành công`,
      user: {
        id: newUser._id,
        username: newUser.username,
        fullname: newUser.fullname,
        email: newUser.email,
        role: newUser.role,
      },
    });
  } catch (error) {
    handleError(res, error, "Lỗi tạo tài khoản quản trị", 500);
  }
};

exports.updateUserRole = async (req, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    const validRoles = ["buyer", "seller", "admin", "monitor", "support", "finance"];
    if (!role || !validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Vai trò phải là một trong: ${validRoles.join(", ")}`,
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { role },
      { new: true }
    ).select("-password -twoFASecret");

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy người dùng" });
    }

    res.json({
      success: true,
      message: `Đã cập nhật vai trò thành ${role}`,
      user,
    });
  } catch (error) {
    handleError(res, error, "Lỗi cập nhật vai trò người dùng", 500);
  }
};

// ============================================================================
// 2. QUẢN LÝ CỬA HÀNG (STORE MANAGEMENT)
// ============================================================================

exports.getAllStoresAdmin = async (req, res) => {
  const {
    status,
    search,
    page = 1,
    limit = 10,
    withRatings = "true",
  } = req.query;

  try {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 10);
    const query = {};

    if (status && ["pending", "approved", "rejected"].includes(status)) {
      query.status = status;
    }

    if (search && String(search).trim()) {
      const raw = String(search).trim();
      const regex = new RegExp(escapeRegex(raw), "i");
      const matchingSellers = await User.find({
        $or: [
          { username: { $regex: regex } },
          { email: { $regex: regex } },
          { fullname: { $regex: regex } },
        ],
      }).select("_id");

      const orClauses = [
        { storeName: { $regex: regex } },
        { description: { $regex: regex } },
      ];
      if (matchingSellers.length > 0) {
        orClauses.push({ sellerId: { $in: matchingSellers.map((s) => s._id) } });
      }
      if (mongoose.Types.ObjectId.isValid(raw)) {
        orClauses.push({ _id: new mongoose.Types.ObjectId(raw) });
      }
      query.$or = orClauses;
    }

    const [
      rawStores,
      total,
      totalAll,
      approvedCount,
      pendingCount,
      rejectedCount,
    ] = await Promise.all([
      Store.find(query)
        .populate("sellerId", "username email fullname avatarURL action")
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Store.countDocuments(query),
      Store.countDocuments({}),
      Store.countDocuments({ status: "approved" }),
      Store.countDocuments({ status: "pending" }),
      Store.countDocuments({ status: "rejected" }),
    ]);

    let stores = rawStores.map((s) => s.toObject());

    if (withRatings !== "false" && stores.length > 0) {
      const sellerIds = stores
        .map((s) => s.sellerId?._id || s.sellerId)
        .filter(Boolean);

      // Compute real-time ratings from Reviews across seller's products + fallback to Feedback
      const [products, feedbacks] = await Promise.all([
        Product.find({ sellerId: { $in: sellerIds } }).select("_id sellerId").lean(),
        Feedback.find({ sellerId: { $in: sellerIds } }).lean(),
      ]);

      const productIds = products.map((p) => p._id);
      const reviewAgg = productIds.length
        ? await Review.aggregate([
            {
              $match: {
                productId: { $in: productIds },
                parentId: null,
                rating: { $ne: null },
              },
            },
            {
              $group: {
                _id: "$productId",
                totalRating: { $sum: "$rating" },
                count: { $sum: 1 },
              },
            },
          ])
        : [];

      const reviewByProduct = {};
      reviewAgg.forEach((r) => {
        reviewByProduct[String(r._id)] = r;
      });

      const productCountBySeller = {};
      const ratingBySeller = {};
      products.forEach((p) => {
        const sid = String(p.sellerId);
        productCountBySeller[sid] = (productCountBySeller[sid] || 0) + 1;
        const r = reviewByProduct[String(p._id)];
        if (r) {
          if (!ratingBySeller[sid]) {
            ratingBySeller[sid] = { sum: 0, count: 0 };
          }
          ratingBySeller[sid].sum += r.totalRating;
          ratingBySeller[sid].count += r.count;
        }
      });

      const feedbackBySeller = {};
      feedbacks.forEach((f) => {
        feedbackBySeller[String(f.sellerId)] = f;
      });

      stores = stores.map((storeObj) => {
        const sid = String(storeObj.sellerId?._id || storeObj.sellerId || "");
        const computed = ratingBySeller[sid];
        const fb = feedbackBySeller[sid];
        const avg = computed && computed.count > 0
          ? Number((computed.sum / computed.count).toFixed(1))
          : fb?.averageRating || 0;
        const totalRev = computed && computed.count > 0
          ? computed.count
          : fb?.totalReviews || 0;

        return {
          ...storeObj,
          productCount: productCountBySeller[sid] || 0,
          averageRating: avg,
          totalReviews: totalRev,
        };
      });
    }

    res.status(200).json({
      success: true,
      count: stores.length,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
      currentPage: pageNum,
      data: stores,
      stats: {
        total: totalAll,
        approved: approvedCount,
        pending: pendingCount,
        rejected: rejectedCount,
      },
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi lấy danh sách cửa hàng");
  }
};

exports.getStoreDetails = async (req, res) => {
  try {
    const store = await Store.findById(req.params.storeId).populate(
      "sellerId",
      "username email fullname avatarURL action"
    );
    if (!store) {
      return res
        .status(404)
        .json({ success: false, message: "Cửa hàng không tồn tại" });
    }
    res.status(200).json({ success: true, data: store });
  } catch (error) {
    handleError(res, error, "Lỗi khi lấy chi tiết cửa hàng");
  }
};

exports.updateStoreStatusByAdmin = async (req, res) => {
  const { storeId } = req.params;
  const { status } = req.body;

  if (!status || !["approved", "pending", "rejected"].includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Trạng thái không hợp lệ. Phải là "approved", "pending" hoặc "rejected".',
    });
  }

  try {
    const store = await Store.findById(storeId);
    if (!store) {
      return res
        .status(404)
        .json({ success: false, message: "Cửa hàng không tồn tại" });
    }

    const previousStatus = store.status;
    let seller = null;

    if (store.sellerId) {
      seller = await User.findById(store.sellerId);
      if (status === "approved") {
        if (!seller) {
          return res
            .status(404)
            .json({ success: false, message: "Chủ cửa hàng không tồn tại" });
        }
        if (seller.action === "lock") {
          return res.status(400).json({
            success: false,
            message: "Không thể duyệt cửa hàng khi tài khoản người bán đang bị khóa",
          });
        }
        if (seller.role === "buyer") {
          seller.role = "seller";
          await seller.save();
        }
      }
    }

    store.status = status;
    await store.save();

    if (status !== previousStatus && seller && seller.email) {
      let emailSubject = "Cập nhật trạng thái cửa hàng";
      let emailText = "";
      if (status === "approved") {
        emailSubject = "Cửa hàng của bạn đã được duyệt";
        emailText = `Kính gửi ${seller.username},\n\nCửa hàng (${store.storeName}) đã được duyệt thành công!\n\nTrân trọng,\neBay Team`;
      } else if (status === "rejected") {
        emailSubject = "Cửa hàng của bạn đã bị từ chối";
        emailText = `Kính gửi ${seller.username},\n\nCửa hàng (${store.storeName}) đã bị từ chối duyệt.\n\nTrân trọng,\neBay Team`;
      } else {
        emailSubject = "Cửa hàng của bạn đang chờ duyệt";
        emailText = `Kính gửi ${seller.username},\n\nCửa hàng (${store.storeName}) đã được chuyển sang trạng thái chờ duyệt.\n\nTrân trọng,\neBay Team`;
      }
      await safeSendEmail(seller.email, emailSubject, emailText);
    }

    res.status(200).json({
      success: true,
      message: `Đã cập nhật trạng thái cửa hàng thành "${status}"`,
      data: store,
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi cập nhật trạng thái cửa hàng");
  }
};

exports.updateStoreByAdmin = async (req, res) => {
  const { storeId } = req.params;
  const {
    storeName,
    description,
    bannerImageURL,
    status,
    address,
    contactInfo,
  } = req.body;

  try {
    const store = await Store.findById(storeId);
    if (!store) {
      return res
        .status(404)
        .json({ success: false, message: "Cửa hàng không tồn tại" });
    }

    const previousStatus = store.status;

    if (storeName !== undefined && String(storeName).trim()) {
      store.storeName = String(storeName).trim();
    }
    if (description !== undefined) store.description = description;
    if (bannerImageURL !== undefined) store.bannerImageURL = bannerImageURL;
    if (address !== undefined) store.address = address;
    if (contactInfo !== undefined) store.contactInfo = contactInfo;

    let seller = null;
    if (store.sellerId) {
      seller = await User.findById(store.sellerId);
    }

    if (status && ["pending", "approved", "rejected"].includes(status)) {
      if (status === "approved" && seller) {
        if (seller.action === "lock") {
          return res.status(400).json({
            success: false,
            message: "Không thể duyệt cửa hàng khi tài khoản người bán đang bị khóa",
          });
        }
        if (seller.role === "buyer") {
          seller.role = "seller";
          await seller.save();
        }
      }
      store.status = status;
    }

    await store.save();

    if (status && status !== previousStatus && seller?.email) {
      await safeSendEmail(
        seller.email,
        `Cập nhật cửa hàng ${store.storeName}`,
        `Kính gửi ${seller.username},\n\nThông tin và trạng thái cửa hàng (${store.storeName}) đã được cập nhật thành: ${store.status}.\n\nTrân trọng,\neBay Team`
      );
    }

    res.status(200).json({
      success: true,
      message: "Cập nhật cửa hàng thành công",
      data: store,
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi cập nhật cửa hàng");
  }
};

exports.deleteStoreByAdmin = async (req, res) => {
  const { storeId } = req.params;
  try {
    const store = await Store.findByIdAndDelete(storeId);
    if (!store) {
      return res
        .status(404)
        .json({ success: false, message: "Cửa hàng không tồn tại" });
    }
    res.status(200).json({
      success: true,
      message: "Xóa cửa hàng thành công",
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi xóa cửa hàng");
  }
};

// ============================================================================
// 3. QUẢN LÝ SẢN PHẨM (PRODUCT MANAGEMENT)
// ============================================================================

exports.getAllProductsAdmin = async (req, res) => {
  const {
    sellerId,
    categoryId,
    status,
    isAuction,
    search,
    minPrice,
    maxPrice,
    page = 1,
    limit = 10,
  } = req.query;

  try {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 10);
    const query = {};

    if (sellerId && mongoose.Types.ObjectId.isValid(sellerId)) {
      query.sellerId = new mongoose.Types.ObjectId(sellerId);
    }
    if (categoryId && categoryId !== "all" && mongoose.Types.ObjectId.isValid(categoryId)) {
      query.categoryId = new mongoose.Types.ObjectId(categoryId);
    }
    if (status && ["available", "out_of_stock", "pending", "hidden"].includes(status)) {
      query.status = status;
    }
    if (isAuction === "true" || isAuction === "false") {
      query.isAuction = isAuction === "true";
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
      query.price = {};
      if (minPrice !== undefined && minPrice !== "") query.price.$gte = Number(minPrice);
      if (maxPrice !== undefined && maxPrice !== "") query.price.$lte = Number(maxPrice);
      if (Object.keys(query.price).length === 0) delete query.price;
    }

    if (search && String(search).trim()) {
      const raw = String(search).trim();
      const regex = new RegExp(escapeRegex(raw), "i");
      const matchingSellers = await User.find({
        $or: [{ username: { $regex: regex } }, { email: { $regex: regex } }],
      }).select("_id");

      const orClauses = [
        { title: { $regex: regex } },
        { description: { $regex: regex } },
      ];
      if (matchingSellers.length > 0) {
        orClauses.push({ sellerId: { $in: matchingSellers.map((s) => s._id) } });
      }
      if (mongoose.Types.ObjectId.isValid(raw)) {
        orClauses.push({ _id: new mongoose.Types.ObjectId(raw) });
      }
      query.$or = orClauses;
    }

    const [rawProducts, total, totalAll, categories] = await Promise.all([
      Product.find(query)
        .populate("sellerId", "username email fullname")
        .populate("categoryId", "name")
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Product.countDocuments(query),
      Product.countDocuments({}),
      Category.find({}).select("name").sort({ name: 1 }).lean(),
    ]);

    const productIds = rawProducts.map((p) => p._id);
    const sellerIds = rawProducts
      .map((p) => p.sellerId?._id || p.sellerId)
      .filter(Boolean);

    const [inventories, reviewStats, stores] = await Promise.all([
      productIds.length
        ? Inventory.find({ productId: { $in: productIds } }).lean()
        : [],
      productIds.length
        ? Review.aggregate([
            {
              $match: {
                productId: { $in: productIds },
                parentId: null,
                rating: { $ne: null },
              },
            },
            {
              $group: {
                _id: "$productId",
                averageRating: { $avg: "$rating" },
                totalReviews: { $sum: 1 },
              },
            },
          ])
        : [],
      sellerIds.length
        ? Store.find({ sellerId: { $in: sellerIds } })
            .select("sellerId storeName status")
            .lean()
        : [],
    ]);

    const invMap = {};
    inventories.forEach((inv) => {
      invMap[String(inv.productId)] = inv.quantity;
    });

    const revMap = {};
    reviewStats.forEach((r) => {
      revMap[String(r._id)] = {
        averageRating: Number((r.averageRating || 0).toFixed(1)),
        totalReviews: r.totalReviews || 0,
      };
    });

    const storeMap = {};
    stores.forEach((st) => {
      storeMap[String(st.sellerId)] = st;
    });

    const enrichedProducts = rawProducts.map((doc) => {
      const p = doc.toObject();
      const pid = String(p._id);
      const sid = String(p.sellerId?._id || p.sellerId || "");
      const qty = invMap[pid] !== undefined ? invMap[pid] : 0;
      const rev = revMap[pid] || { averageRating: 0, totalReviews: 0 };
      const st = storeMap[sid] || null;

      return {
        ...p,
        status: p.status || (qty === 0 ? "out_of_stock" : "available"),
        inventoryQuantity: qty,
        averageRating: rev.averageRating,
        totalReviews: rev.totalReviews,
        storeName: st ? st.storeName : null,
      };
    });

    res.status(200).json({
      success: true,
      count: enrichedProducts.length,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
      currentPage: pageNum,
      data: enrichedProducts,
      categories,
      stats: {
        total: totalAll,
      },
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi lấy danh sách sản phẩm");
  }
};

exports.getProductDetailsAdmin = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate("sellerId", "username email fullname")
      .populate("categoryId", "name")
      .lean();
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Sản phẩm không tồn tại" });
    }
    const inventory = await Inventory.findOne({ productId: product._id }).lean();
    res.status(200).json({
      success: true,
      data: {
        ...product,
        inventoryQuantity: inventory ? inventory.quantity : 0,
      },
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi lấy chi tiết sản phẩm");
  }
};

exports.updateProductStatusAdmin = async (req, res) => {
  const { id } = req.params;
  const {
    title,
    description,
    price,
    image,
    categoryId,
    isAuction,
    status,
    inventoryQuantity,
  } = req.body;

  try {
    const product = await Product.findById(id);
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Sản phẩm không tồn tại" });
    }

    if (title !== undefined && String(title).trim()) product.title = String(title).trim();
    if (description !== undefined) product.description = description;
    if (price !== undefined) product.price = Math.max(0, Number(price) || 0);
    if (image !== undefined) product.image = image;
    if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) {
      product.categoryId = categoryId;
    }
    if (isAuction !== undefined) product.isAuction = Boolean(isAuction);
    if (status && ["available", "out_of_stock", "pending", "hidden"].includes(status)) {
      product.status = status;
    }

    let syncedQty;
    if (inventoryQuantity !== undefined) {
      syncedQty = Math.max(0, parseInt(inventoryQuantity, 10) || 0);
      // Only auto-sync between available and out_of_stock so hidden/pending moderation states are preserved
      if (syncedQty === 0 && product.status === "available") {
        product.status = "out_of_stock";
      } else if (syncedQty > 0 && product.status === "out_of_stock") {
        product.status = "available";
      }
    }

    await product.save();

    if (syncedQty !== undefined) {
      await Inventory.findOneAndUpdate(
        { productId: product._id },
        { quantity: syncedQty, lastUpdated: new Date() },
        { upsert: true, new: true }
      );
    }

    res.status(200).json({
      success: true,
      message: "Sản phẩm đã được cập nhật thành công",
      data: product,
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi cập nhật sản phẩm");
  }
};

exports.deleteProductAdmin = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Sản phẩm không tồn tại" });
    }
    const orderItemCount = await OrderItem.countDocuments({
      productId: product._id,
    });
    if (orderItemCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Không thể xóa sản phẩm vì đã có ${orderItemCount} dòng đơn hàng liên quan. Vui lòng sử dụng chức năng Tạm ẩn.`,
      });
    }
    await Product.findByIdAndDelete(product._id);
    await Promise.all([
      Inventory.deleteMany({ productId: product._id }),
      Review.deleteMany({ productId: product._id }),
    ]);
    res.status(200).json({ success: true, message: "Xóa sản phẩm thành công" });
  } catch (error) {
    handleError(res, error, "Lỗi khi xóa sản phẩm");
  }
};

exports.getProductStatsAdmin = async (req, res) => {
  try {
    const [statsByStore, statsByStatus] = await Promise.all([
      Product.aggregate([
        { $group: { _id: "$sellerId", count: { $sum: 1 } } },
        {
          $lookup: {
            from: "stores",
            localField: "_id",
            foreignField: "sellerId",
            as: "store",
          },
        },
        { $unwind: { path: "$store", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            storeName: { $ifNull: ["$store.storeName", "Chưa có cửa hàng"] },
            count: 1,
          },
        },
      ]),
      Product.aggregate([
        {
          $group: {
            _id: { $ifNull: ["$status", "available"] },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    res.status(200).json({
      success: true,
      statsByStore,
      statsByStatus,
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi lấy thống kê sản phẩm");
  }
};

exports.getProductReviewsAndStats = async (req, res) => {
  const { id } = req.params;
  try {
    const product = await Product.findById(id);
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Sản phẩm không tồn tại" });
    }

    const reviews = await Review.find({ productId: id })
      .populate("reviewerId", "username fullname avatarURL role")
      .sort({ createdAt: -1 });

    // Chỉ tính trung bình trên các review gốc có rating (bỏ qua reply của seller không có rating)
    const stats = await Review.aggregate([
      {
        $match: {
          productId: new mongoose.Types.ObjectId(id),
          parentId: null,
          rating: { $ne: null },
        },
      },
      {
        $group: {
          _id: null,
          averageRating: { $avg: "$rating" },
          totalReviews: { $sum: 1 },
        },
      },
    ]);

    const averageRating = stats.length > 0 ? stats[0].averageRating : 0;
    const totalReviews = stats.length > 0 ? stats[0].totalReviews : 0;

    res.status(200).json({
      success: true,
      averageRating: Number(averageRating || 0).toFixed(1),
      totalReviews,
      data: reviews,
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi lấy đánh giá sản phẩm");
  }
};

// ============================================================================
// 4. QUẢN LÝ ĐƠN HÀNG (ORDER MANAGEMENT)
// ============================================================================

exports.getAllOrdersAdmin = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, parseInt(req.query.limit, 10) || 10);
    const skip = (page - 1) * limit;
    const conditions = [];

    const validStatuses = [
      "pending",
      "processing",
      "shipping",
      "shipped",
      "failed to ship",
      "rejected",
    ];
    if (req.query.status && validStatuses.includes(req.query.status)) {
      conditions.push({ status: req.query.status });
    }

    if (req.query.search && String(req.query.search).trim()) {
      const rawSearch = String(req.query.search).trim().replace(/^#/, "");
      const safe = escapeRegex(rawSearch);
      const searchRegex = new RegExp(safe, "i");

      const buyers = await User.find({
        $or: [
          { username: { $regex: searchRegex } },
          { email: { $regex: searchRegex } },
          { fullname: { $regex: searchRegex } },
        ],
      }).select("_id");

      const searchConditions = [];

      if (mongoose.Types.ObjectId.isValid(rawSearch)) {
        searchConditions.push({ _id: new mongoose.Types.ObjectId(rawSearch) });
      } else if (/^[0-9a-fA-F]{3,23}$/.test(rawSearch)) {
        // Hỗ trợ tìm kiếm theo mã đơn rút gọn 8 ký tự hiển thị trên bảng (ví dụ #2E610C8F)
        searchConditions.push({
          $expr: {
            $regexMatch: {
              input: { $toString: "$_id" },
              regex: safe,
              options: "i",
            },
          },
        });
      }

      if (buyers.length > 0) {
        searchConditions.push({ buyerId: { $in: buyers.map((b) => b._id) } });
      }

      if (searchConditions.length > 0) {
        conditions.push({ $or: searchConditions });
      } else {
        // Không khớp kết quả nào -> trả về danh sách rỗng thay vì trả toàn bộ đơn hàng
        conditions.push({ _id: { $in: [] } });
      }
    }

    if (req.query.startDate || req.query.endDate) {
      const dateCond = {};
      if (req.query.startDate) {
        dateCond.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        const end = new Date(req.query.endDate);
        end.setHours(23, 59, 59, 999);
        dateCond.$lte = end;
      }
      conditions.push({ orderDate: dateCond });
    }

    const query = conditions.length > 0 ? { $and: conditions } : {};

    const [orders, totalOrders, statusAgg] = await Promise.all([
      Order.find(query)
        .populate("buyerId", "username email fullname")
        .populate("addressId")
        .sort({ orderDate: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Order.countDocuments(query),
      Order.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 }, revenue: { $sum: "$totalPrice" } } },
      ]),
    ]);

    const orderIds = orders.map((o) => o._id);
    const [allItems, allPayments] = await Promise.all([
      orderIds.length
        ? OrderItem.find({ orderId: { $in: orderIds } })
            .populate({
              path: "productId",
              select: "title image price sellerId",
              populate: { path: "sellerId", select: "username email" },
            })
            .lean()
        : [],
      orderIds.length
        ? Payment.find({ orderId: { $in: orderIds } })
            .select("orderId method status amount transactionId paidAt")
            .lean()
        : [],
    ]);

    const itemIds = allItems.map((i) => i._id);
    const allShippings = itemIds.length
      ? await ShippingInfo.find({ orderItemId: { $in: itemIds } }).lean()
      : [];

    const shippingByItem = {};
    allShippings.forEach((s) => {
      shippingByItem[String(s.orderItemId)] = s;
    });

    const itemsByOrder = {};
    allItems.forEach((item) => {
      const oid = String(item.orderId);
      if (!itemsByOrder[oid]) itemsByOrder[oid] = [];
      itemsByOrder[oid].push({
        ...item,
        shippingInfo: shippingByItem[String(item._id)] || null,
      });
    });

    const paymentByOrder = {};
    allPayments.forEach((p) => {
      paymentByOrder[String(p.orderId)] = p;
    });

    const ordersWithDetails = orders.map((order) => ({
      ...order,
      items: itemsByOrder[String(order._id)] || [],
      payment: paymentByOrder[String(order._id)] || null,
    }));

    const stats = {
      total: 0,
      pending: 0,
      processing: 0,
      shipping: 0,
      shipped: 0,
      "failed to ship": 0,
      rejected: 0,
      shippedRevenue: 0,
    };
    statusAgg.forEach((s) => {
      stats.total += s.count;
      if (s._id in stats) {
        stats[s._id] = s.count;
      }
      if (s._id === "shipped") {
        stats.shippedRevenue = s.revenue || 0;
      }
    });

    res.status(200).json({
      success: true,
      data: ordersWithDetails,
      totalPages: Math.max(1, Math.ceil(totalOrders / limit)),
      currentPage: page,
      total: totalOrders,
      stats,
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi lấy danh sách đơn hàng");
  }
};

exports.getOrderDetailsAdmin = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findById(orderId)
      .populate("buyerId", "username email fullname phone avatarURL")
      .populate("addressId")
      .lean();

    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Đơn hàng không tồn tại" });
    }

    const [items, payment] = await Promise.all([
      OrderItem.find({ orderId })
        .populate({
          path: "productId",
          select: "title image price description sellerId categoryId",
          populate: [
            { path: "sellerId", select: "username email" },
            { path: "categoryId", select: "name" },
          ],
        })
        .lean(),
      Payment.findOne({ orderId })
        .select("method status amount transactionId paidAt createdAt")
        .lean(),
    ]);

    const shippingInfos = items.length
      ? await ShippingInfo.find({
          orderItemId: { $in: items.map((item) => item._id) },
        }).lean()
      : [];

    const itemsWithShipping = items.map((item) => {
      const shipping = shippingInfos.find(
        (s) => String(s.orderItemId) === String(item._id)
      );
      return {
        ...item,
        shippingInfo: shipping || null,
      };
    });

    res.status(200).json({
      success: true,
      data: {
        ...order,
        items: itemsWithShipping,
        payment: payment || null,
      },
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi lấy chi tiết đơn hàng");
  }
};

exports.updateOrderStatusAdmin = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    const validStatuses = [
      "pending",
      "processing",
      "shipping",
      "shipped",
      "failed to ship",
      "rejected",
    ];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Trạng thái không hợp lệ. Các trạng thái hợp lệ: ${validStatuses.join(", ")}`,
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Đơn hàng không tồn tại" });
    }

    order.status = status;
    await order.save();

    const buyer = await User.findById(order.buyerId).select("email username");
    if (buyer && buyer.email) {
      const statusMessages = {
        pending: "đang chờ xử lý",
        processing: "đang được xử lý",
        shipping: "đang được vận chuyển",
        shipped: "đã giao thành công",
        "failed to ship": "giao hàng thất bại",
        rejected: "đã bị từ chối",
      };
      await safeSendEmail(
        buyer.email,
        `Cập nhật trạng thái đơn hàng #${String(orderId).slice(-8).toUpperCase()}`,
        `Kính gửi ${buyer.username},\n\nĐơn hàng #${orderId} của bạn đã được cập nhật trạng thái thành: ${statusMessages[status] || status}.\n\nTổng giá trị: $${Number(order.totalPrice || 0).toFixed(2)}\n\nTrân trọng,\neBay Team`
      );
    }

    res.status(200).json({
      success: true,
      message: "Cập nhật trạng thái đơn hàng thành công",
      data: order,
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi cập nhật trạng thái đơn hàng");
  }
};

// ============================================================================
// 5. QUẢN LÝ ĐÁNH GIÁ (REVIEW & FEEDBACK MODERATION)
// ============================================================================

exports.getAllReviewsAdmin = async (req, res) => {
  const {
    productId,
    reviewerId,
    storeId,
    page = 1,
    limit = 10,
    search,
    rating,
    type,
  } = req.query;

  try {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 10);
    const match = {};

    if (productId && mongoose.Types.ObjectId.isValid(productId)) {
      match.productId = new mongoose.Types.ObjectId(productId);
    }
    if (reviewerId && mongoose.Types.ObjectId.isValid(reviewerId)) {
      match.reviewerId = new mongoose.Types.ObjectId(reviewerId);
    }
    if (storeId && mongoose.Types.ObjectId.isValid(storeId)) {
      const store = await Store.findById(storeId).select("sellerId");
      if (!store) {
        return res
          .status(404)
          .json({ success: false, message: "Cửa hàng không tồn tại" });
      }
      const products = await Product.find({ sellerId: store.sellerId }).select("_id");
      match.productId = { $in: products.map((p) => p._id) };
    }
    if (type === "review") {
      match.parentId = null;
    } else if (type === "reply") {
      match.parentId = { $ne: null };
    }

    const pipeline = [
      { $match: match },
      {
        $lookup: {
          from: "products",
          localField: "productId",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: { path: "$product", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "users",
          localField: "reviewerId",
          foreignField: "_id",
          as: "reviewer",
        },
      },
      { $unwind: { path: "$reviewer", preserveNullAndEmptyArrays: true } },
    ];

    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), "i");
      pipeline.push({
        $match: {
          $or: [
            { comment: { $regex: regex } },
            { "product.title": { $regex: regex } },
            { "reviewer.username": { $regex: regex } },
            { "reviewer.email": { $regex: regex } },
          ],
        },
      });
    }

    if (rating !== undefined && rating !== "") {
      const r = parseInt(rating, 10);
      if (!Number.isNaN(r)) {
        pipeline.push({ $match: { rating: r } });
      }
    }

    pipeline.push({
      $project: {
        rating: 1,
        comment: 1,
        parentId: 1,
        createdAt: 1,
        product: {
          _id: "$product._id",
          title: { $ifNull: ["$product.title", "Sản phẩm đã xóa"] },
          image: "$product.image",
        },
        reviewer: {
          _id: "$reviewer._id",
          username: { $ifNull: ["$reviewer.username", "Người dùng ẩn"] },
          email: "$reviewer.email",
          role: "$reviewer.role",
        },
      },
    });

    const countPipeline = [...pipeline, { $count: "total" }];
    pipeline.push({ $sort: { createdAt: -1 } });
    pipeline.push({ $skip: (pageNum - 1) * limitNum });
    pipeline.push({ $limit: limitNum });

    const [reviews, countRes] = await Promise.all([
      Review.aggregate(pipeline),
      Review.aggregate(countPipeline),
    ]);

    const total = countRes[0] ? countRes[0].total : 0;

    res.status(200).json({
      success: true,
      count: reviews.length,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
      currentPage: pageNum,
      data: reviews,
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi lấy danh sách đánh giá");
  }
};

exports.deleteReviewAdmin = async (req, res) => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review) {
      return res
        .status(404)
        .json({ success: false, message: "Đánh giá không tồn tại" });
    }
    // Xóa luôn các phản hồi con nếu đây là bình luận gốc
    await Review.deleteMany({ parentId: review._id });
    res.status(200).json({ success: true, message: "Xóa đánh giá thành công" });
  } catch (error) {
    handleError(res, error, "Lỗi khi xóa đánh giá");
  }
};
exports.deleteReviewByAdmin = exports.deleteReviewAdmin;

exports.getAllSellerFeedbackAdmin = async (req, res) => {
  try {
    const feedbacks = await Feedback.find()
      .populate("sellerId", "username email")
      .sort({ updatedAt: -1 });
    res.status(200).json({ success: true, count: feedbacks.length, data: feedbacks });
  } catch (error) {
    handleError(res, error, "Lỗi khi lấy feedback của seller");
  }
};

// ============================================================================
// 6. QUẢN LÝ KHIẾU NẠI (DISPUTE MANAGEMENT)
// ============================================================================

exports.getAllDisputesAdmin = async (req, res) => {
  const { status, page = 1, limit = 10, search } = req.query;
  try {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 10);
    const query = {};

    if (status && ["open", "under_review", "resolved", "closed"].includes(status)) {
      query.status = status;
    }

    if (search && String(search).trim()) {
      const raw = String(search).trim().replace(/^#/, "");
      const safe = escapeRegex(raw);
      const regex = new RegExp(safe, "i");

      const users = await User.find({
        $or: [{ username: { $regex: regex } }, { email: { $regex: regex } }],
      }).select("_id");

      const orClauses = [
        { description: { $regex: regex } },
        { resolution: { $regex: regex } },
      ];
      if (users.length > 0) {
        orClauses.push({ raisedBy: { $in: users.map((u) => u._id) } });
      }
      if (mongoose.Types.ObjectId.isValid(raw)) {
        const oid = new mongoose.Types.ObjectId(raw);
        orClauses.push({ _id: oid }, { orderItemId: oid });
      } else if (/^[0-9a-fA-F]{4,23}$/.test(raw)) {
        orClauses.push({
          $expr: {
            $regexMatch: {
              input: { $toString: "$_id" },
              regex: safe,
              options: "i",
            },
          },
        });
      }
      query.$or = orClauses;
    }

    const [rawDisputes, total, statusAgg] = await Promise.all([
      Dispute.find(query)
        .populate({
          path: "orderItemId",
          populate: [
            { path: "productId", select: "title image price" },
            { path: "orderId", select: "totalPrice status orderDate" },
          ],
        })
        .populate({ path: "raisedBy", select: "username email fullname" })
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Dispute.countDocuments(query),
      Dispute.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    ]);

    // Fallback nếu orderItemId trong dữ liệu seed cũ trỏ thẳng sang Product ID
    const unresolvedIds = rawDisputes
      .filter((d) => !d.orderItemId)
      .map((d) => d._id);
    let rawIdMap = {};
    if (unresolvedIds.length > 0) {
      const unpop = await Dispute.find({ _id: { $in: unresolvedIds } })
        .select("orderItemId")
        .lean();
      const candidateProductIds = unpop.map((u) => u.orderItemId).filter(Boolean);
      const fallbackProducts = candidateProductIds.length
        ? await Product.find({ _id: { $in: candidateProductIds } })
            .select("title image price")
            .lean()
        : [];
      const prodById = {};
      fallbackProducts.forEach((p) => {
        prodById[String(p._id)] = p;
      });
      unpop.forEach((u) => {
        rawIdMap[String(u._id)] = {
          rawOrderItemId: u.orderItemId,
          fallbackProduct: prodById[String(u.orderItemId)] || null,
        };
      });
    }

    const disputes = rawDisputes.map((d) => {
      const fb = rawIdMap[String(d._id)];
      if (!d.orderItemId && fb) {
        return {
          ...d,
          orderItemId: {
            _id: fb.rawOrderItemId,
            productId: fb.fallbackProduct,
          },
        };
      }
      return d;
    });

    const stats = { total: 0, open: 0, under_review: 0, resolved: 0, closed: 0 };
    statusAgg.forEach((s) => {
      stats.total += s.count;
      if (s._id in stats) stats[s._id] = s.count;
    });

    res.status(200).json({
      success: true,
      count: disputes.length,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
      currentPage: pageNum,
      data: disputes,
      stats,
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi lấy danh sách khiếu nại");
  }
};

exports.updateDisputeByAdmin = async (req, res) => {
  const { disputeId } = req.params;
  const { action, note, status: newStatus, resolution: newResolution } = req.body;

  try {
    const dispute = await Dispute.findById(disputeId).populate("raisedBy", "username email");
    if (!dispute) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy khiếu nại" });
    }

    let changed = false;
    if (newStatus && ["open", "under_review", "resolved", "closed"].includes(newStatus)) {
      dispute.status = newStatus;
      changed = true;
    }
    if (newResolution !== undefined) {
      dispute.resolution = newResolution;
      changed = true;
    }
    if (action === "close") {
      dispute.status = "closed";
      if (note) {
        dispute.resolution = `${dispute.resolution || ""}\n[Ghi chú Admin] ${note}`.trim();
      }
      changed = true;
    }

    if (!changed) {
      return res
        .status(400)
        .json({ success: false, message: "Không có thông tin cập nhật hợp lệ" });
    }

    await dispute.save();

    if (dispute.raisedBy?.email) {
      await safeSendEmail(
        dispute.raisedBy.email,
        `Cập nhật khiếu nại #${String(dispute._id).slice(-8).toUpperCase()}`,
        `Kính gửi ${dispute.raisedBy.username},\n\nKhiếu nại của bạn đã được cập nhật trạng thái thành: ${dispute.status}.${dispute.resolution ? `\nHướng giải quyết: ${dispute.resolution}` : ""}\n\nTrân trọng,\neBay Team`
      );
    }

    return res.status(200).json({
      success: true,
      message: "Cập nhật khiếu nại thành công",
      data: dispute,
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi cập nhật khiếu nại");
  }
};

// ============================================================================
// 7. QUẢN LÝ YÊU CẦU TRẢ HÀNG / HOÀN TIỀN (RETURN REQUEST MANAGEMENT)
// ============================================================================

exports.getAllReturnRequestsAdmin = async (req, res) => {
  const { status, search, page = 1, limit = 10 } = req.query;
  try {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 10);
    const query = {};

    if (status && ["pending", "approved", "rejected", "completed"].includes(status)) {
      query.status = status;
    }

    if (search && String(search).trim()) {
      const raw = String(search).trim().replace(/^#/, "");
      const safe = escapeRegex(raw);
      const regex = new RegExp(safe, "i");

      const users = await User.find({
        $or: [{ username: { $regex: regex } }, { email: { $regex: regex } }],
      }).select("_id");

      const orClauses = [{ reason: { $regex: regex } }];
      if (users.length > 0) {
        orClauses.push({ userId: { $in: users.map((u) => u._id) } });
      }
      if (mongoose.Types.ObjectId.isValid(raw)) {
        const oid = new mongoose.Types.ObjectId(raw);
        orClauses.push({ _id: oid }, { orderItemId: oid });
      }
      query.$or = orClauses;
    }

    const [rawRequests, total, statusAgg] = await Promise.all([
      ReturnRequest.find(query)
        .populate("userId", "username email fullname")
        .populate({
          path: "orderItemId",
          populate: [
            { path: "productId", select: "title image price" },
            { path: "orderId", select: "totalPrice status orderDate" },
          ],
        })
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      ReturnRequest.countDocuments(query),
      ReturnRequest.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    ]);

    // Fallback cho dữ liệu seed cũ nếu orderItemId trỏ sang Product ID
    const missingItemReqIds = rawRequests
      .filter((r) => !r.orderItemId)
      .map((r) => r._id);

    let fallbackMap = {};
    if (missingItemReqIds.length > 0) {
      const rawUnpop = await ReturnRequest.find({ _id: { $in: missingItemReqIds } })
        .select("orderItemId")
        .lean();
      const prodIds = rawUnpop.map((r) => r.orderItemId).filter(Boolean);
      const prods = prodIds.length
        ? await Product.find({ _id: { $in: prodIds } })
            .select("title image price")
            .lean()
        : [];
      const prodById = {};
      prods.forEach((p) => {
        prodById[String(p._id)] = p;
      });
      rawUnpop.forEach((u) => {
        const prod = prodById[String(u.orderItemId)] || null;
        fallbackMap[String(u._id)] = {
          _id: u.orderItemId,
          productId: prod,
          quantity: 1,
          unitPrice: prod ? prod.price : 0,
          orderId: null,
        };
      });
    }

    const data = rawRequests.map((r) => ({
      ...r,
      orderItemId: r.orderItemId || fallbackMap[String(r._id)] || null,
    }));

    const stats = { total: 0, pending: 0, approved: 0, rejected: 0, completed: 0 };
    statusAgg.forEach((s) => {
      stats.total += s.count;
      if (s._id in stats) stats[s._id] = s.count;
    });

    res.status(200).json({
      success: true,
      data,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
      currentPage: pageNum,
      stats,
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi lấy danh sách yêu cầu trả hàng");
  }
};

exports.updateReturnRequestByAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminNote } = req.body;

    const validStatuses = ["pending", "approved", "rejected", "completed"];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Trạng thái không hợp lệ. Chọn một trong: ${validStatuses.join(", ")}`,
      });
    }

    const returnReq = await ReturnRequest.findById(id).populate(
      "userId",
      "username email"
    );
    if (!returnReq) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy yêu cầu trả hàng" });
    }

    if (status) {
      returnReq.status = status;
      if (["approved", "rejected", "completed"].includes(status)) {
        returnReq.resolvedAt = new Date();
      }
    }
    if (adminNote !== undefined) {
      returnReq.adminNote = adminNote;
    }

    await returnReq.save();

    if (returnReq.userId?.email) {
      await safeSendEmail(
        returnReq.userId.email,
        `Cập nhật yêu cầu trả hàng #${String(returnReq._id).slice(-8).toUpperCase()}`,
        `Kính gửi ${returnReq.userId.username},\n\nYêu cầu trả hàng của bạn đã được cập nhật trạng thái thành: ${returnReq.status}.${returnReq.adminNote ? `\nPhản hồi từ Admin: ${returnReq.adminNote}` : ""}\n\nTrân trọng,\neBay Team`
      );
    }

    res.status(200).json({
      success: true,
      message: "Cập nhật yêu cầu trả hàng thành công",
      data: returnReq,
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi cập nhật yêu cầu trả hàng");
  }
};

// ============================================================================
// 8. QUẢN LÝ DANH MỤC (CATEGORY MANAGEMENT)
// ============================================================================

exports.getCategoriesAdmin = async (req, res) => {
  try {
    const [categories, productCounts] = await Promise.all([
      Category.find({}).sort({ name: 1 }).lean(),
      Product.aggregate([{ $group: { _id: "$categoryId", count: { $sum: 1 } } }]),
    ]);
    const countMap = {};
    productCounts.forEach((c) => {
      countMap[String(c._id)] = c.count;
    });
    const data = categories.map((cat) => ({
      ...cat,
      productCount: countMap[String(cat._id)] || 0,
    }));
    res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    handleError(res, error, "Lỗi khi lấy danh sách danh mục");
  }
};

exports.createCategoryAdmin = async (req, res) => {
  const { name, description } = req.body;
  if (!name || !String(name).trim()) {
    return res
      .status(400)
      .json({ success: false, message: "Tên danh mục là bắt buộc" });
  }
  try {
    const trimmed = String(name).trim();
    const existing = await Category.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(trimmed)}$`, "i") },
    });
    if (existing) {
      return res
        .status(400)
        .json({ success: false, message: "Danh mục với tên này đã tồn tại" });
    }
    const category = await Category.create({ name: trimmed, description });
    res.status(201).json({
      success: true,
      message: "Tạo danh mục thành công",
      data: category,
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi tạo danh mục");
  }
};

exports.updateCategoryAdmin = async (req, res) => {
  const { categoryId } = req.params;
  const { name, description } = req.body;
  if (!name || !String(name).trim()) {
    return res
      .status(400)
      .json({ success: false, message: "Tên danh mục là bắt buộc" });
  }
  try {
    const trimmed = String(name).trim();
    const existing = await Category.findOne({
      _id: { $ne: categoryId },
      name: { $regex: new RegExp(`^${escapeRegex(trimmed)}$`, "i") },
    });
    if (existing) {
      return res
        .status(400)
        .json({ success: false, message: "Danh mục với tên này đã tồn tại" });
    }
    const category = await Category.findByIdAndUpdate(
      categoryId,
      { name: trimmed, ...(description !== undefined ? { description } : {}) },
      { new: true, runValidators: true }
    );
    if (!category) {
      return res
        .status(404)
        .json({ success: false, message: "Danh mục không tồn tại" });
    }
    res.status(200).json({
      success: true,
      message: "Cập nhật danh mục thành công",
      data: category,
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi cập nhật danh mục");
  }
};

exports.deleteCategoryAdmin = async (req, res) => {
  const { categoryId } = req.params;
  try {
    const category = await Category.findById(categoryId);
    if (!category) {
      return res
        .status(404)
        .json({ success: false, message: "Danh mục không tồn tại" });
    }
    const productsInCategory = await Product.countDocuments({ categoryId });
    if (productsInCategory > 0) {
      return res.status(400).json({
        success: false,
        message: `Không thể xóa danh mục vì đang có ${productsInCategory} sản phẩm thuộc danh mục này.`,
      });
    }
    await Category.findByIdAndDelete(categoryId);
    res.status(200).json({ success: true, message: "Xóa danh mục thành công" });
  } catch (error) {
    handleError(res, error, "Lỗi khi xóa danh mục");
  }
};

// --- Coupon placeholders (giữ tương thích import cũ) ---
exports.createCouponAdmin = async (req, res) =>
  res.status(501).json({ success: false, message: "Sử dụng /api/admin/vouchers" });
exports.getAllCouponsAdmin = async (req, res) =>
  res.status(200).json({ success: true, data: await Coupon.find() });
exports.updateCouponAdmin = async (req, res) =>
  res.status(501).json({ success: false, message: "Sử dụng /api/admin/vouchers" });
exports.deleteCouponAdmin = async (req, res) =>
  res.status(501).json({ success: false, message: "Sử dụng /api/admin/vouchers" });

// ============================================================================
// 9. BÁO CÁO TỔNG QUAN DASHBOARD (OVERVIEW REPORT)
// ============================================================================

exports.getAdminReport = async (req, res) => {
  const { period } = req.query;
  try {
    let startDate = null;
    if (period === "week") {
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
    } else if (period === "month") {
      startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 1);
    } else if (period === "year") {
      startDate = new Date();
      startDate.setFullYear(startDate.getFullYear() - 1);
    }

    const createdFilter = startDate ? { createdAt: { $gte: startDate } } : {};
    const orderDateFilter = startDate ? { orderDate: { $gte: startDate } } : {};

    const [productsByCategory, activeBuyerIds, activeSellerIdsAgg] =
      await Promise.all([
        Product.aggregate([
          {
            $lookup: {
              from: "categories",
              localField: "categoryId",
              foreignField: "_id",
              as: "category",
            },
          },
          { $unwind: "$category" },
          {
            $group: {
              _id: "$category._id",
              name: { $first: "$category.name" },
              count: { $sum: 1 },
            },
          },
          { $sort: { count: -1 } },
          { $project: { _id: 0, name: 1, count: 1 } },
        ]),
        Order.distinct("buyerId", orderDateFilter),
        Order.aggregate([
          { $match: orderDateFilter },
          {
            $lookup: {
              from: "orderitems",
              localField: "_id",
              foreignField: "orderId",
              as: "items",
            },
          },
          { $unwind: "$items" },
          {
            $lookup: {
              from: "products",
              localField: "items.productId",
              foreignField: "_id",
              as: "product",
            },
          },
          { $unwind: "$product" },
          { $group: { _id: "$product.sellerId" } },
        ]),
      ]);

    const activeSellerIds = activeSellerIdsAgg.map((s) => s._id);

    const [
      orderStats,
      totalUsers,
      totalStores,
      pendingStores,
      topSellers,
      totalProducts,
      newProducts,
      totalRevenueStats,
      uniqueCustomersStats,
      productsShippedStats,
      ratingStats,
      topRatedProducts,
      lowStockProducts,
      outOfStockProducts,
      returnRequestsCount,
      disputesCount,
      revenueOverTime,
      orderOverTime,
      revenueByCategory,
      topProducts,
      recentOrdersRaw,
      recentUsersRaw,
      activeSellers,
      activeBuyers,
    ] = await Promise.all([
      Order.aggregate([
        { $match: orderDateFilter },
        { $group: { _id: "$status", count: { $sum: 1 } } },
        { $project: { status: "$_id", count: 1, _id: 0 } },
      ]),
      User.countDocuments({ role: { $ne: "admin" } }),
      Store.countDocuments({}),
      Store.countDocuments({ status: "pending" }),
      // Sửa lỗi join qua orderitems -> products -> users/stores
      Order.aggregate([
        { $match: { ...orderDateFilter, status: "shipped" } },
        {
          $lookup: {
            from: "orderitems",
            localField: "_id",
            foreignField: "orderId",
            as: "items",
          },
        },
        { $unwind: "$items" },
        {
          $lookup: {
            from: "products",
            localField: "items.productId",
            foreignField: "_id",
            as: "product",
          },
        },
        { $unwind: "$product" },
        {
          $group: {
            _id: "$product.sellerId",
            totalRevenue: {
              $sum: { $multiply: ["$items.quantity", "$items.unitPrice"] },
            },
            itemsSold: { $sum: "$items.quantity" },
            ordersSet: { $addToSet: "$_id" },
          },
        },
        {
          $lookup: {
            from: "users",
            localField: "_id",
            foreignField: "_id",
            as: "seller",
          },
        },
        { $unwind: { path: "$seller", preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: "stores",
            localField: "_id",
            foreignField: "sellerId",
            as: "store",
          },
        },
        { $unwind: { path: "$store", preserveNullAndEmptyArrays: true } },
        { $sort: { totalRevenue: -1 } },
        { $limit: 5 },
        {
          $project: {
            seller: { $ifNull: ["$seller.username", "seller"] },
            storeName: { $ifNull: ["$store.storeName", "$seller.username"] },
            totalRevenue: 1,
            itemsSold: 1,
            orderCount: { $size: "$ordersSet" },
            _id: 0,
          },
        },
      ]),
      Product.countDocuments({}),
      Product.countDocuments({
        createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      }),
      Order.aggregate([
        { $match: { ...orderDateFilter, status: "shipped" } },
        { $group: { _id: null, totalRevenue: { $sum: "$totalPrice" } } },
      ]),
      Order.aggregate([
        { $match: orderDateFilter },
        { $group: { _id: "$buyerId" } },
        { $count: "uniqueCustomers" },
      ]),
      Order.aggregate([
        { $match: { ...orderDateFilter, status: "shipped" } },
        {
          $lookup: {
            from: "orderitems",
            localField: "_id",
            foreignField: "orderId",
            as: "items",
          },
        },
        { $unwind: "$items" },
        { $group: { _id: null, productsShipped: { $sum: "$items.quantity" } } },
      ]),
      Review.aggregate([
        { $match: { ...createdFilter, parentId: null, rating: { $ne: null } } },
        {
          $group: {
            _id: null,
            averageRating: { $avg: "$rating" },
            totalReviews: { $sum: 1 },
          },
        },
      ]),
      Review.aggregate([
        { $match: { ...createdFilter, parentId: null, rating: { $ne: null } } },
        { $group: { _id: "$productId", avgRating: { $avg: "$rating" }, count: { $sum: 1 } } },
        {
          $lookup: {
            from: "products",
            localField: "_id",
            foreignField: "_id",
            as: "product",
          },
        },
        { $unwind: "$product" },
        { $sort: { avgRating: -1, count: -1 } },
        { $limit: 5 },
        {
          $project: {
            product: "$product.title",
            image: "$product.image",
            avgRating: { $toDouble: { $round: ["$avgRating", 1] } },
            reviewCount: "$count",
            _id: 0,
          },
        },
      ]),
      Inventory.aggregate([
        { $match: { quantity: { $lt: 20, $gt: 0 } } },
        {
          $lookup: {
            from: "products",
            localField: "productId",
            foreignField: "_id",
            as: "product",
          },
        },
        { $unwind: "$product" },
        { $sort: { quantity: 1 } },
        { $project: { product: "$product.title", image: "$product.image", quantity: 1, _id: 0 } },
      ]),
      Inventory.aggregate([
        { $match: { quantity: 0 } },
        {
          $lookup: {
            from: "products",
            localField: "productId",
            foreignField: "_id",
            as: "product",
          },
        },
        { $unwind: "$product" },
        { $project: { product: "$product.title", image: "$product.image", quantity: 1, _id: 0 } },
      ]),
      ReturnRequest.countDocuments({ status: "pending" }),
      Dispute.countDocuments({ status: { $in: ["open", "under_review"] } }),
      Order.aggregate([
        { $match: { ...orderDateFilter, status: "shipped" } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$orderDate" } },
            revenue: { $sum: "$totalPrice" },
          },
        },
        { $sort: { _id: 1 } },
        { $project: { date: "$_id", revenue: 1, _id: 0 } },
      ]),
      Order.aggregate([
        { $match: orderDateFilter },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$orderDate" } },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $project: { date: "$_id", orders: 1, _id: 0 } },
      ]),
      Order.aggregate([
        { $match: { ...orderDateFilter, status: "shipped" } },
        {
          $lookup: {
            from: "orderitems",
            localField: "_id",
            foreignField: "orderId",
            as: "items",
          },
        },
        { $unwind: "$items" },
        {
          $lookup: {
            from: "products",
            localField: "items.productId",
            foreignField: "_id",
            as: "product",
          },
        },
        { $unwind: "$product" },
        {
          $group: {
            _id: "$product.categoryId",
            value: {
              $sum: { $multiply: ["$items.quantity", "$items.unitPrice"] },
            },
          },
        },
        {
          $lookup: {
            from: "categories",
            localField: "_id",
            foreignField: "_id",
            as: "category",
          },
        },
        { $unwind: "$category" },
        { $sort: { value: -1 } },
        { $project: { name: "$category.name", value: 1, _id: 0 } },
      ]),
      Order.aggregate([
        { $match: { ...orderDateFilter, status: "shipped" } },
        {
          $lookup: {
            from: "orderitems",
            localField: "_id",
            foreignField: "orderId",
            as: "items",
          },
        },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.productId",
            quantity: { $sum: "$items.quantity" },
            revenue: {
              $sum: { $multiply: ["$items.quantity", "$items.unitPrice"] },
            },
          },
        },
        {
          $lookup: {
            from: "products",
            localField: "_id",
            foreignField: "_id",
            as: "product",
          },
        },
        { $unwind: "$product" },
        { $sort: { revenue: -1 } },
        { $limit: 5 },
        {
          $project: {
            productId: "$product._id",
            product: "$product.title",
            name: "$product.title",
            image: "$product.image",
            price: "$product.price",
            quantity: 1,
            sold: "$quantity",
            revenue: 1,
            _id: 0,
          },
        },
      ]),
      Order.find(orderDateFilter)
        .populate("buyerId", "username fullname email avatarURL")
        .sort({ orderDate: -1 })
        .limit(6)
        .lean(),
      User.find({ role: { $ne: "admin" } })
        .select("username fullname email role action accountStatus avatarURL createdAt")
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      User.countDocuments({ role: "seller", _id: { $in: activeSellerIds } }),
      User.countDocuments({ role: "buyer", _id: { $in: activeBuyerIds } }),
    ]);

    const orderStatus = {
      pending: 0,
      processing: 0,
      shipping: 0,
      shipped: 0,
      "failed to ship": 0,
      rejected: 0,
    };
    orderStats.forEach((stat) => {
      if (stat.status in orderStatus) {
        orderStatus[stat.status] = stat.count;
      } else {
        orderStatus[stat.status] = stat.count;
      }
    });

    const conversionRate = totalUsers
      ? Number(((activeBuyers / totalUsers) * 100).toFixed(1))
      : 0;

    const recentOrders = recentOrdersRaw.map((o) => ({
      _id: o._id,
      shortId: `#${String(o._id).slice(-8).toUpperCase()}`,
      buyerName: o.buyerId?.fullname || o.buyerId?.username || "Khách hàng",
      buyerEmail: o.buyerId?.email || "",
      totalPrice: o.totalPrice || 0,
      status: o.status || "pending",
      orderDate: o.orderDate || o.createdAt,
    }));

    const recentUsers = recentUsersRaw.map((u) => ({
      _id: u._id,
      username: u.username,
      fullname: u.fullname || u.username,
      email: u.email,
      role: u.role,
      action: u.action,
      accountStatus: u.accountStatus || "approved",
      avatarURL: u.avatarURL || "",
      createdAt: u.createdAt,
    }));

    res.status(200).json({
      success: true,
      summary: {
        totalRevenue: totalRevenueStats[0]?.totalRevenue || 0,
        totalOrders: orderStats.reduce((sum, stat) => sum + stat.count, 0),
        orderStatus,
        uniqueCustomers: uniqueCustomersStats[0]?.uniqueCustomers || 0,
        productsShipped: productsShippedStats[0]?.productsShipped || 0,
        totalUsers,
        totalStores,
        pendingStores,
        activeSellers,
        activeBuyers,
        conversionRate,
        totalProducts,
        newProducts,
      },
      topSellers,
      ratings: {
        averageRating: Number((ratingStats[0]?.averageRating || 0).toFixed(1)),
        totalReviews: ratingStats[0]?.totalReviews || 0,
        topRatedProducts,
      },
      stock: {
        lowStockProducts,
        outOfStockProducts,
      },
      returns: {
        returnRequestsCount,
        disputesCount,
      },
      trends: {
        revenueOverTime,
        orderOverTime,
      },
      insights: {
        revenueByCategory,
        topProducts,
        productsByCategory,
      },
      activities: {
        recentOrders,
        recentUsers,
      },
    });
  } catch (error) {
    handleError(res, error, "Lỗi khi lấy báo cáo dashboard");
  }
};
