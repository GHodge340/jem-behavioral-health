# JEM Behavioral Health — Professional Telehealth Website

A fast, calm, mobile-first patient site for **Vanessa Graham, MSN, APRN, PMHNP-BC, FNP-C**.
Built around a sky/wellness aesthetic with easy booking, a live availability grid, a
same-day **emergency** flow with secure payment, and **instant notifications to your phone**.

> Live preview (while running): `leonard-judges-connections-games.trycloudflare.com`
> Source: `github.com/GHodge340/jem-behavioral-health`

---

## What's included
- **Design** — clean, professional, calming (soft sky/teal palette, Fraunces + Inter,
  smooth scroll-reveal, accessible forms). Inspired by southernmentalitync / ccpsychiatry /
  solarimentalhealth / peacefulaura.
- **Hero** with your photo, "Board-Certified PMHNP", and dual CTAs.
- **Your story / approach** + an "Every stage of life deserves steady, caring mental health support" band.
- **6 service cards** (Anxiety, Depression, ADHD, Bipolar, PTSD, Dual-diagnosis) + medication management.
- **Live Schedule** — real-time availability grid (East Central / NC) with open vs. booked slots and a one-click "Book" that pre-fills the booking form.
- **Emergency section** — clear crisis-first language (988) + **"Pay & Request Emergency Session"** (Stripe Secure Checkout) that pings you instantly.
- **Booking form** — with required-consent checkbox, sends to Telegram **+** email.
- **Reviews**, **FAQ (accordion)**, **Contact** (phone / email / WhatsApp / text), and footer.
- **Notifications** — every booking, emergency, or contact request lands on your phone (Telegram) and email in real time.

## Stack
- Static HTML + CSS + vanilla JS (no framework, no build step, loads instantly).
- Node.js `api/` handlers (deployable to **Vercel** as serverless functions, or run locally).
- Optional Stripe Checkout for emergency payments.

## Local development
```bash
cd website
npm install
export $(grep -v '^#' ../.env | xargs)   # or your env
npm run dev                              # http://localhost:3000
```

## Live booking notifications
The app calls `POST /api/book` / `POST /api/emergency` / `POST /api/contact`.
Each handler:
1. Sends a **Telegram** message (with a WhatsApp tap-to-chat link) to `TELEGRAM_CHAT_ID`.
2. Sends a **SMTP email** (nodemailer) to `BOOKING_MAIL_TO`.
3. (Emergency only, if `STRIPE_SECRET_KEY` is set) creates a Stripe Checkout Session and returns its URL.

### Setting up the required credentials
- **Telegram:** create a bot with [@BotFather](https://t.me/BotFather) → copy the token into `TELEGRAM_BOT_TOKEN`. Add the bot to your own account and find your chat id for `TELEGRAM_CHAT_ID`.
- **Email:** any SMTP (Gmail app-password, or a provider). Fill `SMTP_*` and `BOOKING_MAIL_TO`.
- **Stripe (optional):** create an account, add a "Emergency session" product, paste your `pk_live_...` into `STRIPE_SECRET_KEY` (or wire your own checkout).

## Deploying to Vercel
1. Push this folder to a GitHub repo (or use the existing one).
2. In [Vercel](https://vercel.com) → *New Project* → import the repo.
3. Framework preset: **Other**. Build command: *(leave blank)*. Root directory: `website/`.
   - Vercel auto-detects `api/*.js` as serverless functions and serves the static site. `vercel.json` sets cache/security headers.
4. Add the **Environment Variables** listed in `.env.example` (Production + Preview).
5. Deploy, then claim your domain (e.g. `jembehavioralhealth.com`) via *Settings → Domains*.

> Tip: keep the live preview server up by running `npm run dev` anywhere (or `forever pm2`), or just rely on Vercel.

## Customizing
- **Content / phone / email / hours:** edit `index.html` (and `js/data.js` for the availability slot times).
- **Availability slots / demo bookings:** edit `SLOT_TIMES` and `demoBooked` in `js/data.js`. The grid is generated from there — no HTML editing needed.
- **Colors / fonts:** top of `css/styles.css` (`:root`).
- **Logo & photo:** `assets/logo.png`, `assets/vanessa.jpg`.

## Files
```
index.html            single-page site
css/styles.css        design system + responsive layout
js/app.js             interactivity (forms, schedule, faq)
js/data.js            slot times + demo bookings (easy to edit)
api/notify.js         POST /api/book , /api/contact  → Telegram + email
api/emergency.js      POST /api/emergency            → Telegram + email (+Stripe)
api/_lib.js           shared Telegram/SMTP/WhatsApp helpers
server.js             local Node server (static + api routes)
serverless.js         Vercel adapter for the api handlers
vercel.json           Vercel cache/security config
.env.example          copy to .env / Vercel env vars
```
