import "./env_loader.js";
import { join } from "path";
import { readFileSync } from "fs";
import express from "express";
import serveStatic from "serve-static";
import shopify from "./shopify.js";
import mongoose from "mongoose";
import cors from "cors";
import timerRoutes from "./routes/timerRoutes.js";
import publicRoutes from "./routes/publicRoutes.js";
import privacyWebhookHandlers from "./privacy.js";
import compression from "compression";
import { createServer } from "vite";
import { verifyProxy } from "./middleware/verifyProxy.js";

const PORT = parseInt(process.env.BACKEND_PORT || process.env.PORT || "3000", 10);
const MONGO_URL = process.env.MONGODB_URI;

console.log(`[DEBUG] Backend starting. Port: ${PORT}`);
console.log(`[DEBUG] ENV CHECK: HOST: ${process.env.HOST}, API_KEY: ${process.env.SHOPIFY_API_KEY ? "EXISTS" : "MISSING"}, API_SECRET: ${process.env.SHOPIFY_API_SECRET ? "EXISTS" : "MISSING"}`);

if (!MONGO_URL) {
  console.error("[DEBUG] CRITICAL: MONGODB_URI is not defined in .env!");
}

console.log("[DEBUG] Env Keys:", Object.keys(process.env).filter(k => k.includes("SHOPIFY") || k === "HOST"));

mongoose.connect(MONGO_URL)
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.error("Error connecting to MongoDB:", err));

const app = express();

app.use((req, res, next) => {
  const reqId = Math.random().toString(36).substring(7);
  req.reqId = reqId;
  console.log(`[DEBUG][${reqId}] Request: ${req.method} ${req.url}`);
  next();
});

// Request monitor middleware
app.use((req, res, next) => {
  const start = Date.now();
  const reqId = Math.random().toString(36).substring(7);
  console.log(`[DEBUG][${reqId}] START: ${req.method} ${req.url}`);

  const timeoutHandle = setTimeout(() => {
    console.error(`[DEBUG][${reqId}] !!! HANG DETECTED after 15s !!! This middleware/stage did not complete.`);
  }, 15000);

  res.on("finish", () => {
    clearTimeout(timeoutHandle);
    const duration = Date.now() - start;
    console.log(`[DEBUG][${reqId}] FINISH: ${res.statusCode} (${duration}ms)`);
  });

  req.reqId = reqId;
  next();
});

app.get(shopify.config.auth.path, (req, res, next) => {
  console.log("[DEBUG] Auth begin for shop:", req.query.shop);
  next();
}, shopify.auth.begin());

app.get(
  shopify.config.auth.callbackPath,
  (req, res, next) => {
    console.log("[DEBUG] Auth callback received");
    next();
  },
  shopify.auth.callback(),
  shopify.redirectToShopifyOrAppRoot()
);

app.post(
  shopify.config.webhooks.path,
  shopify.processWebhooks({ webhookHandlers: privacyWebhookHandlers })
);

app.use((req, res, next) => { console.log(`[DEBUG][${req.reqId}] Step: Before CSP`); next(); });
app.use(shopify.cspHeaders());
app.use((req, res, next) => { console.log(`[DEBUG][${req.reqId}] Step: Before Compression`); next(); });
app.use(compression());
app.use((req, res, next) => { console.log(`[DEBUG][${req.reqId}] Step: Before JSON`); next(); });
app.use(express.json());
app.use((req, res, next) => { console.log(`[DEBUG][${req.reqId}] Step: After JSON`); next(); });

const IS_PROD = process.env.NODE_ENV === "production";

