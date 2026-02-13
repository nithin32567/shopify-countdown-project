import mongoose from "mongoose";
import "./env_loader.js";

const MONGO_URL = process.env.MONGODB_URI;

async function checkDB() {
    try {
        await mongoose.connect(MONGO_URL);
        console.log("Connected to MongoDB");

        const db = mongoose.connection.db;
        const collections = await db.listCollections().toArray();
        console.log("Collections:", collections.map(c => c.name));

        if (collections.find(c => c.name === "timers")) {
            const timers = await db.collection("timers").find({}).toArray();
            console.log("Timers count:", timers.length);
            timers.forEach(t => {
                console.log(`- Shop: ${t.shop}, Name: ${t.timerName}, Active: ${t.isActive}, Start: ${t.startDate}, End: ${t.endDate}, ProductId: ${t.productId}`);
            });
        } else {
            console.log("Timers collection NOT found.");
        }

        await mongoose.disconnect();
    } catch (err) {
        console.error("Error:", err);
    }
}

checkDB();
