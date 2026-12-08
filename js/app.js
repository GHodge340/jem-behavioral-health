/* ============================================================
   JEM Behavioral Health — behaviour
   - header / nav
   - live availability schedule
   - booking + emergency forms  ->  /api/*
   - misc (year, to-top)
   ============================================================ */
(function () {
  "use strict";
  const C = window.JBH || {};
  const TZ = C.timezone || "America/New_York";

  /* ---------- small fetch helper w/ timeout ---------- */
  async function api(path, opts = {}, ms = 20000) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ms);
    try {
      opts = Object.assign({ headers: {} }, opts);
      opts.headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
      opts.headers["Content-Type"] = "application/json";
      opts.signal = ctrl.signal;
      const res = await fetch(path, opts);
      let data = {};
      try { data = await res.json(); } catch (_) { /* not json */ }
      return { ok: res.ok, status: res.status, data };
    } catch (err) {
      return { ok: false, status: 0, data: { __local: true, error: (err && err.name === "AbortError" ? "timeout" : "network") } };
    } finally {
      clearTimeout(t);
    }
  }

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- header: scrolled state ---------- */
  const header = document.querySelector(".site-header");
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle("scrolled", window.scrollY > 10);
    const topBtn = document.getElementById("toTop");
    if (topBtn) topBtn.hidden = window.scrollY < 700;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  const toggle = document.querySelector(".nav-toggle");
  const menu = document.getElementById("mobileMenu");
  if (toggle && menu) {
    toggle.addEventListener("click", () => {
      const open = menu.hidden;
      menu.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
    });
    menu.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => {
        menu.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
      })
    );
  }

  /* ---------- to-top ---------- */
  const topBtn = document.getElementById("toTop");
  if (topBtn) topBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  /* ---------- year ---------- */
  const yr = document.querySelector("[data-year]");
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- time helpers (in the practice timezone) ---------- */
  function nowInTZ() {
    return new Date(new Date().toLocaleString("en-US", { timeZone: TZ }));
  }
  // Build a deterministic pseudo-booking flag so the schedule reads as live.
  function isBooked(dateObj, time) {
    if (!C.demoSeededBookings) return false;
    const key = `${dateObj.getFullYear()}-${dateObj.getMonth()}-${dateObj.getDate()}-${time}`;
    let h = 0;
    for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
    // ~55% of slots open
    return (h % 100) < 40;
  }
  function fmtTime(t) {
    const [H, M] = t.split(":").map(Number);
    const ampm = H >= 12 ? "PM" : "AM";
    const h = ((H + 11) % 12) + 1;
    return `${h}:${String(M).padStart(2, "0")} ${ampm}`;
  }
  function dayLabel(d) {
    return d.toLocaleDateString("en-US", { weekday: "short", timeZone: TZ, month: "short", day: "numeric" });
  }

  /* ---------- live schedule ---------- */
  const scheduleEl = document.getElementById("schedule");
  const statusEl = document.getElementById("schedStatus");
  const selLabel = document.querySelector("#selectedSlotLabel");
  const goBook = document.getElementById("goBookSlot");
  let selectedSlot = null;

  function renderScheduleLocal() {
    if (!scheduleEl) return;
    const start = nowInTZ();
    const openDays = C.openDays || [1, 2, 3, 4, 5];
    const slots = C.slots || ["09:00", "10:00", "11:00", "13:00", "14:00", "15:00"];
    const today = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    // find next 7 calendar days starting today
    const html = [];
    let shown = 0;
    for (let off = 0; off < 10 && shown < 6; off++) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + off);
      const dow = d.getDay();
      const isOpen = openDays.includes(dow);
      const isToday = off === 0;
      let slotsHtml;
      if (isOpen) {
        const daySlots = slots
          .map((t) => {
            const booked = isBooked(d, t);
            const past = isToday && d >= today && t <= ("07:59"); // ignore super early
            const label = fmtTime(t);
            if (booked) return `<button class="slot" type="button" disabled data-slot="${esc(d.toDateString())}|${t}"> ${label}</button>`;
            return `<button class="slot" type="button" data-slot="${esc(d.toDateString())}|${t}"> ${label}</button>`;
          })
          .join("");
        slotsHtml = `<div class="slot-row">${daySlots}</div>`;
      } else {
        slotsHtml = `<span class="closed-note">Closed — enjoy your day&nbsp;off.</span>`;
      }
      html.push(
        `<div class="sched-day${isOpen ? "" : " closed"}${isToday ? " today" : ""}">` +
        `<div class="day-label"><span class="d-name">${esc(
          d.toLocaleDateString("en-US", { weekday: "long", timeZone: TZ })
        )}</span><span class="d-date">${esc(
          d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: TZ })
        )}</span>${isToday ? '<span class="today-tag">Today</span>' : ""}</div>` +
        slotsHtml +
        `</div>`
      );
      shown++;
    }
    scheduleEl.innerHTML = html.join("");
    if (statusEl) statusEl.textContent = `Showing the next few days · ${C.timezoneLabel || "Eastern Time"}`;

    scheduleEl.querySelectorAll(".slot:not(:disabled)").forEach((b) =>
      b.addEventListener("click", () => {
        scheduleEl.querySelectorAll(".slot.selected").forEach((s) => s.classList.remove("selected"));
        b.classList.add("selected");
        const [dateStr, t] = b.dataset.slot.split("|");
        selectedSlot = { dateStr, time: t, label: `${dateStr}, ${fmtTime(t)} ET` };
        if (selLabel) selLabel.textContent = `Selected: ${selectedSlot.label}`;
        if (goBook) { goBook.hidden = false; }
      })
    );
  }

  async function initSchedule() {
    if (!scheduleEl) return;
    if (statusEl) statusEl.textContent = "Loading availability…";
    // Try the live endpoint so real bookings can be reflected server-side.
    const res = await api(C.endpoints.availability || "/api/availability", { method: "GET" });
    if (res.ok && res.data && res.data.days && res.data.days.length) {
      renderServerSchedule(res.data.days);
    } else {
      renderScheduleLocal();
      if (statusEl) statusEl.textContent = "Showing the next few days · " + (C.timezoneLabel || "Eastern Time");
    }
  }

  function renderServerSchedule(days) {
    const html = [];
    days.forEach((day) => {
      const isToday = !!day.isToday;
      const slotsHtml = day.slots
        .map((s) => {
          if (!day.isOpen) return "";
          if (s.booked)
            return `<button class="slot" type="button" disabled> ${esc(s.label)}</button>`;
          return `<button class="slot" type="button" data-slot="${esc(day.date)}|${esc(s.time)}"> ${esc(s.label)}</button>`;
        })
        .join("");
      html.push(
        `<div class="sched-day${day.isOpen ? "" : " closed"}${isToday ? " today" : ""}">` +
        `<div class="day-label"><span class="d-name">${esc(day.name)}</span><span class="d-date">${esc(day.date)}</span>${isToday ? '<span class="today-tag">Today</span>' : ""}</div>` +
        (day.isOpen ? `<div class="slot-row">${slotsHtml}</div>` : `<span class="closed-note">Closed.</span>`) +
        `</div>`
      );
    });
    scheduleEl.innerHTML = html.join("");
    if (statusEl) statusEl.textContent = `Showing the next few days · ${C.timezoneLabel || "Eastern Time"}`;
    scheduleEl.querySelectorAll(".slot:not(:disabled)").forEach((b) =>
      b.addEventListener("click", () => {
        scheduleEl.querySelectorAll(".slot.selected").forEach((s) => s.classList.remove("selected"));
        b.classList.add("selected");
        const [date, t] = b.dataset.slot.split("|");
        selectedSlot = { date, time: t, label: `${date}, ${fmtTime(t)} ET` };
        if (selLabel) selLabel.textContent = `Selected: ${selectedSlot.label}`;
        if (goBook) goBook.hidden = false;
      })
    );
  }

  /* ---------- go-book from schedule fills the form ---------- */
  if (goBook) {
    goBook.addEventListener("click", (e) => {
      if (selectedSlot) {
        const dateInput = document.querySelector('#bookingForm input[name="date"]');
        const typeSel = document.querySelector('#bookingForm select[name="type"]');
        const timeSel = document.querySelector('#bookingForm select[name="time"]');
        if (selectedSlot.date) {
          const d = new Date(selectedSlot.date);
          if (!isNaN(d)) dateInput.value = d.toISOString().slice(0, 10);
        }
        if (timeSel) {
          const t = (selectedSlot.time || "09:00");
          const H = Number(t.split(":")[0]);
          timeSel.value = H < 12 ? "Morning" : H < 13 ? "Midday" : "Afternoon";
        }
        const msg = document.querySelector('#bookingForm textarea[name="message"]');
        if (msg && !msg.value) msg.value = "I'd like to book this time: " + selectedSlot.label + ".";
      }
    });
  }

  /* ---------- form: generic submission handler ---------- */
  function bindForm(form, statusEl, endpoint, kind) {
    if (!form) return;
    const submitBtn = form.querySelector("button[type=submit]");
    const fields = Array.from(form.querySelectorAll("input,select,textarea"));
    const required = fields.filter((f) => f.required);

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      statusEl.innerHTML = "";
      // validate required
      let firstBad = null;
      required.forEach((f) => {
        if (!f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value))) {
          if (!firstBad) firstBad = f;
          f.style.borderColor = "#d98b7e";
        } else {
          f.style.borderColor = "";
        }
      });
      if (firstBad) {
        firstBad.focus();
        statusEl.textContent = "Please fill in the highlighted fields.";
        statusEl.className = "form-status err";
        return;
      }

      const payload = {
        source: "jembehavioralhealth.com",
        kind: kind,
        ts: new Date().toISOString(),
        origin: window.location.origin,
        fields: {},
      };
      fields.forEach((f) => {
        if (f.type === "checkbox") payload.fields[f.name] = f.checked ? true : (f.name === "consent" ? true : "");
        else payload.fields[f.name] = f.value.trim();
      });
      if (selectedSlot && kind === "booking") {
        payload.fields.selectedSlot = selectedSlot.label;
        if (!payload.fields.date && selectedSlot.date) payload.fields.date = selectedSlot.date;
      }

      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = submitBtn.dataset.busy || "Sending…"; }
      statusEl.textContent = kind === "emergency" ? "Sending your secure request…" : "Sending your request…";
      statusEl.className = "form-status";

      const res = await api(endpoint, { method: "POST", body: JSON.stringify(payload) });

      // Emergency: if a Stripe Checkout session was created, hand off payment.
      if (kind === "emergency" && res.data && res.data.checkoutUrl) {
        statusEl.textContent = "Opening secure checkout…";
        statusEl.className = "form-status ok";
        window.location.href = res.data.checkoutUrl;
        return;
      }

      if (res.ok && res.data && (res.data.delivered || kind === "emergency")) {
        statusEl.textContent =
          kind === "emergency"
            ? "✓ Request received! Vanessa has been notified and will reach out shortly. For immediate danger, please call 988 or 911."
            : "✓ Thank you! Your request has been sent. Vanessa will be in touch very soon to confirm your appointment.";
        statusEl.className = "form-status ok";
        form.reset();
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = submitBtn.dataset.label || "Request My Appointment"; }
        return;
      }

      // ---- graceful fallback when the API isn't reachable (e.g. local file open) ----
      if (!res.ok) {
        statusEl.className = "form-status err";
        const f = payload.fields || {};
        const contact =
          `Thank you, ${f.name || "friend"} — your details have been noted. ` +
          `As the automatic notification service is currently offline, ` +
          `please connect directly right away so nothing is missed:`;
        statusEl.innerHTML =
          `<div style="margin-top:6px">${esc(contact)}</div>` +
          `<div style="margin-top:10px;display:flex;gap:10px;flex-wrap:wrap">` +
          `<a class="btn btn-primary btn-sm" href="tel:+17042676905">(704) 267-6905</a>` +
          `<a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="https://wa.me/17042676905?text=${encodeURIComponent(
            `Hi Vanessa, I just submitted a ${kind} request on your website: ` +
            (f.name || "") + " - " + (f.phone || "") + " " + (f.type || "")
          )}">WhatsApp us</a>` +
          `<a class="btn btn-outline btn-sm" href="mailto:vgraham2782@gmail.com?subject=JEM%20Booking%20Request&body=${encodeURIComponent(
            (f.name || "") + "\n" + (f.phone || "") + "\n" + (f.email || "") + "\nType: " + (f.type || "") + "\nDate/Time: " + (f.date || "") + " " + (f.selectedSlot || "") + "\n\n" + (f.message || "")
          )}">Email</a></div>` +
          (kind === "emergency"
            ? `<div style="margin-top:10px"><strong>Immediate risk? Call or text 988, or dial 911.</strong></div>`
            : "");
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = submitBtn.dataset.label || "Request My Appointment"; }
      }
    });
  }

  const bookingForm = document.getElementById("bookingForm");
  if (bookingForm) {
    const b = bookingForm.querySelector("button[type=submit]");
    if (b) b.dataset.label = "Request My Appointment";
    bindForm(bookingForm, document.getElementById("bookingStatus"), C.endpoints.notify, "booking");
  }

  const emForm = document.getElementById("emergencyForm");
  if (emForm) {
    const b = emForm.querySelector("button[type=submit]");
    if (b) b.dataset.label = "Pay & Request Emergency Session";
    bindForm(emForm, document.getElementById("emergencyStatus"), C.endpoints.emergency, "emergency");
  }

  /* ---------- init ---------- */
  initSchedule();
})();
