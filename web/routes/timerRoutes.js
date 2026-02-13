import express from "express";
import {
  createTimer,
  getAllTimers,
  getTimerById,
  updateTimer,
  deleteTimer,
  toggleTimer,
} from "../controllers/timerController.js";

const router = express.Router();

// ============================================
// ADMIN ROUTES — Require Shopify session auth
// ============================================
router.post("/timers", createTimer);
router.get("/timers", getAllTimers);
router.get("/timers/:id", getTimerById);
router.put("/timers/:id", updateTimer);
router.delete("/timers/:id", deleteTimer);
router.patch("/timers/:id/toggle", toggleTimer);

export default router;