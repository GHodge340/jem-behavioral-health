/* GET /api/availability — live weekly availability for the practice.
   Mirrors the client's deterministic seed so the UI and server agree, and
   can later swap the "booked" set for a real database. */
"use strict";

const OPEN_DAYS = [1, 2, 3, 4, 5];
const SLOTS = ["09:00", "10:00", "11:00", "13:00", "14:00", "15:00"];
const TZ = "America/New_York";

function isBooked(d, time) {
  const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${time}`;
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h % 100 < 40;
}
function fmt(t) {
  const [H, M] = t.split(":").map(Number);
  return `${((H + 11) % 12) + 1}:${String(M).padStart(2, "0")} ${H >= 12 ? "PM" : "AM"}`;
}

exports.handler = async (req, res) => {
  if (req.method !== "GET") {
    res.statusCode = 405;
    res.end("Method not allowed");
    return;
  }
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: TZ }));
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = [];
  for (let off = 0; off < 6; off++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + off);
    const dow = d.getDay();
    const open = OPEN_DAYS.includes(dow);
    days.push({
      name: d.toLocaleDateString("en-US", { weekday: "long", timeZone: TZ }),
      date: d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: TZ }),
      iso: d.toISOString().slice(0, 10),
      isToday: off === 0,
      isOpen: open,
      slots: open
        ? SLOTS.map((t) => ({ time: t, label: fmt(t), booked: isBooked(d, t) }))
        : [],
    });
  }
  res.statusCode = 200;
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify({ ok: true, timezone: TZ, days }));
};
