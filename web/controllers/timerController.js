import Timer from "../models/Timer.js";

export const getActivePublicTimer = async (req, res) => {
  let { shop, productId } = req.query;

  if (Array.isArray(shop)) shop = shop[0];

  console.log(`[Proxy API] Fetching timer for shop: ${shop}, product: ${productId}`);

  if (!shop) {
    console.warn("[Proxy API] Missing shop parameter");
    return res.status(400).json({ error: "Missing 'shop' query parameter" });
  }

  try {
    const now = new Date();

    const startCheckDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const query = {
      shop,
      isActive: true,
      startDate: { $lte: startCheckDate },
      endDate: { $gte: now },
    };

    const allTimers = await Timer.find({ shop });
    console.log(`[Proxy API] Total timers for ${shop}: ${allTimers.length}`);
    allTimers.forEach(t => {
      console.log(`- Timer: "${t.timerName}", Active: ${t.isActive}, Start: ${t.startDate}, End: ${t.endDate}, Product: ${t.productId}`);
    });
    console.log(`[Proxy API] Current "now" time: ${now.toISOString()}`);

    let timer;
    if (productId) {
      timer = await Timer.findOne({ ...query, productId }).sort({ createdAt: -1 });
    }

    if (!timer) {
      timer = await Timer.findOne({ ...query, productId: null }).sort({ createdAt: -1 });
    }

    if (!timer) {
      return res.status(404).json({ message: "No active timer found" });
    }

    res.status(200).json({
      timerName: timer.timerName,
      endDate: timer.endDate,
      promotionDescription: timer.promotionDescription,
      timerColor: timer.timerColor,
      timerSize: timer.timerSize,
      timerPosition: timer.timerPosition,
      urgencyNotification: timer.urgencyNotification,
      status: timer.status,
    });
  } catch (error) {
    console.error("Public Timer API Error:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
};


export const createTimer = async (req, res) => {
  try {
    const session = res.locals.shopify.session;
    const {
      timerName,
      startDate,
      endDate,
      promotionDescription,
      timerColor,
      timerSize,
      timerPosition,
      urgencyNotification,
      productId,
      productTitle,
    } = req.body;

    if (!timerName || !startDate || !endDate) {
      return res.status(400).json({ error: "timerName, startDate, and endDate are required" });
    }

    const timer = new Timer({
      shop: session.shop,
      timerName,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      promotionDescription: promotionDescription || "",
      timerColor: timerColor || "#FF5733",
      timerSize: timerSize || "Medium",
      timerPosition: timerPosition || "Top",
      urgencyNotification: urgencyNotification || "None",
      productId: productId || null,
      productTitle: productTitle || "",
    });

    await timer.save();
    res.status(201).json(timer);
  } catch (error) {
    console.error("Create Timer Error:", error);
    res.status(500).json({ error: error.message });
  }
};

export const getAllTimers = async (req, res) => {
  try {
    const session = res.locals.shopify.session;
    const timers = await Timer.find({ shop: session.shop }).sort({ createdAt: -1 });
    res.status(200).json(timers);
  } catch (error) {
    console.error("Get All Timers Error:", error);
    res.status(500).json({ error: error.message });
  }
};

export const getTimerById = async (req, res) => {
  try {
    const session = res.locals.shopify.session;
    const timer = await Timer.findOne({ _id: req.params.id, shop: session.shop });

    if (!timer) {
      return res.status(404).json({ error: "Timer not found" });
    }

    res.status(200).json(timer);
  } catch (error) {
    console.error("Get Timer Error:", error);
    res.status(500).json({ error: error.message });
  }
};

export const updateTimer = async (req, res) => {
  try {
    const session = res.locals.shopify.session;
    const timer = await Timer.findOne({ _id: req.params.id, shop: session.shop });

    if (!timer) {
      return res.status(404).json({ error: "Timer not found" });
    }

    const {
      timerName,
      startDate,
      endDate,
      promotionDescription,
      timerColor,
      timerSize,
      timerPosition,
      urgencyNotification,
      isActive,
      productId,
      productTitle,
    } = req.body;

    if (timerName !== undefined) timer.timerName = timerName;
    if (startDate !== undefined) timer.startDate = new Date(startDate);
    if (endDate !== undefined) timer.endDate = new Date(endDate);
    if (promotionDescription !== undefined) timer.promotionDescription = promotionDescription;
    if (timerColor !== undefined) timer.timerColor = timerColor;
    if (timerSize !== undefined) timer.timerSize = timerSize;
    if (timerPosition !== undefined) timer.timerPosition = timerPosition;
    if (urgencyNotification !== undefined) timer.urgencyNotification = urgencyNotification;
    if (isActive !== undefined) timer.isActive = isActive;
    if (productId !== undefined) timer.productId = productId;
    if (productTitle !== undefined) timer.productTitle = productTitle;

    await timer.save();
    res.status(200).json(timer);
  } catch (error) {
    console.error("Update Timer Error:", error);
    res.status(500).json({ error: error.message });
  }
};

export const deleteTimer = async (req, res) => {
  try {
    const session = res.locals.shopify.session;
    const result = await Timer.deleteOne({ _id: req.params.id, shop: session.shop });

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: "Timer not found" });
    }

    res.status(200).json({ message: "Timer deleted successfully" });
  } catch (error) {
    console.error("Delete Timer Error:", error);
    res.status(500).json({ error: error.message });
  }
};

export const toggleTimer = async (req, res) => {
  try {
    const session = res.locals.shopify.session;
    const timer = await Timer.findOne({ _id: req.params.id, shop: session.shop });

    if (!timer) {
      return res.status(404).json({ error: "Timer not found" });
    }

    timer.isActive = !timer.isActive;
    await timer.save();

    res.status(200).json(timer);
  } catch (error) {
    console.error("Toggle Timer Error:", error);
    res.status(500).json({ error: error.message });
  }
};