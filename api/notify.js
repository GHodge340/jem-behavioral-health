/* POST /api/notify — booking & contact requests.
   Delivers via Telegram + SMTP email. Succeeds if any channel delivers. */
"use strict";
const { deliver } = require("./_lib");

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

  if (!body || !body.fields || !body.fields.name) {
    return json(res, { ok: false, error: "Missing required field (name)" }, 400);
  }

  const result = await deliver(body);
  if (result.delivered) {
    return json(res, { ok: true, delivered: true, channels: result.channels });
  }
  return json(
    res,
    {
      ok: false,
      delivered: false,
      offline: !!result.offline,
      errors: result.errors,
      fallback: {
        phone: "(704) 267-6905",
        whatsapp: "https://wa.me/17042676905",
        email: "vgraham2782@gmail.com",
      },
    },
    200 // keep 200 so the client's fallback UI can render cleanly
  );
};
