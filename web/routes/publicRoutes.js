import express from "express";
import { getActivePublicTimer } from "../controllers/timerController.js";

const router = express.Router();

router.get("/active", getActivePublicTimer);

export default router;
