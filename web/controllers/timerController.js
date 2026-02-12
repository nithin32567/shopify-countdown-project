import Timer from "../models/Timer.js";
import shopify from "../shopify.js";

export const getPublicTimer = async (req, res) => {
  const { shop, productId } = req.query;

  if (!shop || !productId) {
    return res.status(400).json({ error: "Missing parameters" });
  }

  try {
    const now = new Date();
    const timer = await Timer.findOne({
      shop,
      productId,
      isActive: true,
      startDate: { $lte: now },
      endDate: { $gte: now },
    });

    if (!timer) {
      return res.status(404).json({ message: "No active timer found" });
    }

    res.status(200).json(timer);
  } catch (error) {
    console.error("Public API Error:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

export const createOrUpdateTimer = async (req, res) => {
  try {
    const session = res.locals.shopify.session;
    const { productId, startDate, endDate, title, design, urgency } = req.body;

    const timer = await Timer.findOneAndUpdate(
      { shop: session.shop, productId },
      {
        shop: session.shop,
        productId,
        startDate,
        endDate,
        title,
        design,
        urgency,
        isActive: true,
      },
      { new: true, upsert: true }
    );

    res.status(200).json(timer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getAllTimers = async (req, res) => {
  try {
    const session = res.locals.shopify.session;
    const timers = await Timer.find({ shop: session.shop });
    res.status(200).json(timers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteTimer = async (req, res) => {
  try {
    const session = res.locals.shopify.session;
    await Timer.deleteOne({ _id: req.params.id, shop: session.shop });
    res.status(200).json({ message: "Timer deleted" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};