let vite;
if (!IS_PROD) {
  console.log("Starting Vite in middleware mode...");
  try {
    // Import the React plugin for Vite
    const react = (await import("@vitejs/plugin-react")).default;

    vite = await createServer({
      configFile: false, // Don't load frontend/vite.config.js — we configure everything here
      plugins: [react()],
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: "custom",
      root: join(process.cwd(), "frontend"),
      resolve: {
        preserveSymlinks: true,
      },
    });

    // Monkey-patch Vite's internal host check to always pass
    // This is needed because Cloudflare tunnel hostnames change every restart
    const originalMiddlewareHandler = vite.middlewares.handle.bind(vite.middlewares);

    app.use((req, res, next) => {
      console.log(`[DEBUG][${req.reqId}] Step: Entering Vite`);
      // Override Host header to bypass Vite's allowedHosts security check
      const originalHost = req.headers.host;
      const originalAuthority = req.headers[":authority"];
      req.headers.host = "localhost";
      req.headers[":authority"] = "localhost";
      vite.middlewares(req, res, () => {
        // Restore original headers for downstream handlers
        req.headers.host = originalHost;
        if (originalAuthority) {
          req.headers[":authority"] = originalAuthority;
        } else {
          delete req.headers[":authority"];
        }
        console.log(`[DEBUG][${req.reqId}] Step: Exiting Vite`);
        next();
      });
    });
    console.log("Vite middleware loaded.");
  } catch (err) {
    console.error("Vite creation failed:", err);
  }
} else {
  app.use(serveStatic(join(process.cwd(), "frontend", "dist"), { index: false }));
}

app.get("/api/test", (req, res) => res.send("Backend is alive"));

// Public storefront API — no session auth, CORS enabled
app.use("/api/public", cors(), publicRoutes);

// Shopify App Proxy — Secure tunnel for storefront
// We verify that the request is actually coming from Shopify
app.use("/api/proxy", verifyProxy, publicRoutes);

// Session validation for all other /api/* routes (admin)
app.use("/api/*", (req, res, next) => {
  console.log(`[DEBUG] Validating session for ${req.url}`);
  next();
}, shopify.validateAuthenticatedSession());

// Authenticated admin API routes
app.use("/api", timerRoutes);

app.get("/*", (req, res, next) => {
  console.log(`[DEBUG][${req.reqId}] Step: Reached final route handler`);
  next();
}, shopify.ensureInstalledOnShop(), async (req, res, next) => {
  try {
    const indexPath = !IS_PROD
      ? join(process.cwd(), "frontend", "index.html")
      : join(process.cwd(), "frontend", "dist", "index.html");

    console.log("[DEBUG] Serving HTML from:", indexPath);
    let html = readFileSync(indexPath, "utf8");

    if (vite) {
      console.log("[DEBUG] Transforming HTML via Vite...");
      try {
        html = await vite.transformIndexHtml("/index.html", html);
      } catch (viteError) {
        console.error("[DEBUG] Vite Transformation Error:", viteError);
        // Continue with untransformed HTML if Vite fails
      }
    }

    const apiKey = process.env.SHOPIFY_API_KEY || shopify.config.api.apiKey;
    const host = req.query.host || "";

    console.log("[DEBUG] Setup: API Key exists:", !!apiKey, "Host exists:", !!host);

    html = html.replace(/%VITE_SHOPIFY_API_KEY%/g, apiKey || "");

    // Inject dev scripts if not in production
    const devScripts = !IS_PROD
      ? '<script type="module" src="/dev_embed.js"></script>'
      : '';
    html = html.replace('<!-- VITE_DEV_SCRIPTS -->', devScripts);

    // Inject HOST parameter if it's missing in the script (though CDN App Bridge should handle it)
    // Sometimes explicit injection helps

    res.status(200).set("Content-Type", "text/html").send(html);
  } catch (e) {
    console.error("[DEBUG] Error loading HTML catch block:", e);
    res.status(500).send(`Error loading app: ${e.message}\nStack: ${e.stack}`);
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

app.use((err, req, res, next) => {
  console.error("[DEBUG] Unhandled Error middleware caught:", err);
  res.status(500).send("Critical Error: " + err.message);
});