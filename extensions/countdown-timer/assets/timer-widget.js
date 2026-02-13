/**
 * Countdown Timer Storefront Widget (Preact Version)
 * 
 * A lightweight Preact application for the Shopify Theme App Extension.
 * Fetches the active timer from the backend and renders a reactive countdown.
 */

import { h, render } from 'https://esm.sh/preact@10.19.2';
import { useState, useEffect, useMemo } from 'https://esm.sh/preact@10.19.2/hooks';
import htm from 'https://esm.sh/htm@3.1.1';

const html = htm.bind(h);

const SIZE_MAP = {
  Small: {
    titleSize: "13px",
    countdownSize: "22px",
    descSize: "11px",
    padding: "10px 16px",
    borderRadius: "8px",
    unitBoxSize: "48px",
  },
  Medium: {
    titleSize: "15px",
    countdownSize: "28px",
    descSize: "13px",
    padding: "14px 22px",
    borderRadius: "12px",
    unitBoxSize: "60px",
  },
  Large: {
    titleSize: "18px",
    countdownSize: "36px",
    descSize: "15px",
    padding: "18px 28px",
    borderRadius: "14px",
    unitBoxSize: "72px",
  },
};

function TimerWidget({ shop, productId, appUrl }) {
  const [timerData, setTimerData] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchTimer() {
      try {
        // Using Shopify App Proxy for secure, seamless data fetching
        // Shopify automatically appends 'shop', 'timestamp', 'signature', etc.
        let apiEndpoint = `/apps/timer/active`;

        if (productId) {
          // If on a product page, pass the product ID to check for specific timers
          apiEndpoint += `?productId=gid://shopify/Product/${productId}`;
        }
        const response = await fetch(apiEndpoint);
        console.log("[Countdown Timer] API Response Status:", response.status);
        if (response.ok) {
          const data = await response.json();
          console.log("[Countdown Timer] Timer Data received:", data);
          setTimerData(data);
          const end = new Date(data.endDate).getTime();
          const remaining = Math.max(0, end - Date.now());
          console.log("[Countdown Timer] Remaining time (ms):", remaining);
          setTimeLeft(remaining);
        } else {
          console.warn("[Countdown Timer] No active timer returned from API.");
        }
      } catch (err) {
        console.error("[Countdown Timer] Fetch error:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchTimer();
  }, [shop, productId, appUrl]);

  useEffect(() => {
    if (!timerData || timeLeft <= 0) return;

    const interval = setInterval(() => {
      const end = new Date(timerData.endDate).getTime();
      const distance = Math.max(0, end - Date.now());
      setTimeLeft(distance);
      if (distance <= 0) clearInterval(interval);
    }, 1000);

    return () => clearInterval(interval);
  }, [timerData, timeLeft]);

  if (loading) return null;

  if (!timerData || timeLeft <= 0) {
    if (!loading) {
      console.log("[Countdown Timer] Rendering nothing. Reason:", !timerData ? "No data" : "Timer expired/Date error");
    }
    return null;
  }

  const {
    timerName,
    promotionDescription,
    timerColor = "#FF5733",
    timerSize = "Medium",
    timerPosition = "Top",
    urgencyNotification = "None",
  } = timerData;

  const sizeConfig = SIZE_MAP[timerSize] || SIZE_MAP["Medium"];
  const isUrgent = urgencyNotification === "Color pulse" && timeLeft < 5 * 60 * 1000;

  const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
  const hours = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

  const pad = (n) => String(n).padStart(2, "0");

  const wrapperStyle = {
    background: `linear-gradient(145deg, ${timerColor}, ${adjustColor(timerColor, -40)})`,
    padding: sizeConfig.padding,
    borderRadius: sizeConfig.borderRadius,
    textAlign: "center",
    fontFamily: "'Outfit', 'Inter', -apple-system, sans-serif",
    color: "#ffffff",
    boxShadow: "0 10px 30px rgba(0,0,0,0.2), inset 0 1px 1px rgba(255,255,255,0.2)",
    border: isUrgent ? "2px solid rgba(255,255,255,0.8)" : "1px solid rgba(255,255,255,0.1)",
    transition: "all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
    maxWidth: "600px",
    margin: "16px auto",
    position: timerPosition === "Bottom" ? "fixed" : "relative",
    bottom: timerPosition === "Bottom" ? "16px" : "auto", // Floating effect if bottom
    left: timerPosition === "Bottom" ? "20px" : "auto",
    right: timerPosition === "Bottom" ? "20px" : "auto",
    zIndex: timerPosition === "Bottom" ? "9999" : "auto",
    backdropFilter: "blur(8px)",
  };

  return html`
        <div class="ct-wrapper ${isUrgent ? 'ct-urgent-pulse' : ''}" style=${wrapperStyle}>
            <div style=${{
      fontSize: sizeConfig.descSize,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: "2px",
      opacity: 0.95,
      marginBottom: "4px",
      textShadow: "0 2px 4px rgba(0,0,0,0.1)"
    }}>Hurry! Limited Time Offer</div>

            ${promotionDescription && html`
                <p style=${{
        margin: "0 0 12px 0",
        fontSize: sizeConfig.descSize,
        opacity: 0.9,
        fontWeight: "400",
        lineHeight: "1.4"
      }}>${promotionDescription}</p>
            `}

            <div style=${{
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      gap: "12px",
      margin: "12px 0",
    }}>
                <${UnitBox} label="DAYS" value=${pad(days)} sizeConfig=${sizeConfig} />
                <span style=${{ fontSize: sizeConfig.countdownSize, fontWeight: 300, opacity: 0.5, marginTop: "-10px" }}>:</span>
                <${UnitBox} label="HRS" value=${pad(hours)} sizeConfig=${sizeConfig} />
                <span style=${{ fontSize: sizeConfig.countdownSize, fontWeight: 300, opacity: 0.5, marginTop: "-10px" }}>:</span>
                <${UnitBox} label="MIN" value=${pad(minutes)} sizeConfig=${sizeConfig} />
                <span style=${{ fontSize: sizeConfig.countdownSize, fontWeight: 300, opacity: 0.5, marginTop: "-10px" }}>:</span>
                <${UnitBox} label="SEC" value=${pad(seconds)} sizeConfig=${sizeConfig} />
            </div>

            <div style=${{
      marginTop: "8px",
      fontSize: sizeConfig.descSize,
      fontWeight: "600",
      opacity: 0.8,
      letterSpacing: "0.5px"
    }}>${timerName}</div>
        </div>
    `;
}

function UnitBox({ label, value, sizeConfig }) {
  return html`
        <div style=${{
      background: "rgba(255,255,255,0.12)",
      border: "1px solid rgba(255,255,255,0.1)",
      borderRadius: "12px",
      padding: "8px 4px",
      minWidth: sizeConfig.unitBoxSize,
      textAlign: "center",
      boxShadow: "0 4px 15px rgba(0,0,0,0.1)"
    }}>
            <div style=${{
      fontSize: sizeConfig.countdownSize,
      fontWeight: "800",
      lineHeight: "1",
      letterSpacing: "1px",
      fontVariantNumeric: "tabular-nums"
    }}>${value}</div>
            <div style=${{
      fontSize: "10px",
      textTransform: "uppercase",
      letterSpacing: "1px",
      opacity: 0.7,
      fontWeight: "700",
      marginTop: "4px"
    }}>${label}</div>
        </div>
    `;
}

// ─── Utilities ───────────────────────────────────────
function adjustColor(hex, amount) {
  let color = hex.replace("#", "");
  if (color.length === 3) {
    color = color[0] + color[0] + color[1] + color[1] + color[2] + color[2];
  }
  const num = parseInt(color, 16);
  let r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + amount));
  let g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  let b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// ─── Initialize ──────────────────────────────────────
const container = document.getElementById("countdown-timer-widget");
if (container) {
  const { shop, productId, appUrl } = container.dataset;
  render(html`<${TimerWidget} shop=${shop} productId=${productId} appUrl=${appUrl} />`, container);
}