import mongoose from "mongoose";

const TimerSchema = new mongoose.Schema(
  {
    shop: {
      type: String,
      required: true,
      index: true,
    },
    timerName: {
      type: String,
      required: [true, "Timer name is required"],
      trim: true,
    },
    startDate: {
      type: Date,
      required: [true, "Start date is required"],
    },
    endDate: {
      type: Date,
      required: [true, "End date is required"],
      validate: {
        validator: function (value) {
          return value > this.startDate;
        },
        message: "End date must be after start date",
      },
    },
    promotionDescription: {
      type: String,
      default: "",
      trim: true,
    },
    timerColor: {
      type: String,
      default: "#FF5733",
      match: [/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/, "Must be a valid hex color"],
    },
    timerSize: {
      type: String,
      enum: ["Small", "Medium", "Large"],
      default: "Medium",
    },
    timerPosition: {
      type: String,
      enum: ["Top", "Bottom"],
      default: "Top",
    },
    urgencyNotification: {
      type: String,
      enum: ["None", "Color pulse"],
      default: "None",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    productId: {
      type: String,
      default: null, // null means it's a global timer
    },
    productTitle: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

// Virtual field: compute if timer is currently active based on dates
TimerSchema.virtual("status").get(function () {
  const now = new Date();
  if (now < this.startDate) return "Scheduled";
  if (now >= this.startDate && now <= this.endDate) return "Active";
  return "Expired";
});

// Ensure virtuals are included in JSON output
TimerSchema.set("toJSON", { virtuals: true });
TimerSchema.set("toObject", { virtuals: true });

TimerSchema.index({ shop: 1, productId: 1, isActive: 1, startDate: 1, endDate: 1 });

export default mongoose.model("Timer", TimerSchema);