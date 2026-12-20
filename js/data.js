/* ============================================================================
   JEM Behavioral Health — site configuration
   Single source of truth for contact, scheduling, and emergency info.
   ========================================================================== */

const JBH = {
  site: "JEM Behavioral Health",
  clinician: "Vanessa Graham, MSN, APRN, FNP-C, PMHNP-BC",
  credentials: {
    nprn: "102756",
    phone: "(704) 267-6905",
    tags: ["PMHNP-BC", "FNP-C", "MSN, APRN"],
  },

  /* ---------- Primary contact ----------
     office  = business line shown first everywhere (confirm final digits w/ Vanessa)
     direct  = Vanessa's direct line (also receives text)
     email   = business inbox (confirm w/ Vanessa)
     WhatsApp has been removed from the site per feedback. */
  contact: {
    officePhone: "(980) 555-0134",
    officeTel: "tel:+19805550134",
    phone: "(704) 267-6905",
    tel: "tel:+17042676905",
    sms: "sms:+17042676905",
    email: "office@jembehavioralhealth.com",
  },

  /* JEM is a telehealth-ONLY practice: no in-person, same-day, or urgent care. */
  careModel: {
    telehealthOnly: true,
    sameDay: false,
    inPerson: false,
    disclaimer:
      "JEM Behavioral Health is a telehealth-only mental health practice and is not an emergency service. " +
      "We do not provide in-person care, same-day appointments, or urgent services. " +
      "If you are in crisis or having thoughts of self-harm, call or text 988, or text HOME to 741741. " +
      "If this is a medical emergency, call 911 or go to the nearest emergency room.",
    crisisResources: [
      { label: "988 Suicide & Crisis Lifeline", action: "tel:988", hint: "call or text, free, 24/7" },
      { label: "Crisis Text Line", action: "sms:741741&body=HOME", hint: "text HOME to 741741" },
      { label: "911", action: "tel:911", hint: "medical emergency" },
      { label: "Nearest emergency room", action: "", hint: "walk in any time" },
    ],
  },

  /* Upcoming appointment availability (telehealth visit times).
     The serverless /api/availability endpoint can override these with a
     live DB if configured; otherwise this list is what's published. */
  availability: {
    timezone: "America/New_York",
    timezoneLabel: "Eastern Time",
    openDays: [1, 2, 3, 4, 5, 6],           /* open Mon–Sat, closed Sunday */
    slots: [
      "08:30", "09:00", "09:30", "10:00",
      "11:00", "13:00", "14:00", "15:00",
    ],
    _namedSlots: [
      { date: "Mon, Dec 22", time: "9:00 AM", type: "new" },
      { date: "Mon, Dec 22", time: "1:30 PM", type: "new" },
      { date: "Tue, Dec 23", time: "10:00 AM", type: "follow" },
      { date: "Wed, Dec 24", time: "11:00 AM", type: "new" },
      { date: "Thu, Dec 25", time: "2:00 PM", type: "new" },
      { date: "Fri, Dec 26", time: "8:30 AM", type: "follow" },
      { date: "Mon, Dec 29", time: "3:00 PM", type: "new" },
      { date: "Tue, Dec 30", time: "9:30 AM", type: "new" },
    ],
  },

  /* Convenience access for app.js (reads C.slots / C.openDays / C.timezoneLabel) */
  openDays: [1, 2, 3, 4, 5, 6],
  slots: [
    "08:30", "09:00", "09:30", "10:00",
    "11:00", "13:00", "14:00", "15:00",
  ],
  timezoneLabel: "Eastern Time",

  /* Serverless API endpoints (kept for app.js) */
  endpoints: {
    availability: "/api/availability",
    notify: "/api/notify",
  },

  /* Booking form — primary contact path (call/email/text office) */
  bookingDefaults: {
    types: [
      "New patient evaluation",
      "Follow-up / medication management",
      "Diagnostic evaluation",
      "ADHD evaluation or management",
      "Telehealth visit — not sure which",
      "Something else",
    ],
  },

  /* Pricing (self-pay / cash). Insurance verified per-plan; superbills provided.
     Confirm final figures with Vanessa before launch. */
  pricing: {
    newPatient: { minutes: "50", cash: "$295" },
    followUp: { minutes: "20–30", cash: "$135" },
    insurance: [
      "Major NC insurance plans accepted — we verify before your first visit",
      "Direct insurance billing, superbills for out-of-network reimbursement",
      "Self-pay welcome: card, cash, HSA/FSA",
    ],
  },
};
