import express from "express";
import {
  createOrUpdateTimer,
  getAllTimers,
  deleteTimer,
  getPublicTimer
} from "../controllers/timerController.js";

const router = express.Router();

router.get("/public/timer", getPublicTimer);


router.post("/timers", createOrUpdateTimer);
router.get("/timers", getAllTimers);
router.delete("/timers/:id", deleteTimer);

export default router;