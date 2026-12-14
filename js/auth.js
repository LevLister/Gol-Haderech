// Account UI: sign-up / log-in modal, header user menu, "my trips".
import { TEAMS, TEAM, DEST, COMPETITIONS } from "./data.js";
import { currentUser, onAuth, signUp, signIn, signOut, resetPassword, getProfile, listTrips, deleteTrip, heError } from "./store.js";
import { crest } from "./logos.js";

let user = null;
let profile = null;
let pending = null; // resolve() of a requireAuth() call waiting for the user to sign in
const listeners = [];
const h = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export const getUser = () => user;

export async function initAuth(onChange) {
  if (onChange) listeners.push(onChange);
  document.body.insertAdjacentHTML("beforeend", `<div class="modal-back" id="authModal" hidden><div class="modal" role="dialog" aria-modal="true" aria-labelledby="authTitle"></div></div>`);
  document.getElementById("authModal").addEventListener("click", (e) => { if (e.target.id === "authModal") closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });
  user = await currentUser();
  if (user) profile = await getProfile();
  renderHeader();
  onAuth(async (u) => {
    const changed = (u?.id || null) !== (user?.id || null);
    user = u; profile = u ? await getProfile() : null;
    renderHeader();
    if (changed) listeners.forEach(fn => fn(user));
  });
}

function renderHeader() {
  const el = document.getElementById("authArea");
  if (!el) return;
  if (!user) {
    el.innerHTML = `<button class="btn small ghost" id="loginBtn">התחברות</button><button class="btn small" id="signupBtn">הרשמה</button>`;
    el.querySelector("#loginBtn").onclick = () => openAuth("login");
    el.querySelector("#signupBtn").onclick = () => openAuth("signup");
    return;
  }
  const name = profile?.full_name || user.email.split("@")[0];
  const fav = profile?.favorite_team && TEAM[profile.favorite_team] ? crest(profile.favorite_team, "crest sm") : "👤";
  el.innerHTML = `<div class="user-menu"><button class="user-chip" id="userChip" aria-haspopup="true">${fav}<span>${h(name)}</span>▾</button>
    <div class="user-drop" id="userDrop" hidden>
      <div class="ud-mail">${h(user.email)}</div>
      <button id="myTripsBtn">🧳 הטיולים שלי</button>
      <button id="logoutBtn">התנתקות</button>
    </div></div>`;
  const drop = el.querySelector("#userDrop");
  el.querySelector("#userChip").onclick = (e) => { e.stopPropagation(); drop.hidden = !drop.hidden; };
  document.addEventListener("click", () => { drop.hidden = true; }, { once: true });
  el.querySelector("#logoutBtn").onclick = async () => { await signOut(); };
  el.querySelector("#myTripsBtn").onclick = () => openMyTrips();
}

// Resolves with the user once signed in (opens the modal if needed). Resolves null if the user closes it.
export function requireAuth(reason) {
  if (user) return Promise.resolve(user);
  return new Promise((resolve) => { pending = resolve; openAuth("signup", reason); });
}

function closeModal() {
  const back = document.getElementById("authModal");
  if (!back || back.hidden) return;
  back.hidden = true;
  if (pending) { const p = pending; pending = null; p(user); }
}
function modal(html) {
  const back = document.getElementById("authModal");
  back.querySelector(".modal").innerHTML = `<button class="modal-x" aria-label="סגירה">✕</button>${html}`;
  back.querySelector(".modal-x").onclick = closeModal;
  back.hidden = false;
  return back.querySelector(".modal");
}

const teamOptions = () => ["PL", "LL", "BL", "SA", "L1"].map(lg => `<optgroup label="${COMPETITIONS[lg].name}">${TEAMS.filter(t => t.league === lg).sort((a, b) => a.he.localeCompare(b.he, "he")).map(t => `<option value="${t.id}">${t.he}</option>`).join("")}</optgroup>`).join("");

