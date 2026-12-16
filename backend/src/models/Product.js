const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const productSchema = new Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    image: { type: String },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    sellerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    // Also used by public storefront listing (`listAllProducts`) as the active-listing visibility flag
    isAuction: { type: Boolean, default: false },
    auctionEndTime: { type: Date },
    status: {
      type: String,
      enum: ["available", "out_of_stock", "pending", "hidden"],
      default: "available",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);