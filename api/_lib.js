/* ============================================================
   Shared helpers for the Vercel serverless functions.
   Delivery: Telegram (primary) + SMTP email (secondary).
   A request is considered successful if AT LEAST ONE channel delivers.
   Never throws for delivery issues — always resolves with status.
   ============================================================ */
"use strict";

const TELEGRAM_API = "https://api.telegram.org/bot";

/** Send a formatted message to Telegram. Returns {ok, error?}. */
async function sendTelegram(text, { botToken, chatId } = {}) {
  const token = botToken || process.env.TELEGRAM_BOT_TOKEN;
  const chat = chatId || process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return { ok: false, skipped: true, error: "Telegram not configured" };
  try {
    const res = await fetch(`${TELEGRAM_API}${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chat,
        text: String(text).slice(0, 3800),
        parse_mode: "HTML",
        disable_web_page_preview: true,
        // Deliver to a specific phone contact if provided (best-effort).
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      return { ok: false, error: `Telegram ${res.status}: ${data.description || "unknown"}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

/** Send an email via SMTP (nodemailer). Returns {ok, error?}. */
async function sendEmail({ subject, html, text } = {}) {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) return { ok: false, skipped: true, error: "SMTP not configured" };

  let transporter;
  try {
    const nodemailer = require("nodemailer");
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.zoho.com",
      port: Number(process.env.SMTP_PORT || 465),
      secure: (process.env.SMTP_SECURE || "true") !== "false",
      auth: { user, pass },
    });
  } catch (err) {
    return { ok: false, error: "nodemailer unavailable: " + err.message };
  }

  try {
    const to = process.env.BOOKING_MAIL_TO || "vgraham2782@gmail.com";
    const from = process.env.BOOKING_FROM_NAME
      ? `"${process.env.BOOKING_FROM_NAME}" <${user}>`
      : user;
    await transporter.sendMail({
      from,
      to,
      subject: subject || "New booking request",
      html: html || text || "",
      text: text || "",
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

const esc = (s) =>
  String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** Build a human-readable summary used for both Telegram (HTML) and email. */
function buildMessage(payload) {
  const f = payload.fields || {};
  const kind = (payload.kind || "booking").toUpperCase();
  const lines = [
    "",
    `<b>${kind === "EMERGENCY" ? "🚨 " : "📅 "}${kind === "EMERGENCY" ? "EMERGENCY" : "BOOKING"} REQUEST — JEM Behavioral Health</b>`,
    `<b>Name:</b> ${esc(f.name || "—")}`,
    `<b>Phone:</b> ${esc(f.phone || "—")}`,
    `<b>Email:</b> ${esc(f.email || "—")}`,
  ];
  if (f.type) lines.push(`<b>Type:</b> ${esc(f.type)}`);
  const when = [f.date, [f.time, f.selectedSlot].filter(Boolean).join(" ")].filter(Boolean).join(" · ");
  if (when) lines.push(`<b>Preferred time:</b> ${esc(when)}`);
  if (f.notes) lines.push(`<b>Urgent need:</b> ${esc(f.notes)}`);
  if (f.message) lines.push(`<b>Message:</b> ${esc(f.message)}`);
  if (f.notifyWhatsApp) lines.push(`<i>Consented to WhatsApp for scheduling.</i>`);
  if (f.consent) lines.push(`<i>✔ Patient consent on file.</i>`);

  const text = lines.map((l) => l.replace(/<\/?b>/g, "").replace(/<\/?i>/g, ""));
  return {
    html: `<div style="font-family:Arial,sans-serif;line-height:1.6">${lines.join("<br/>")}</div>
           <hr/><small>Received ${new Date().toUTCString()}${payload.origin ? ` · from ${esc(payload.origin)}` : ""}</small>`,
    text: text.join("\n"),
    subject:
      `${kind === "EMERGENCY" ? "🚨 URGENT:" : ""} JEM Behavioral Health — ${esc(f.name || "new")} (${esc(f.phone || "no phone")})`,
  };
}

/**
 * Deliver a booking/emergency request over every configured channel.
 * Resolves { delivered, channels, errors } where `delivered` is true if at least one worked.
 */
async function deliver(payload) {
  const { html, text, subject } = buildMessage(payload);
  const channels = [];
  const errors = [];

  const telegram = await sendTelegram(text);
  if (telegram.ok) channels.push("telegram");
  else errors.push("telegram: " + (telegram.error || "failed"));

  const email = await sendEmail({ subject, html, text });
  if (email.ok) channels.push("email");
  else errors.push("email: " + (email.error || "failed"));

  const delivered = channels.length > 0;
  return {
    delivered,
    channels,
    errors,
    // Convenience: if nothing is configured we still tell the caller "offline"
    // rather than "failed with no info".
    offline: !delivered && errors.every((e) => /not configured/i.test(e)),
  };
}

/** Create a Stripe Checkout session (raw HTTPS — no SDK required). */
async function stripeCheckout({ itemName, amountUSD, currency = "usd", email, clientRef }) {
  const key = process.env.STRIPE_SECRET_KEY;
  const domain = (process.env.PUBLIC_URL || "https://jembehavioralhealth.com").replace(/\/$/, "") || "https://jembehavioralhealth.com";
  if (!key) return { ok: false, error: "Stripe not configured" };
  try {
    const body = new URLSearchParams({
      "mode": "payment",
      "success_url": domain + "/?paid=1",
      "cancel_url": domain + "/#emergency",
      "client_reference_id": clientRef || "jem-booking",
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": currency,
      "line_items[0][price_data][unit_amount]": String(Math.round(amountUSD * 100)),
      "line_items[0][price_data][product_data][name]": itemName,
    });
    if (email) body.set("prefilled[customer[email]", email);

    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: `Stripe ${res.status}: ${data.error && data.error.message}` };
    return { ok: true, checkoutUrl: data.url };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

module.exports = { sendTelegram, sendEmail, buildMessage, deliver, stripeCheckout };
