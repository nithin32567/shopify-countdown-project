import crypto from "crypto";


export const verifyProxy = (req, res, next) => {
    const { signature, ...params } = req.query;

    if (!signature) {
        console.warn("[Proxy Verification] Missing signature. This usually means it's not a valid Shopify Proxy request.");
        return res.status(401).send("Unauthorized");
    }

    const message = Object.keys(params)
        .sort()
        .map((key) => `${key}=${params[key]}`)
        .join("");

    const secret = process.env.SHOPIFY_API_SECRET || process.env.SHOPIFY_API_SECRET_KEY || "";

    if (!secret) {
        console.error("[Proxy Verification] ❌ CRITICAL: SHOPIFY_API_SECRET is missing from environment. Proxy verification will always fail.");
    }

    const generateHash = crypto
        .createHmac("sha256", secret)
        .update(message)
        .digest("hex");

    if (crypto.timingSafeEqual(Buffer.from(signature, "utf-8"), Buffer.from(generateHash, "utf-8"))) {
        console.log("[Proxy Verification] ✅ Success");
        return next();
    }

    console.error(`[Proxy Verification] ❌ HMAC Mismatch. 
      Message signed: ${message}
      Expected: ${generateHash}
      Received: ${signature}
      Secret available: ${secret ? "YES (masked: " + secret.substring(0, 4) + "****)" : "NO"}
      URL Path: ${req.path}`);

    return res.status(401).send("Unauthorized");
};
