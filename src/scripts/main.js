// @ts-check
// Page behaviour: sticky header, language switcher, contact modal + EmailJS form.
// Bundled and minified by site-kit (esbuild). Translated strings and the EmailJS
// IDs come from the JSON block <script id="site-data"> rendered into every page.
import emailjs from "@emailjs/browser";

/**
 * @typedef {object} SiteData
 * @property {{ serviceId: string, templateId: string, publicKey: string }} emailjs
 * @property {{ rateLimitStatus: string, sending: string, successMsg: string,
 *   errorMsg: string, typePrivate: string, typeCompany: string }} t
 */

const dataEl = document.getElementById("site-data");
/** @type {SiteData} */
const data = JSON.parse(dataEl ? dataEl.textContent || "{}" : "{}");

const RATE_LIMIT = { max: 3, windowMs: 86400000, key: "_cf_sends" };
const SEND_TIMEOUT_MS = 20000;

/** @param {string} id */
function byId(id) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} missing`);
  return el;
}

/** @param {string} id */
function inputValue(id) {
  return /** @type {HTMLInputElement} */ (byId(id)).value;
}

// ─── Header & language switcher ─────────────────────────────────────────────

function handleScroll() {
  const header = document.querySelector("header");
  if (header) header.classList.toggle("sticky-header", window.scrollY > 0);
}

window.addEventListener("scroll", handleScroll);
handleScroll();

// Option values are relative URLs, so switching works on any host or sub-path.
const languageDropdown = /** @type {HTMLSelectElement | null} */ (
  document.getElementById("languageDropdown")
);
languageDropdown?.addEventListener("change", () => {
  window.location.href = new URL(languageDropdown.value, window.location.href).href;
});

// ─── Contact modal ──────────────────────────────────────────────────────────

let currentContactType = "privat";

function openContactModal() {
  const modal = byId("contactModal");
  modal.classList.remove("hidden", "closing");
  modal.classList.add("flex");
  document.body.style.overflow = "hidden";
  hideContactFallback();
  if (isRateLimited()) showContactFallback(data.t.rateLimitStatus);
}

function closeContactModal() {
  const modal = byId("contactModal");
  modal.classList.add("closing");
  setTimeout(() => {
    modal.classList.add("hidden");
    modal.classList.remove("flex", "closing");
    document.body.style.overflow = "";
  }, 150);
}

// Shown whenever sending visibly fails (local 3/day limit, EmailJS error
// response, offline, timeout): points to direct email.
/** @param {string} message */
function showContactFallback(message) {
  const box = byId("contactFallback");
  byId("contactFallbackText").textContent = message;
  box.classList.remove("hidden");
  box.scrollIntoView({ block: "nearest" });
}

function hideContactFallback() {
  byId("contactFallback").classList.add("hidden");
}

function readSends() {
  try {
    return JSON.parse(localStorage.getItem(RATE_LIMIT.key) || '{"c":0,"t":0}');
  } catch {
    return { c: 0, t: 0 };
  }
}

function isRateLimited() {
  const sends = readSends();
  if (Date.now() - sends.t > RATE_LIMIT.windowMs) return false;
  return sends.c >= RATE_LIMIT.max;
}

function recordSend() {
  try {
    const sends = readSends();
    const now = Date.now();
    if (now - sends.t > RATE_LIMIT.windowMs) {
      sends.c = 0;
      sends.t = now;
    }
    sends.c++;
    if (!sends.t) sends.t = now;
    localStorage.setItem(RATE_LIMIT.key, JSON.stringify(sends));
  } catch {
    // storage unavailable (private mode): no client-side limit
  }
}

/** @param {string} type "privat" | "firma" */
function setContactType(type) {
  currentContactType = type;
  const active = "bg-[#0C2556] text-white";
  const inactive = "bg-white text-[#0C2556]";
  const btnPrivat = byId("btnPrivat");
  const btnFirma = byId("btnFirma");
  const [on, off] = type === "privat" ? [btnPrivat, btnFirma] : [btnFirma, btnPrivat];
  on.className = on.className.replace(inactive, active);
  off.className = off.className.replace(active, inactive);

  byId("privatFields").classList.toggle("hidden", type !== "privat");
  byId("firmaFields").classList.toggle("hidden", type === "privat");
  /** @type {HTMLInputElement} */ (byId("firstName")).required = type === "privat";
  /** @type {HTMLInputElement} */ (byId("lastName")).required = type === "privat";
  /** @type {HTMLInputElement} */ (byId("companyName")).required = type !== "privat";
}

const submitBtn = /** @type {HTMLButtonElement} */ (byId("contactSubmitBtn"));
const submitLabel = (submitBtn.textContent || "").trim();

/** @param {SubmitEvent} e */
function submitContactForm(e) {
  e.preventDefault();
  const status = byId("contactStatus");
  status.classList.add("hidden");
  hideContactFallback();

  if (isRateLimited()) {
    showContactFallback(data.t.rateLimitStatus);
    return;
  }

  submitBtn.disabled = true;
  const spinner = document.createElement("span");
  spinner.className = "contact-spinner mr-2";
  submitBtn.replaceChildren(spinner, ` ${data.t.sending}`);

  const isPrivate = currentContactType === "privat";
  const params = {
    type: isPrivate ? data.t.typePrivate : data.t.typeCompany,
    name: isPrivate ? `${inputValue("firstName")} ${inputValue("lastName")}` : "",
    company: isPrivate ? "" : inputValue("companyName"),
    website: isPrivate ? "" : inputValue("companyWebsite"),
    email: inputValue("contactEmail"),
    phone: inputValue("contactPhone"),
    message: inputValue("contactMessage"),
    time: new Date().toLocaleString(document.documentElement.lang),
  };

  // EmailJS has no safe way to check the remaining quota from the browser, so
  // any error response (or no answer within 20 s) shows the direct-email
  // fallback. The form input is kept. Unverified: whether EmailJS answers
  // over-quota requests with an error or a silent 200.
  const timeout = new Promise((_, reject) => {
    setTimeout(() => reject(new Error("timeout")), SEND_TIMEOUT_MS);
  });

  Promise.race([
    emailjs.send(data.emailjs.serviceId, data.emailjs.templateId, params, {
      publicKey: data.emailjs.publicKey,
    }),
    timeout,
  ])
    .then(
      () => {
        recordSend();
        byId("contactStatusText").textContent = data.t.successMsg;
        status.classList.remove("hidden");
        /** @type {HTMLFormElement} */ (byId("contactForm")).reset();
        setContactType("privat");
        setTimeout(() => {
          closeContactModal();
          status.classList.add("hidden");
        }, 2500);
      },
      (err) => {
        console.warn("Contact form: sending failed", err);
        showContactFallback(data.t.errorMsg);
      },
    )
    .finally(() => {
      submitBtn.disabled = false;
      submitBtn.textContent = submitLabel;
    });
}

// ─── Wiring (data attributes instead of inline handlers) ────────────────────

document.addEventListener("click", (e) => {
  const target = /** @type {Element} */ (e.target);
  const typeBtn = target.closest("[data-contact-type]");
  if (typeBtn) {
    setContactType(typeBtn.getAttribute("data-contact-type") || "privat");
  } else if (target.closest("[data-contact-open]")) {
    openContactModal();
  } else if (target.closest("[data-contact-close]")) {
    closeContactModal();
  }
});

byId("contactForm").addEventListener("submit", (e) => submitContactForm(/** @type {SubmitEvent} */ (e)));

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeContactModal();
});
