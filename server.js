/* ============================================================
   Local development server for JEM Behavioral Health.
   Serves the static site and runs the same api/* handlers that
   Vercel uses in production — so `npm run dev` behaves identically.

     $ npm install
     $ npm run dev          # http://localhost:5000

   Load credentials before starting (optional):
     set -a; source ../telegram.env; set +a
   ============================================================ */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const url = require("url");

const ROOT = __dirname;
const PORT = process.env.PORT || 5000;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
};

const API = {
  "/api/notify": require("./api/notify"),
  "/api/emergency": require("./api/emergency"),
  "/api/availability": require("./api/availability"),
};

function sendJSON(res, data, status = 200) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => { data += c; if (data.length > 1e6) req.destroy(); });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

async function serveStatic(res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === "/" || rel === "") rel = "/index.html";
  // Prevent path traversal
  rel = rel.replace(/^\/+/, "");
  const safe = path.normalize(rel).replace(/^(\.\.[\/\\])+/, "");
  const filePath = path.join(ROOT, safe);
  if (!filePath.startsWith(ROOT)) { res.statusCode = 403; res.end("Forbidden"); return; }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      // SPA fallback to index for unknown non-asset routes
      const fallback = path.join(ROOT, "index.html");
      if (fs.existsSync(fallback)) {
        res.setHeader("Content-Type", MIME[".html"]);
        fs.createReadStream(fallback).pipe(res);
      } else {
        res.statusCode = 404; res.end("Not found");
      }
      return;
    }
    res.setHeader("Content-Type", MIME[path.extname(filePath)] || "application/octet-stream");
    if (/\.(jpg|jpeg|png|avif|svg|ico|webp|js|css)$/.test(filePath)) res.setHeader("Cache-Control", "public, max-age=3600");
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url, "http://localhost").pathname;

  if (pathname in API) {
    let body = req.method === "POST" ? await readBody(req) : "";
    // Simulate a minimal Express-style res for the handlers
    const handler = API[pathname];
    handler.handler(
      { method: req.method, headers: req.headers, body },
      res,
      req
    );
    return;
  }

  await serveStatic(res, pathname);
});

server.listen(PORT, () => {
  const tg = !!process.env.TELEGRAM_BOT_TOKEN;
  const smt = !!process.env.SMTP_USER;
  console.log(
    [
      `✅  JEM Behavioral Health — local server`,
      `    →  http://localhost:${PORT}`,
      `    Telegram: ${tg ? "configured" : "NOT set (TELEGRAM_BOT_TOKEN)"}`,
      `    SMTP:     ${smt ? "configured" : "NOT set (SMTP_USER / SMTP_PASS)"}`,
      `    Stripe:   ${process.env.STRIPE_SECRET_KEY ? "configured" : "not set"}`,
    ].join("\n")
  );
});
