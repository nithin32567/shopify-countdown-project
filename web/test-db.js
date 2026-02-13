import shopify from "./shopify.js";

try {
    console.log("Testing SQLite storage...");
    const session = await shopify.config.sessionStorage.loadSession("test");
    console.log("SQLite storage seems okay (even if session is null):", session);
} catch (err) {
    console.error("SQLite storage error:", err);
}
process.exit(0);
