/* ============================================================
   JEM Behavioral Health — site configuration
   Single source of truth for contact details, scheduling and
   the emergency-booking flow. Read by js/app.js (client).
   ============================================================ */
window.JBH = {
  name: "JEM Behavioral Health",
  clinician: "Vanessa Graham, MSN, APRN, PMHNP-BC",
  clinicianShort: "Vanessa Graham, PMHNP-BC",

  // --- Contact channels ---
  phone: "704-267-6905",
  phoneHref: "tel:+17042676905",
  email: "vgraham2782@gmail.com",
  emailHref: "mailto:vgraham2782@gmail.com",
  whatsappNumber: "17042676905",   // international format, digits only
  whatsapp: "https://wa.me/17042676905?text=" +
            encodeURIComponent("Hi Vanessa, I found JEM Behavioral Health online and I'd like to book an appointment."),
  locationLabel: "Serving patients across North Carolina · Telehealth statewide",

  // --- Scheduling (Eastern Time, used to build the live schedule) ---
  timezone: "America/New_York",
  timezoneLabel: "Eastern Time",
  // Days open (0=Sun). Closed Sundays.
  openDays: [1, 2, 3, 4, 5],
  // Standard slot times offered per day (24h "HH:MM").
  slots: ["09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"],
  // Number of days ahead to look when building "next availables".
  lookaheadDays: 14,
  // Demo: mark a deterministic subset of slots as already taken so the
  // schedule reads as live. (Deterministic — no external dependency.)
  demoSeededBookings: true,

  // --- Emergency booking / payment ---
  emergency: {
    durationMin: 30,
    // Suggested rate shown to the patient (informational; real charge is
    // handled by the Stripe Checkout session created server-side).
    suggestedFeeUSD: 150,
    paymentUrlFallback: "",   // optional static Stripe Payment Link fallback
  },

  // --- API endpoints (relative — same origin on Vercel) ---
  endpoints: {
    notify: "/api/notify",        // booking + contact  -> Telegram + email
    availability: "/api/availability",
    emergency: "/api/emergency",  // -> Stripe Checkout (or request)
  },
};
