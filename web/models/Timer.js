import mongoose from "mongoose";

const TimerSchema = new mongoose.Schema({
  shop: {
    type: String,
    required: true,
    index: true,
  },
  productId: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    default: "Hurry! Offer ends in:",
  },
  startDate: {
    type: Date,
    required: true,
  },
  endDate: {
    type: Date,
    required: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },

  urgency: {
    enabled: { type: Boolean, default: false },
  }
}, { timestamps: true });

TimerSchema.index({ shop: 1, productId: 1 }, { unique: true });

export default mongoose.model("Timer", TimerSchema);