export function openAuth(mode = "signup", reason = "") {
  const signup = mode === "signup";
  const m = modal(`
    <h2 id="authTitle">${signup ? "יצירת חשבון" : "התחברות"}</h2>
    ${reason ? `<p class="auth-reason">${reason}</p>` : ""}
    <div class="auth-tabs"><button data-mode="signup" class="${signup ? "on" : ""}">הרשמה</button><button data-mode="login" class="${signup ? "" : "on"}">כבר יש לי חשבון</button></div>
    <form id="authForm" novalidate>
      ${signup ? `<label class="field">שם מלא<input name="fullName" autocomplete="name" required minlength="2"></label>` : ""}
      <label class="field">מייל<input name="email" type="email" autocomplete="email" required dir="ltr"></label>
      <label class="field">סיסמה<span class="pw"><input name="password" type="password" autocomplete="${signup ? "new-password" : "current-password"}" required minlength="8" dir="ltr"><button type="button" class="pw-eye" aria-label="הצג סיסמה">👁</button></span>${signup ? `<small>לפחות 8 תווים</small>` : ""}</label>
      ${signup ? `<label class="field">הקבוצה האהובה (לא חובה)<select name="favoriteTeam"><option value="">—</option>${teamOptions()}</select></label>
      <label class="toggle small"><input type="checkbox" name="consent"> אשמח לקבל עדכונים על משחקים ומסלולים מעניינים</label>` : ""}
      <div class="auth-msg" id="authMsg" role="alert"></div>
      <button class="btn auth-submit" type="submit">${signup ? "יצירת חשבון" : "התחברות"}</button>
      ${signup ? "" : `<button type="button" class="link-btn" id="forgotBtn">שכחתי סיסמה</button>`}
      <p class="auth-fine">ההרשמה חינמית. הפרטים נשמרים בצורה מאובטחת ומשמשים רק לשירות של גול הדרך.</p>
    </form>`);
  m.querySelectorAll("[data-mode]").forEach(b => b.onclick = () => openAuth(b.dataset.mode, reason));
  m.querySelector(".pw-eye").onclick = () => { const i = m.querySelector("[name=password]"); i.type = i.type === "password" ? "text" : "password"; };
  const msg = m.querySelector("#authMsg");
  const say = (t, ok = false) => { msg.textContent = t; msg.className = "auth-msg " + (ok ? "ok" : "bad"); };
  m.querySelector("#forgotBtn")?.addEventListener("click", async () => {
    const email = m.querySelector("[name=email]").value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return say("כתוב קודם את המייל שלך בשדה למעלה.");
    try { await resetPassword(email); say("שלחנו קישור לאיפוס סיסמה למייל.", true); } catch (e) { say(heError(e)); }
  });
  m.querySelector("#authForm").onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    f.email = (f.email || "").trim();
    if (signup && (!f.fullName || f.fullName.trim().length < 2)) return say("כתוב שם מלא.");
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return say("כתובת המייל לא תקינה.");
    if (!f.password || f.password.length < 8) return say("הסיסמה צריכה להיות לפחות 8 תווים.");
    const btn = e.target.querySelector(".auth-submit"); btn.disabled = true; say("");
    try {
      if (signup) {
        const r = await signUp({ email: f.email, password: f.password, fullName: f.fullName.trim(), favoriteTeam: f.favoriteTeam, consent: f.consent === "on" });
        if (r.needsConfirm) { say(`כמעט סיימנו! שלחנו מייל אישור ל-${f.email}. אחרי הלחיצה על הקישור אפשר להתחבר.`, true); btn.disabled = false; return; }
      } else {
        await signIn({ email: f.email, password: f.password });
      }
      user = await currentUser(); profile = await getProfile(); renderHeader();
      closeModal();
    } catch (err) { say(heError(err)); btn.disabled = false; }
  };
  setTimeout(() => m.querySelector("input")?.focus(), 50);
}

const fmt = (iso) => { const [y, mo, d] = iso.split("-"); return `${+d}.${+mo}.${y.slice(2)}`; };

export async function openMyTrips(onOpen = window.__openTrip) {
  const m = modal(`<h2 id="authTitle">🧳 הטיולים שלי</h2><div id="tripsList" class="trips-list"><p class="sub">טוען…</p></div>`);
  try {
    const trips = await listTrips();
    const list = m.querySelector("#tripsList");
    if (!trips.length) { list.innerHTML = `<p class="sub">עוד לא שמרת טיולים. אחרי שבונים מסלול, לוחצים על "שמור טיול".</p>`; return; }
    list.innerHTML = trips.map(t => {
      const matches = (t.itinerary_blocks || []).filter(b => b.block_type === "match").sort((a, b) => a.seq - b.seq);
      return `<div class="trip-row" data-id="${t.id}">
        <div class="trip-main"><b>${h(t.title || DEST[t.destination]?.he || t.destination)}</b>
          <small>${DEST[t.destination]?.he || t.destination} · ${fmt(t.start_date)}–${fmt(t.end_date)} · ${t.matches_count} משחקים · €${Math.round(t.est_budget_eur).toLocaleString()} · ${t.transport_mode === "car" ? "🚗" : "🚆"}</small>
          <div class="mini-crests">${matches.map(b => b.details?.home ? crest(b.details.home, "crest sm") : "").join("")}</div></div>
        <div class="trip-act"><button class="btn small" data-open="${t.id}">פתח</button><button class="btn small ghost" data-del="${t.id}" aria-label="מחיקה">🗑️</button></div>
      </div>`;
    }).join("");
    list.querySelectorAll("[data-open]").forEach(b => b.onclick = () => { const t = trips.find(x => x.id === b.dataset.open); closeModal(); onOpen?.(t); });
    list.querySelectorAll("[data-del]").forEach(b => b.onclick = async () => {
      if (!confirm("למחוק את הטיול? אי אפשר לשחזר אותו.")) return;
      try { await deleteTrip(b.dataset.del); b.closest(".trip-row").remove(); } catch (e) { alert(heError(e)); }
    });
  } catch (e) { m.querySelector("#tripsList").innerHTML = `<p class="err">${h(heError(e))}</p>`; }
}
