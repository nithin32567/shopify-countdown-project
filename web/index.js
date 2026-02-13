import { join } from "path";
import { readFileSync } from "fs";
import express from "express";
import serveStatic from "serve-static";
import shopify from "./shopify.js";
import mongoose from "mongoose";
import cors from "cors";
import timerRoutes from "./routes/timerRoutes.js";
import privacyWebhookHandlers from "./privacy.js";
import dotenv from "dotenv";
dotenv.config();

const PORT = parseInt(process.env.BACKEND_PORT || process.env.PORT, 10);
const MONGO_URL = process.env.MONGODB_URI;

console.log(MONGO_URL, "mongo url=====>")
mongoose.connect(MONGO_URL)
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.error("Error connecting to MongoDB:", err));

const app = express();

app.get(shopify.config.auth.path, shopify.auth.begin());
app.get(
  shopify.config.auth.callbackPath,
  shopify.auth.callback(),
  shopify.redirectToShopifyOrAppRoot()
);

app.post(
  shopify.config.webhooks.path,
  shopify.processWebhooks({ webhookHandlers: privacyWebhookHandlers })
);

app.use("/api", cors(), (req, res, next) => {
  if (req.path.startsWith("/public")) {
    return timerRoutes(req, res, next);
  }
  next();
});

app.use(shopify.cspHeaders());

const IS_PROD = process.env.NODE_ENV === "production";
if (IS_PROD) {
  app.use(serveStatic(join(process.cwd(), "frontend", "dist"), { index: false }));
}

app.use("/api/*", shopify.validateAuthenticatedSession());
app.use(express.json());
app.use("/api", timerRoutes);

app.use("/*", shopify.ensureInstalledOnShop(), async (req, res, next) => {
  try {
    const indexPath = IS_PROD
      ? join(process.cwd(), "frontend", "dist", "index.html")
      : join(process.cwd(), "frontend", "index.html");

    let html = readFileSync(indexPath, "utf8");

    const apiKey = process.env.SHOPIFY_API_KEY || shopify.config.api.apiKey;
    html = html.replace("%VITE_SHOPIFY_API_KEY%", apiKey);

    return res
      .status(200)
      .set("Content-Type", "text/html")
      .send(html);
  } catch (e) {
    console.error("Error loading HTML:", e);
    res.status(500).send("Error loading app. Please make sure the frontend is built.");
  }
});

app.listen(PORT);