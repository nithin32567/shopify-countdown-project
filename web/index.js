import { join } from "path";
import { readFileSync } from "fs";
import express from "express";
import serveStatic from "serve-static";
import shopify from "./shopify.js";
import mongoose from "mongoose";
import cors from "cors";
import timerRoutes from "./routes/timerRoutes.js";

const PORT = parseInt(process.env.BACKEND_PORT || process.env.PORT, 10);

const MONGO_URL = process.env.MONGODB_URI;
mongoose.connect(MONGO_URL)
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.error("Error:", err));

const app = express();

app.use("/api", cors(), (req, res, next) => {
  if (req.path.startsWith("/public")) {
    return timerRoutes(req, res, next);
  }
  next();
});

app.use(shopify.cspHeaders());
app.use(serveStatic(shopify.config.auth.path, { index: false }));

app.use("/*", shopify.ensureInstalledOnShop(), async (req, res, next) => {
  return res
    .status(200)
    .set("Content-Type", "text/html")
    .send(readFileSync(join(process.cwd(), "frontend", "dist", "index.html")));
});

app.use(shopify.validateAuthenticatedSession());
app.use(express.json());

app.use("/api", timerRoutes);

app.listen(PORT);