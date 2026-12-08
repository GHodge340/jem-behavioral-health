/* POST /api/emergency — emergency session request.
   Always notifies Vanessa (Telegram + email). If Stripe is configured,
   creates a Checkout session and returns a redirect URL for payment. */
"use strict";
const { deliver, stripeCheckout } = require("./_lib");

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}
function json(res, data, status = 200) {
  cors(res);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(data));
}

exports.handler = async (req, res) => {
  if (req.method === "OPTIONS") { cors(res); res.statusCode = 204; return res.end(); }
  if (req.method !== "POST") return json(res, { ok: false, error: "Method not allowed" }, 405);

  let body;
  try { body = JSON.parse(req.body || "{}"); }
  catch { return json(res, { ok: false, error: "Invalid JSON body" }, 400); }

  const f = (body && body.fields) || {};
  if (!f.name) return json(res, { ok: false, error: "Missing required field (name)" }, 400);

  // 1) Notify the practice immediately.
  const result = await deliver(body);

  // 2) Secure payment (optional). If Stripe isn't configured we still
  //    confirm the request was received but DON'T fake a charge.
  const amount = Number(f.feeUSD || 150);
  let checkoutUrl = null;
  let paymentStatus = "none";
  const stripe = await stripeCheckout({
    itemName: "JEM Behavioral Health — Urgent 30-min consultation",
    amountUSD: amount,
    email: f.email || "",
    clientRef: "jem-emergency-" + Date.now(),
  });
  if (stripe.ok && stripe.checkoutUrl) {
    checkoutUrl = stripe.checkoutUrl;
    paymentStatus = "checkout";
  } else if (stripe.error && /not configured/i.test(stripe.error)) {
    paymentStatus = "notify-only";
  } else {
    paymentStatus = "unavailable"; // key present but call failed — treat as notify-only
  }

  const delivered = result.delivered;
  return json(res, {
    // We report the request as handled even when the API has no channels,
    // because the client renders a full manual fallback (call/WhatsApp/email).
    ok: true,
    delivered,
    channels: result.channels,
    offline: !!result.offline,
    payment: { status: paymentStatus, amountUSD: amount },
    checkoutUrl,
    fallback: {
      phone: "(704) 267-6905",
      whatsapp: "https://wa.me/17042676905",
      email: "vgraham2782@gmail.com",
      crisis: "988",
    },
  });
};
