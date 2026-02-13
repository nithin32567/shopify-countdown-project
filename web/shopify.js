import { LATEST_API_VERSION } from "@shopify/shopify-api";
import { shopifyApp } from "@shopify/shopify-app-express";
import { SQLiteSessionStorage } from "@shopify/shopify-app-session-storage-sqlite";
import { restResources } from "@shopify/shopify-api/rest/admin/2024-10";
import { join } from "path";

const DB_PATH = join(process.cwd(), "database.sqlite");

console.log("[DEBUG] shopify.js Env Keys:", Object.keys(process.env).filter(k => k.includes("SHOPIFY") || k === "HOST"));

const shopify = shopifyApp({
  api: {
    apiVersion: LATEST_API_VERSION,
    restResources,
    future: {
      customerAddressDefaultFix: true,
      lineItemBilling: true,
      unstable_managedPricingSupport: true,
    },
    billing: undefined,
  },
  auth: {
    path: "/api/auth",
    callbackPath: "/api/auth/callback",
  },
  webhooks: {
    path: "/api/webhooks",
  },
  // Use SQLite for persistence, ensure path is absolute
  sessionStorage: new SQLiteSessionStorage(DB_PATH),
});

export default shopify;
