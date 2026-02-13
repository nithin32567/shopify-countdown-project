import mongoose from "mongoose";

const TimerSchema = new mongoose.Schema({
  shop: { type: String, required: true, index: true },
  productId: { type: String, required: true },
  title: { type: String, default: "Hurry! Offer ends in:" },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  isActive: { type: Boolean, default: true },
  design: {
    backgroundColor: { type: String, default: "#000000" },
    textColor: { type: String, default: "#FFFFFF" },
    fontSize: { type: Number, default: 16 },
  }
}, { timestamps: true });

export default mongoose.model("Timer", TimerSchema);
