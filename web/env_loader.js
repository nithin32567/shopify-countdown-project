import dotenv from "dotenv";
import { join } from "path";

const envPath = join(process.cwd(), ".env");
dotenv.config({ path: envPath });

console.log(`[ENV LOADER] Loaded env from ${envPath}`);
console.log(`[ENV LOADER] SHOPIFY_API_KEY: ${process.env.SHOPIFY_API_KEY ? "EXISTS" : "MISSING"}`);
console.log(`[ENV LOADER] SHOPIFY_API_SECRET: ${process.env.SHOPIFY_API_SECRET ? "EXISTS" : "MISSING"}`);
console.log(`[ENV LOADER] HOST: ${process.env.HOST ? process.env.HOST : "MISSING"}`);
