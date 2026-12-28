import { COUNTRIES, COMPETITIONS, COMP_GROUPS, TEAMS, TEAM, DESTINATIONS, DEST, CITY_HE, ROUND_HE } from "./data.js";
import { loadFixtures, dayNum, isoOf, dow, INTL_BREAKS, FIXTURE_META, stagesInWindow } from "./fixtures.js";
import {
  candidates, optimise, buildPlan, insights, compareModes, whyNot, travel, pointOfDest, setFlights,
  PROFILES, STATUS_ICON, fmtDate, fmtHours, haversine, dayName,
} from "./engine.js";
import { crest, logo } from "./logos.js";
import { saveTrip, hasSupabase, logSearch, logClick, logOutcome, heError } from "./store.js";
import { initAuth, requireAuth, getUser } from "./auth.js";
import { teamReport, emptyReport, matchName } from "./diagnose.js";

const FIXTURES = await loadFixtures();
// Local calendar date (not UTC), so the default trip starts on the day the site is opened.
const localIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const NOW = new Date();
const TODAY = dayNum(localIso(NOW));
const DEFAULT_DEP = localIso(new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() + 9));

const state = {
  step: 1,
  q: {
    destCountry: "ENG", dest: "london",
    arrIso: localIso(NOW), arrTime: "12:00", depIso: DEFAULT_DEP, depTime: "18:00",
    comps: ["PL", "FAC", "UCL", "UEL", "UECL"], favorites: [], onlyFavorites: false,
    teamCountry: "ENG", mode: "public", maxHours: 3, allowDouble: true, allowTransfers: false, transferHours: 4, allowFlights: false,
  },
  plans: [], active: 0, error: "", forced: new Set(), excluded: new Set(),
};

const $ = (s, el = document) => el.querySelector(s);
const h = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const app = $("#app");
const STEPS = ["יעד ותאריכים", "קבוצות ומפעלים", "תחבורה", "המסלול שלך"];
const LEAGUE_OF = { ENG: "PL", ESP: "LL", GER: "BL", ITA: "SA", FRA: "L1" };
const flag = (k) => `<span class="logo-pill">${crest(LEAGUE_OF[k], "crest sm")}</span>`;
const cityHe = (c) => CITY_HE[c] || c;
// Crest, or initials for opponents from outside the five leagues (UEFA nights).
const tc = (id, cls = "crest md") => TEAM[id]?.guest ? `<span class="guest-crest" title="${TEAM[id].en}">${TEAM[id].en.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean).map(w => w[0]).join("").slice(0, 3).toUpperCase()}</span>` : crest(id, cls);
const MODE_ICON = { car: "🚗", train: "🚆", bus: "🚌", metro: "🚇", flight: "✈️", walk: "🚶" };

function nav() {
  $("#stepsNav").innerHTML = STEPS.map((s, i) => {
    const n = i + 1;
    const cls = n === state.step ? "on" : n < state.step ? "done" : "";
    return `<button class="${cls}" data-go="${n}" ${n > state.step && !(n === 4 && state.plans.length) ? "disabled" : ""}>${n}. ${s}</button>`;
  }).join("");
  $("#hero").classList.toggle("compact", state.step > 1);
}

function render(scroll = true) {
  nav();
  ({ 1: step1, 2: step2, 3: step3, 4: step4 })[state.step]();
  if (scroll) window.scrollTo({ top: 0, behavior: "smooth" });
}

// ---------- Tips ----------
function tipsFor(q) {
  const a = dayNum(q.arrIso), d = dayNum(q.depIso);
  if (!(d >= a)) return [];
  const days = []; for (let x = a; x <= d; x++) days.push(x);
  const dows = new Set(days.map(dow));
  const tips = [];
  for (const st of stagesInWindow(a, d, Object.keys(COMPETITIONS)).filter(s => !s.drawn).slice(0, 2))
    tips.push(`🔮 בחלון שלך: ${COMPETITIONS[st.comp].name} – ${ROUND_HE[st.round] || st.round} (${st.legDays.map(([x, y]) => fmtRange(x, y)).join(" / ")}). הזוגות עוד לא ידועים, אבל ייתכן שיהיה משחק רלוונטי.`);
  if (dows.has(4)) tips.push("🌙 יום חמישי בחלון שלך = ערב של הליגה האירופית והקונפרנס ליג. כדאי לסמן אותם בשלב הבא.");
  else tips.push("💡 חלון של חמישי–שני תופס גם ערב אירופי (חמישי) וגם סופ\"ש ליגה מלא.");
  if (dows.has(2) || dows.has(3)) tips.push("⭐ שלישי–רביעי הם ערבי ליגת האלופות. גם אם אין משחק בעיר שלך, הוא עשוי להיות במרחק רכבת קצרה.");
  if (INTL_BREAKS.map(dayNum).some(s => s >= a - 1 && s <= d + 1)) tips.push("⚠️ החלון שלך נופל על פגרת נבחרות – אין משחקי ליגה בסופ\"ש הזה. כדאי להזיז תאריכים.");
  const inRange = (from, to) => a <= dayNum(to) && d >= dayNum(from);
  if (q.destCountry === "ENG" && inRange("2026-12-20", "2027-01-04")) tips.push("🎄 תקופת החגים באנגליה (Boxing Day וראש השנה): מחזורים צפופים, ואפשר לראות 3 משחקים ב-4 ימים.");
  if (q.destCountry === "GER" && inRange("2026-12-21", "2027-01-10")) tips.push("❄️ פגרת החורף של הבונדסליגה – כמעט אין משחקים בגרמניה בתאריכים האלה.");
  if (q.destCountry === "FRA" && inRange("2026-12-21", "2027-01-03")) tips.push("❄️ פגרת החורף של ליג 1 – כמעט אין משחקים בצרפת בתאריכים האלה.");
  if (["ESP", "ITA", "FRA", "GER"].includes(q.destCountry) && inRange("2027-01-10", "2027-03-05")) tips.push("🏆 ינואר–מרץ: עונת משחקי הגביע באמצע השבוע – מוסיפים אפשרויות לימים שבין סופי השבוע.");
  const BY_DEST = {
    london: "🏙️ בלונדון 7 קבוצות פרמייר ליג – סופ\"ש אחד יכול לתת 2–3 משחקים בלי לצאת מהעיר.",
    manchester: "🚆 מנצ'סטר–ליברפול: 50 דק' ברכבת, 4 רכבות בשעה – 4 מועדונים בטווח קצר.",
    liverpool: "🚆 ליברפול–מנצ'סטר: 50 דק' ברכבת, 4 רכבות בשעה – 4 מועדונים בטווח קצר.",
    cologne: "🏟️ אזור הריין-רוהר: דורטמונד, לברקוזן, קלן וגלדבאך – כולם עד שעה וחצי זה מזה ברכבת.",
    milan: "🏟️ סן סירו משותף לאינטר ולמילאן – כמעט בכל סופ\"ש אחת מהן משחקת בבית. ברגמו (אטאלנטה) וקומו במרחק 40–50 דק'.",
    madrid: "🏙️ ארבעה מועדונים במדריד, ו-AVE מגיע לברצלונה, סביליה וולנסיה תוך פחות מ-3 שעות.",
    barcelona: "🚄 אספניול 20 דק' מהמרכז, ומדריד במרחק 2.5 שעות בלבד ב-AVE.",
    seville: "🏟️ סביליה ובטיס – שני אצטדיונים באותה עיר, ומדריד במרחק 2.5 שעות ב-AVE.",
    rome: "🏟️ רומא ולאציו חולקות את האולימפיקו ומשחקות בבית לסירוגין. נאפולי במרחק 70 דק' ברכבת.",
    nice: "🚆 ניס–מונאקו: 20 דק' ברכבת, 2–4 רכבות בשעה. גם מרסיי וג'נואה בטווח יום.",
    lille: "🚄 ליל–לאנס 35 דק' ברכבת, ולונדון במרחק 1:25 ש' ב-Eurostar – שילוב של ליג 1 ופרמייר ליג.",
    paris: "🚄 ליל ולאנס במרחק שעה ב-TGV, ולונדון 2:20 ש' ב-Eurostar.",
    munich: "🚆 אאוגסבורג 35 דק' ממינכן, ושטוטגרט במרחק פחות מ-2.5 שעות.",
    bologna: "🚄 בולוניה–פירנצה 37 דק' ברכבת מהירה, 4 רכבות בשעה. פארמה ורג'יו אמיליה (ססואולו) בטווח שעה.",
  };
  if (BY_DEST[q.dest]) tips.push(BY_DEST[q.dest]);
  const COUNTRY_TIP = {
    ESP: "🌃 בספרד משחקים מתחילים עד 21:00 – לחזור ברכבת באותו לילה כמעט בלתי אפשרי, עדיף ללון בעיר המשחק.",
    ITA: "📅 מחזור בסרייה A מתפרס על שישי–שני בשעות שונות – הרבה הזדמנויות לשני משחקים באותו יום.",
    GER: "🕞 רוב משחקי שבת בבונדסליגה מתחילים יחד ב-15:30 – כדי לראות שניים, כדאי לשלב שישי או ראשון.",
    ENG: "🕒 שבת 15:00 באנגליה היא שעת המשחקים המרכזית – משחקים מוקדמים (12:30) ומאוחרים (17:30) מאפשרים לראות שניים ביום.",
    FRA: "🚄 ה-TGV מחבר את פריז לרוב ערי ליג 1 תוך פחות מ-3 שעות.",
  };
  tips.push(COUNTRY_TIP[q.destCountry]);
  const lag = Math.min(...["PL", "LL", "BL", "SA", "L1"].map(c => COMPETITIONS[c].lagDays));
  if (a - TODAY > lag) tips.push(`⏳ החלון שלך בעוד ${Math.round((a - TODAY) / 7)} שבועות – רוב המועדים בליגות עוד זמניים (נסגרים 3–6 שבועות מראש). כל משחק מסומן בהתאם.`);
  return tips.filter(Boolean).slice(0, 7);
}

// ---------- Step 1 ----------
function step1() {
  const q = state.q;
  const dests = DESTINATIONS.filter(d => d.country === q.destCountry);
  app.innerHTML = `
  <div class="card">
    <h2>לאן טסים ומתי?</h2>
    <p class="sub">בחר את עיר הבסיס (בדרך כלל עיר הנחיתה) ואת חלון הזמן, מרגע ההגעה ועד היציאה.</p>
    <div class="tabs">${Object.entries(COUNTRIES).map(([k, c]) => `<button class="${k === q.destCountry ? "on" : ""}" data-country="${k}">${flag(k)}${c.name}</button>`).join("")}</div>
    ${soonCountriesHtml()}
    <div class="dest-grid">${dests.map(d => {
      const near = TEAMS.filter(t => haversine(d, t) < 120);
      return `<button class="opt ${d.id === q.dest ? "on" : ""}" data-dest="${d.id}"><b>${d.he}</b><small>${near.length} מועדונים ברדיוס 120 ק"מ</small><span class="mini-crests">${near.slice(0, 7).map(t => crest(t.id, "crest xs")).join("")}</span></button>`;
    }).join("")}</div>
    <h3>חלון הטיול</h3>
    <div class="grid g4">
      <label class="field">תאריך הגעה<input type="date" id="arrIso" value="${q.arrIso}" min="2026-08-15" max="2027-05-31"></label>
      <label class="field">שעת הגעה ליעד<input type="time" id="arrTime" value="${q.arrTime}"></label>
      <label class="field">תאריך יציאה<input type="date" id="depIso" value="${q.depIso}" min="2026-08-15" max="2027-05-31"></label>
      <label class="field">שעת יציאה מהיעד<input type="time" id="depTime" value="${q.depTime}"></label>
    </div>
    <div class="tips" id="tips">${tipsHtml()}</div>
    ${state.error ? `<div class="err">${state.error}</div>` : ""}
    <div class="actions"><span></span><button class="btn" id="next">המשך לבחירת קבוצות</button></div>
  </div>`;
  app.querySelectorAll("[data-country]").forEach(b => b.onclick = () => {
    readDates();
    q.destCountry = b.dataset.country;
    q.dest = DESTINATIONS.find(d => d.country === q.destCountry).id;
    q.teamCountry = q.destCountry;
    q.comps = [...Object.entries(COMPETITIONS).filter(([, c]) => c.country === q.destCountry).map(([k]) => k), "UCL", "UEL", "UECL"];
    step1();
  });
  app.querySelectorAll("[data-dest]").forEach(b => b.onclick = () => { readDates(); q.dest = b.dataset.dest; step1(); });
  app.querySelectorAll("input[type=date]").forEach(i => i.onchange = () => { readDates(); $("#tips").innerHTML = tipsHtml(); });
  // Picking an arrival date moves the return date 9 days later (a 10-day trip, the maximum); it can't be set before arrival.
  $("#arrIso").addEventListener("change", (e) => {
    if (!e.target.value) return;
    const dep = $("#depIso");
    const next = isoOf(dayNum(e.target.value) + 9);
    dep.value = dep.max && next > dep.max ? dep.max : next; dep.min = e.target.value;
    readDates(); $("#tips").innerHTML = tipsHtml();
  });
  $("#next").onclick = () => {
    readDates();
    const a = dayNum(q.arrIso), d = dayNum(q.depIso);
    if (!(d >= a)) return fail("תאריך היציאה חייב להיות אחרי תאריך ההגעה.");
    if (d - a > 9) return fail("בגרסה הנוכחית אפשר לתכנן טיול של עד 10 ימים.");
    if (a < dayNum("2026-08-15") || d > dayNum("2027-05-31")) return fail("לוח המשחקים בדמו מכסה את עונת 2026/27 (אוגוסט–מאי).");
    go(2);
  };
}
// Tips as cards: the leading emoji becomes the card icon; warnings get a warm accent.
const tipCard = (t) => {
  const m = t.match(/^(\S+)\s+([\s\S]*)$/);
  const icon = m && !/[֐-׿A-Za-z0-9]/.test(m[1]) ? m[1] : "💡";
  const text = icon === (m && m[1]) ? m[2] : t;
  return `<div class="tip${icon.startsWith("⚠") || icon.startsWith("❄") ? " warn" : ""}"><span class="tip-ic">${icon}</span><p>${text}</p></div>`;
};
const tipsHtml = () => `<h3>💡 טיפים לחלון שבחרת</h3><div class="tip-grid">${tipsFor(state.q).map(tipCard).join("")}</div>`;
function readDates() {
  for (const k of ["arrIso", "arrTime", "depIso", "depTime"]) { const el = $("#" + k); if (el) state.q[k] = el.value; }
}
function fail(msg) { state.error = msg; render(false); state.error = ""; }
function go(n) { state.error = ""; state.step = n; render(); }

// ---------- Step 2 ----------
function foreignSelections(q) {
  const home = DEST[q.dest].country;
  const out = new Map();
  for (const id of q.comps) { const c = COMPETITIONS[id]; if (c.country && c.country !== home) { if (!out.has(c.country)) out.set(c.country, []); out.get(c.country).push(c.name); } }
  for (const id of q.favorites) { const t = TEAM[id]; if (t.country !== home) { if (!out.has(t.country)) out.set(t.country, []); out.get(t.country).push(t.he); } }
  return out;
}
function step2() {
  const q = state.q;
  const teams = TEAMS.filter(t => t.country === q.teamCountry);
  const foreign = foreignSelections(q);
  const base = pointOfDest(DEST[q.dest]);
  const foreignHtml = foreign.size ? `<div class="warn-box">
      <b>🌍 שים לב:</b> בחרת משחקים מחוץ ל${COUNTRIES[DEST[q.dest].country].name}, המדינה שבה אתה נוחת (${DEST[q.dest].he}):
      <ul>${[...foreign.entries()].map(([c, names]) => {
        const nearest = TEAMS.filter(t => t.country === c).map(t => ({ t, tr: travel(base, { lat: t.lat, lng: t.lng, country: t.country, key: t.city }, "public") })).sort((x, y) => x.tr.hours - y.tr.hours)[0];
        return `<li>${flag(c)} ${[...new Set(names)].join(", ")} – האצטדיון הקרוב ביותר: ${nearest.t.he}${nearest.t.he === cityHe(nearest.t.city) ? "" : ` (${cityHe(nearest.t.city)})`}, ${fmtHours(nearest.tr.hours)} ב${nearest.tr.label}</li>`;
      }).join("")}</ul>
      כדי לשלב אותם נאפשר מעברים ארוכים בין ערים ומדינות (רכבת בין-לאומית או טיסה). את הזמן המקסימלי למעבר כזה קובעים בשלב הבא.
    </div>` : "";
  app.innerHTML = `
  <div class="card">
    <h2>אילו משחקים מעניינים אותך?</h2>
    <p class="sub">בחר מפעלים וסמן קבוצות מועדפות. המנוע ייתן להן עדיפות, או יתמקד רק בהן.</p>
    ${COMP_GROUPS.map(g => `<h3>${g.label}</h3><div class="chips">${g.ids.map(id => {
      const c = COMPETITIONS[id];
      return `<button class="chip comp ${q.comps.includes(id) ? "on" : ""}" data-comp="${id}"><span class="logo-pill">${crest(id, "crest sm")}</span>${c.name}${c.country ? `` : ""}</button>`;
    }).join("")}</div>`).join("")}
    ${foreignHtml}
    <h3>קבוצות מועדפות <small>(${q.favorites.length} נבחרו)</small></h3>
    <div class="tabs">${Object.entries(COUNTRIES).map(([k, c]) => {
      const lg = Object.keys(COMPETITIONS).find(id => COMPETITIONS[id].country === k && COMPETITIONS[id].type === "league");
      return `<button class="${k === q.teamCountry ? "on" : ""}" data-tc="${k}"><span class="logo-pill">${crest(lg, "crest sm")}</span>${c.name}</button>`;
    }).join("")}</div>
    <div class="team-grid">${teams.map(t => `<button class="team ${q.favorites.includes(t.id) ? "on" : ""}" data-team="${t.id}">${crest(t.id, "crest md")}<b>${t.he}</b><small>${cityHe(t.city)}</small>${q.favorites.includes(t.id) ? '<span class="star">⭐</span>' : ""}</button>`).join("")}</div>
    ${q.favorites.length ? `<p class="sub" style="margin-top:10px">נבחרו: ${q.favorites.map(id => TEAM[id].he).join(" · ")}</p>` : ""}
    <label class="toggle"><input type="checkbox" id="onlyFav" ${q.onlyFavorites ? "checked" : ""}> הצג רק משחקים של הקבוצות שבחרתי</label>
    ${state.error ? `<div class="err">${state.error}</div>` : ""}
    <div class="actions"><button class="btn ghost" data-go="1">חזרה</button><button class="btn" id="next">המשך לתחבורה</button></div>
  </div>`;
  app.querySelectorAll("[data-comp]").forEach(b => b.onclick = () => { toggle(q.comps, b.dataset.comp); step2(); });
  app.querySelectorAll("[data-tc]").forEach(b => b.onclick = () => { q.teamCountry = b.dataset.tc; step2(); });
  app.querySelectorAll("[data-team]").forEach(b => b.onclick = () => { toggle(q.favorites, b.dataset.team); step2(); });
  $("#onlyFav").onchange = (e) => { q.onlyFavorites = e.target.checked; };
  $("#next").onclick = () => {
    if (!q.comps.length) return fail("בחר לפחות מפעל אחד.");
    if (q.onlyFavorites && !q.favorites.length) return fail("סימנת 'רק הקבוצות שלי' – בחר לפחות קבוצה אחת.");
    if (foreignSelections(q).size) q.allowTransfers = true;
    go(3);
  };
}
const toggle = (arr, v) => { const i = arr.indexOf(v); i >= 0 ? arr.splice(i, 1) : arr.push(v); };

// ---------- Step 3 ----------
function step3() {
  const q = state.q;
  app.innerHTML = `
  <div class="card">
    <h2>איך מתניידים?</h2>
    <p class="sub">המנוע מחשב זמני נסיעה, תדירות קווים ועלויות בין האצטדיונים לפי אמצעי התחבורה.</p>
    <div class="grid g2">
      <button class="opt ${q.mode === "public" ? "on" : ""}" data-mode="public"><b>🚆 תחבורה ציבורית</b><small>רכבות מהירות, מטרו, Eurostar וטיסות פנימיות כשצריך. בלי חניה, ובלי נהיגה אחרי המשחק.</small></button>
      <button class="opt ${q.mode === "car" ? "on" : ""}" data-mode="car"><b>🚗 רכב שכור</b><small>עצמאות מלאה ואצטדיונים מחוץ לקווי הרכבת. כולל שכירות, דלק, אגרות וחניה.</small></button>
    </div>
    <h3>נסיעה מקסימלית ביום משחק: <b id="mhv">${fmtHours(q.maxHours)}</b></h3>
    <input type="range" id="maxHours" min="0.5" max="4" step="0.5" value="${q.maxHours}">
    <p class="sub" style="margin-top:4px">כמה זמן מוכן לנסוע לכל כיוון ביום של משחק (הלוך למשחק או בין שני משחקים).</p>
    <label class="toggle"><input type="checkbox" id="allowTransfers" ${q.allowTransfers ? "checked" : ""}> אפשר מעברים ארוכים בין ערים ומדינות (Eurostar, רכבת בין-לאומית, טיסה פנימית) ביום שלפני המשחק או בבוקר שלו</label>
    <div id="trBox" style="${q.allowTransfers ? "" : "display:none"}">
      <h3>אורך מעבר מקסימלי: <b id="thv">${fmtHours(q.transferHours)}</b></h3>
      <input type="range" id="transferHours" min="2" max="8" step="0.5" value="${q.transferHours}">
      <label class="toggle"><input type="checkbox" id="allowFlights" ${q.allowFlights ? "checked" : ""}> ✈️ כולל טיסות פנימיות (למשל פריז–ברצלונה). כשהאפשרות כבויה – רק רכבות ואוטובוסים</label>
    </div>
    <label class="toggle"><input type="checkbox" id="allowDouble" ${q.allowDouble ? "checked" : ""}> אפשר שני משחקים באותו יום כשהזמנים מתאימים</label>
    <div class="actions"><button class="btn ghost" data-go="2">חזרה</button><button class="btn" id="next">בנה לי מסלול</button></div>
  </div>`;
  app.querySelectorAll("[data-mode]").forEach(b => b.onclick = () => { q.mode = b.dataset.mode; step3(); });
  $("#maxHours").oninput = (e) => { q.maxHours = +e.target.value; $("#mhv").textContent = fmtHours(q.maxHours); };
  $("#transferHours").oninput = (e) => { q.transferHours = +e.target.value; $("#thv").textContent = fmtHours(q.transferHours); };
  $("#allowTransfers").onchange = (e) => { q.allowTransfers = e.target.checked; $("#trBox").style.display = q.allowTransfers ? "" : "none"; };
  $("#allowDouble").onchange = (e) => { q.allowDouble = e.target.checked; };
  $("#allowFlights").onchange = (e) => { q.allowFlights = e.target.checked; };
  $("#next").onclick = async () => {
    const u = await requireAuth("כדי לראות את המסלול צריך חשבון. ההרשמה חינמית ולוקחת חצי דקה, וככה אפשר גם לשמור את הטיול ולחזור אליו.");
    if (!u) return;
    state.forced.clear(); state.excluded.clear(); computePlans();
    SEARCH_SEQ++;
    logSearch(state.q, state.plans, state.cands.length);
    go(4);
  };
}

// ---------- Compute ----------
function profileFor(key) {
  const p = { ...PROFILES[key] };
  if (!state.q.allowDouble) p.perDay = 1;
  return p;
}
function computePlans() {
  const q = state.q;
  q.arrDay = dayNum(q.arrIso); q.depDay = dayNum(q.depIso);
  setFlights(q.allowTransfers && q.allowFlights);
  state.cands = candidates(FIXTURES, q, TODAY).sort((a, b) => a.abs - b.abs);
  const keys = q.favorites.length ? ["max", "fav", "easy"] : ["max", "big", "easy"];
  state.plans = [];
  for (const k of keys) {
    const p = profileFor(k);
    const path = optimise(state.cands, q, p);
    const plan = buildPlan(path, q, p);
    const sig = path.map(f => f.id).join(",");
    plan.sig = sig;
    plan.duplicateOf = state.plans.find(x => x.sig === sig)?.profile.name || null;
    state.plans.push(plan);
  }
  state.active = 0;
}
function computeCustom(changedId) {
  const q = state.q;
  const p = profileFor("custom");
  const path = optimise(state.cands, q, p, { forced: state.forced, excluded: state.excluded, keep: state.keep || new Set() });
  const plan = buildPlan(path, q, p);
  plan.sig = path.map(f => f.id).join(",");
  const i = state.plans.findIndex(x => x.profile.key === "custom");
  if (i >= 0) state.plans[i] = plan; else state.plans.push(plan);
  state.active = state.plans.indexOf(plan);
  if (changedId && state.forced.has(changedId) && !path.some(f => f.id === changedId)) {
    state.forced.delete(changedId);
    toast("לא ניתן לשלב את המשחק הזה עם המגבלות שבחרת");
    return computeCustom();
  }
}
function toggleMatch(id) {
  const plan = state.plans[state.active];
  const inPlan = plan.path.some(f => f.id === id);
  if (plan.profile.key !== "custom") { state.forced = new Set(); state.excluded = new Set(); }
  state.keep = new Set(plan.path.map(f => f.id));
  if (inPlan) { state.forced.delete(id); state.excluded.add(id); }
  else { state.excluded.delete(id); state.forced.add(id); }
  computeCustom(id);
  render(false);
}

// ---------- Step 4 ----------
let map;
const fmtRange = (x, y) => { const d1 = isoOf(x), d2 = isoOf(y); const dd = (s) => `${+s.slice(8, 10)}.${+s.slice(5, 7)}`; return x === y ? `${dayName(x)} ${dd(d1)}` : `${dayName(x)}–${dayName(y)} \u2066${dd(d1)}–${dd(d2)}\u2069`; };

// Rounds whose dates are fixed but whose ties are not known yet, during the trip window.
function stagesHtml(q) {
  const list = stagesInWindow(q.arrDay, q.depDay, q.comps).filter(s => !s.drawn || s.known.length);
  if (!list.length) return "";
  const base = pointOfDest(DEST[q.dest]);
  return `<div class="card stages no-print"><h2>🔮 עוד בחלון שלך: שלבים שהזוגות שלהם עוד לא נקבעו</h2>
    <p class="sub">התאריכים כבר קבועים, אבל מי ישחק ואיפה ייקבע בהגרלה. ייתכן שאחד המשחקים יהיה ממש לידך, ואם כן, כדאי להשאיר את הערב הזה פנוי.</p>
    ${list.map(st => {
      const c = COMPETITIONS[st.comp];
      const v = st.venue && st.venue.lat ? st.venue : null;
      const tr = v ? travel(base, { lat: v.lat, lng: v.lng, country: v.country, key: v.key }, q.mode) : null;
      const clubs = st.clubs.filter(id => TEAM[id]);
      return `<div class="stage" style="--c:${c.color}">
        <div class="stage-head"><span class="logo-pill">${crest(st.comp, "crest sm")}</span><b>${c.name} · ${ROUND_HE[st.round] || st.round}</b><span class="st tbd">${st.drawn ? "חלק מהזוגות ידועים" : st.round === "Final" ? "ייקבע לפי חצאי הגמר" : "הזוגות ייקבעו בהגרלה"}</span></div>
        <div class="stage-meta">📅 ${st.legDays.map(([x, y]) => fmtRange(x, y)).join(" · ")}${st.draw ? ` · הגרלה: ${st.draw}` : ""}${st.venue ? ` · 🏟️ <bdi>${st.venue.name}</bdi>, ${st.venue.city}${tr ? ` – ${tr.hours < 50 ? fmtHours(tr.hours) + " מ" + DEST[q.dest].he : "רחוק מהבסיס שלך"}` : " – מחוץ לחמש המדינות"}` : ""}</div>
        ${st.known.length ? `<div class="stage-known">זוגות ידועים במגרשים של ליגות נמוכות (לא נכנסים למסלול האוטומטי):<ul>${st.known.map(k => `<li>${h(k.home)} – ${TEAM[k.away]?.he || ""} · ${fmtDate(k.day)}${k.time ? " " + k.time : ""} · <bdi>${h(k.stadium || "")}</bdi>${k.location ? ", " + h(k.location) : ""}</li>`).join("")}</ul></div>` : ""}
        ${clubs.length && !st.known.length ? `<div class="stage-clubs"><small>${c.type === "europe" ? "מועדונים מהליגות שלנו שהשתתפו בשלב הליגה:" : "מועדונים מהליגות שלנו שהשתתפו בסיבוב האחרון הידוע:"}</small><div class="mini-crests">${clubs.map(id => `<span title="${TEAM[id].he}">${crest(id, "crest sm")}</span>`).join("")}</div></div>` : ""}
      </div>`;
    }).join("")}
  </div>`;
}

// ---------- Explanations for missing teams / empty results (logic in diagnose.js) ----------
let FIX_ACTS = [];
const fixBtn = (fx, reason, teamId = null) => fx ? `<button class="btn small fix-btn" data-fix="${FIX_ACTS.push({ ...fx.act, reason, teamId }) - 1}">${fx.label}</button>` : "";
// Log each explanation once per search (re-renders and toggles don't log it again).
let SEARCH_SEQ = 0;
const SHOWN = new Set();
function noteShown(reason, teamId = null) {
  const key = `${SEARCH_SEQ}|${reason}|${teamId}`;
  if (SHOWN.has(key)) return;
  SHOWN.add(key); logOutcome("shown", reason, { teamId });
}

function teamDiagHtml(q, plan) {
  const rows = teamReport(q, plan, state.cands, FIXTURES, TODAY);
  if (!rows.length) return "";
  for (const r of rows) for (const g of r.games.length ? r.games : r.next ? [r.next] : []) noteShown(g.code, r.id);
  const base = DEST[q.dest].he;
  return `<div class="card diag no-print"><h2>❓ למה ${rows.map(r => TEAM[r.id].he).join(" ו")} לא במסלול?</h2>
    ${rows.map(r => `<div class="diag-team"><div class="diag-head">${crest(r.id, "crest sm")}<b>${TEAM[r.id].he}</b></div>${
      r.games.length ? r.games.map(g => `<div class="diag-row"><div class="diag-txt"><b>${fmtDate(g.f.day)} · ${matchName(g.f)}</b> <small>${COMPETITIONS[g.f.comp].name}</small><div class="diag-why">${g.reason}</div></div>${fixBtn(g.fix, g.code, r.id)}</div>`).join("")
      : r.next ? `<div class="diag-row"><div class="diag-txt"><b>אין ל${TEAM[r.id].he} משחקים בתאריכים שלך.</b><div class="diag-why">המשחק הקרוב: ${fmtDate(r.next.f.day)} · ${matchName(r.next.f)} · ${r.next.city}${r.next.hours != null ? ` (${fmtHours(r.next.hours)} מ${base})` : ""}</div></div>${fixBtn(r.next.fix, r.next.code, r.id)}</div>`
      : `<div class="diag-row"><div class="diag-why">אין ל${TEAM[r.id].he} עוד משחקים בלוח העונה שבאתר.</div></div>`}</div>`).join("")}
  </div>`;
}

function emptyHtml(q, plan) {
  const e = emptyReport(q, plan, state.cands, FIXTURES, TODAY);
  if (e) noteShown(e.code);
  return `<div class="card empty"><h2>לא נמצא מסלול 😕</h2>${e
    ? `<h3>${e.title}</h3><p>${e.text}</p><div class="fix-row">${e.fixes.map(fx => fixBtn(fx, e.code)).join("")}<button class="btn small ghost" data-go="3">שינוי העדפות</button></div>`
    : `<p>אין משחקים מתאימים בחלון הזמן ובמרחק שבחרת.</p><button class="btn" data-go="3">שינוי העדפות</button>`}</div>`;
}

// Apply a one-click fix to the search and rebuild the routes.
function applyFix(a) {
  const q = state.q;
  const logFix = () => logOutcome("fix_clicked", a.reason, { teamId: a.teamId, fixType: a.t, resultMatches: a.t === "step1" ? null : state.plans[state.active]?.path.length ?? 0 });
  if (a.t === "force") { toggleMatch(a.id); return logFix(); }
  if (a.t === "step1") { logFix(); return go(1); }
  if (a.t === "comp" && !q.comps.includes(a.comp)) q.comps.push(a.comp);
  if (a.t === "allcomps") q.comps = Object.keys(COMPETITIONS);
  if (a.t === "reach") { q.allowTransfers = true; q.transferHours = Math.max(q.transferHours, a.hours); if (a.flights) q.allowFlights = true; }
  if (a.t === "dates") { q.arrIso = a.from; q.depIso = a.to; if (a.comp && !q.comps.includes(a.comp)) q.comps.push(a.comp); }
  state.forced.clear(); state.excluded.clear(); computePlans();
  const fav = state.plans.findIndex(p => p.profile.key === "fav" && p.path.length);
  if (fav >= 0) state.active = fav;
  logFix();
  render(false);
  toast("החיפוש עודכן והמסלול נבנה מחדש");
}

function step4() {
  const q = state.q;
  const plan = state.plans[state.active];
  if (!plan) return go(1);
  const dest = DEST[q.dest];
  const finals = plan.path.filter(f => f.status.state === "final").length;
  FIX_ACTS = [];

  app.innerHTML = `
  <div class="plan-tabs">${state.plans.map((p, i) => `
    <button class="plan-tab ${i === state.active ? "on" : ""}" data-plan="${i}">
      <div class="pt-head">${p.profile.icon} ${p.profile.name}</div>
      <div class="pt-desc">${p.profile.desc}</div>
      <div class="pt-kpi">${p.path.length} משחקים · ${fmtHours(p.totalHours)} נסיעה · €${p.budget.total.toLocaleString()}${p.duplicateOf ? ` <small>(זהה ל"${p.duplicateOf}")</small>` : ""}</div>
      <div class="pt-crests">${p.path.map(f => crest(f.home, "crest xs")).join("")}</div>
    </button>`).join("")}
  </div>

  ${!plan.path.length ? `${emptyHtml(q, plan)}${teamDiagHtml(q, plan)}${stagesHtml(q)}` : `

  <div class="kpis">
    <div class="kpi"><div class="v">${plan.path.length}</div><div class="l">משחקים ב-${plan.nTripDays} ימים</div></div>
    <div class="kpi"><div class="v">${plan.cities.length}</div><div class="l">${plan.cities.join(" · ")}</div></div>
    <div class="kpi"><div class="v">${fmtHours(plan.totalHours)}</div><div class="l">זמן נסיעה כולל</div></div>
    <div class="kpi"><div class="v">€${plan.budget.total.toLocaleString()}</div><div class="l">עלות משוערת לאדם (ללא טיסות מהארץ)</div></div>
    <div class="kpi"><div class="v ${finals < plan.path.length ? "warn" : "ok"}">${finals}/${plan.path.length}</div><div class="l">משחקים במועד סופי</div></div>
  </div>

  <div class="ai-box"><h3>🧭 סיכום המסלול</h3><ul>${insights(plan, q).map(s => `<li>${s}</li>`).join("")}</ul></div>
  ${teamDiagHtml(q, plan)}
  ${stagesHtml(q)}

  <div class="two-col">
    <div class="card">
      <h2>לו"ז הטיול</h2>
      <p class="sub">${dest.he} · ${fmtDate(q.arrDay)} – ${fmtDate(q.depDay)} · ${q.mode === "car" ? "🚗 רכב שכור" : "🚆 תחבורה ציבורית"}</p>
      ${timelineHtml(plan, q)}
    </div>
    <div class="map-col">
      <div id="map"></div>
      <div class="legend">
        <span><i class="ln train"></i>רכבת</span><span><i class="ln bus"></i>אוטובוס</span><span><i class="ln metro"></i>עירוני</span>
        <span><i class="ln car"></i>רכב</span><span><i class="ln flight"></i>טיסה</span><span><i class="dot-o"></i>משחקים נוספים בטווח – לחיצה להוספה</span>
      </div>
    </div>
  </div>

  <div class="grid g2">
    <div class="card"><h2>💶 תקציב משוער</h2>
      <table class="budget">
        <tr><td>🎟️ כרטיסים (${plan.path.length})</td><td>€${plan.budget.tickets}</td></tr>
        <tr><td>🏨 לינה (${plan.nTripDays - 1} לילות)</td><td>€${plan.budget.lodging}</td></tr>
        <tr><td>${q.mode === "car" ? "🚗 רכב, דלק, אגרות וחניה" : "🚆 רכבות ותחבורה"}</td><td>€${plan.budget.transport}</td></tr>
        <tr><td>🍔 אוכל ושונות</td><td>€${plan.budget.food}</td></tr>
        <tr class="total"><td>סה"כ</td><td>€${plan.budget.total}</td></tr>
      </table>
      <h3>🏨 לינה מומלצת</h3>
      ${plan.hotels.map(x => `<div class="row night"><span class="ic">🛏️</span>${x.city} · ${x.nights} לילות מ${fmtDate(x.from)} · ~€${x.cost}</div>`).join("")}
    </div>
    ${goHtml(plan, q)}
  </div>
  ${partnersHtml(plan, q)}`}

  <div class="card no-print">
    <h2>🗓️ כל המשחקים בטווח (${state.cands.length})</h2>
    <p class="sub">כל המשחקים בחלון הזמן ובמרחק נסיעה מ${dest.he}, לפי ימים. ✅ = במסלול. אפשר להוסיף או להסיר משחק, והמסלול ייבנה מחדש סביב הבחירה שלך.</p>
    ${allMatchesHtml(plan)}
  </div>

  <div class="actions">
    <button class="btn ghost" data-go="3">שינוי העדפות</button>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <button class="btn ghost" id="print">🖨️ הדפס תיק טיול</button>
      <button class="btn" id="save" ${plan.path.length ? "" : "disabled"}>💾 שמור טיול</button>
    </div>
  </div>`;

  app.querySelectorAll("[data-plan]").forEach(b => b.onclick = () => { state.active = +b.dataset.plan; render(false); });
  $("#print").onclick = () => window.print();
  $("#save").onclick = async (e) => {
    e.target.disabled = true;
    try {
      await saveTrip(q, plan, `${dest.he} · ${fmtDate(q.arrDay)}–${fmtDate(q.depDay)}`);
      toast("הטיול נשמר ✓ – אפשר למצוא אותו ב\"הטיולים שלי\"");
      e.target.textContent = "✓ נשמר";
    } catch (err) { toast("שגיאה בשמירה: " + heError(err)); e.target.disabled = false; }
  };
  drawMap(plan, dest);
}

function statusBadge(f) {
  return `<span class="st ${f.status.state}" title="${h(f.status.note)}">${STATUS_ICON[f.status.state]} ${f.status.label}</span>`;
}

function matchCard(f, { compact = false, schedule = null, action = "" } = {}) {
  const c = COMPETITIONS[f.comp];
  const H = TEAM[f.home], A = TEAM[f.away];
  return `<div class="match" style="--c:${c.color}">
    <div class="m-top">
      <div class="m-teams">
        ${crest(f.home, "crest md")}<span class="vs">–</span>${tc(f.away, "crest md")}
        <div>
          <div class="teams">${f.fav ? '<span class="fav-tag">⭐</span> ' : ""}${H.he} – ${A.he}</div>
          <div class="meta">${compact ? fmtDate(f.day) + " · " : ""}${f.time} שעון מקומי · <bdi>${H.stadium}</bdi>, ${cityHe(H.city)}${f.stage ? " · " + stageHe(f.stage) : ""} · ~€${f.ticket}</div>
        </div>
      </div>
      <div class="m-tags">
        <span class="comp-tag"><span class="logo-pill">${crest(f.comp, "crest xs")}</span>${c.name}</span>
        ${statusBadge(f)}
      </div>
    </div>
    ${action}
    ${compact ? "" : `
    <details><summary>${f.status.state === "final" ? "המועד נסגר רשמית" : "למה המועד עוד לא סופי?"}</summary><p class="factors">${f.status.note}</p></details>
    ${schedule ? `<details><summary>📋 לו"ז יום המשחק</summary><div class="runbook">${schedule.map(s => `<div><b>${s.time}</b>${s.txt}</div>`).join("")}</div></details>` : ""}`}
  </div>`;
}

function legHtml(b) {
  return `<div class="row leg ${b.transfer ? "transfer" : ""}"><span class="ic">${MODE_ICON[b.mode] || "➡️"}</span><div>
    <div><bdi>${b.from}</bdi> ← <bdi>${b.to}</bdi></div>
    <div class="leg-meta">${b.transfer ? '<span class="tr-tag">מעבר ארוך</span> ' : ""}${b.label} · ${fmtHours(b.hours)} · ${b.km} ק"מ · ~€${b.cost}${b.freq ? ` · <span class="freq">🔁 ${b.freq}</span>` : ""}${b.alt ? ` · ${b.alt}` : ""}</div>
    ${b.warn ? `<div class="leg-warn">⚠️ ${b.warn}</div>` : ""}
  </div></div>`;
}

// ---------- Booking partners (business model demo: "coming soon", no real booking yet) ----------
// Logos: Wikimedia Commons; trademarks of their owners, shown for identification only.
const PARTNER_LOGO = {
  booking: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/be/Booking.com_logo.svg/250px-Booking.com_logo.svg.png",
  omio: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/64/OMIO_blue.svg/250px-OMIO_blue.svg.png",
  uefa: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b5/UEFA_logo.svg/250px-UEFA_logo.svg.png",
};
function partnersHtml(plan, q) {
  const nights = plan.hotels.reduce((s, x) => s + x.nights, 0);
  const rides = plan.legs.filter(l => l.fromPt.key !== l.toPt.key).length;
  const tile = (id, icon, title, what, cta) => `
    <button class="partner" data-partner="${id}" type="button">
      <span class="soon">Coming soon</span>
      <span class="p-icon">${icon}</span><b>${title}</b>
      <img class="p-logo" src="${PARTNER_LOGO[id]}" alt="" loading="lazy" onerror="this.remove()">
      <small>${what}</small>
      <span class="p-cta">${cta}</span>
    </button>`;
  return `<div class="card partners no-print"><h2>🧾 סוגרים את הטיול</h2>
    <p class="sub">בקרוב תוכלו להזמין את כל חלקי הטיול ישירות מגול הדרך, אצל השותפים שלנו.</p>
    <div class="partner-grid">
      ${tile("booking", "🏨", "לינה", nights ? `${nights} לילות ב${plan.hotels.map(x => x.city).join(" ו")}` : "מלונות ליד האצטדיונים", "הזמנת מלון")}
      ${tile("omio", "🚆", "כרטיסי נסיעה", rides ? `${rides} נסיעות בין ערים במסלול` : "רכבות ואוטובוסים בין ערים", "הזמנת כרטיסי רכבת")}
      ${tile("uefa", "🎟️", "כרטיסים למשחקים", `${plan.path.length} משחקים במסלול`, "הזמנת כרטיסים")}
    </div>
  </div>`;
}

// ---------- "Hit the road": links to Google Flights / Google Maps (no API key needed) ----------
// Stadiums go by exact coordinates (names like "Coliseum" are ambiguous); cities go by English name.
const gPlace = (p) => (p.stadium ? `${p.lat},${p.lng}` : p.key || p.label);
const gMaps = (from, to, mode) => "https://www.google.com/maps/dir/?api=1&origin=" + encodeURIComponent(gPlace(from))
  + "&destination=" + encodeURIComponent(gPlace(to)) + "&travelmode=" + (mode === "car" ? "driving" : "transit");
const gFlights = (text) => "https://www.google.com/travel/flights?hl=iw&q=" + encodeURIComponent(text);
const extLink = (href, label, kind, target = "", day = null) => `<a class="g-link" href="${href}" target="_blank" rel="noopener" data-lc="${kind}" data-lc-target="${h(target)}"${day != null ? ` data-lc-day="${isoOf(day)}"` : ""}>${label}</a>`;

function goHtml(plan, q) {
  const base = pointOfDest(DEST[q.dest]);
  const legs = plan.timeline.filter(b => b.kind === "leg");
  const between = legs.filter(l => l.fromPt.key !== l.toPt.key);
  const local = legs.filter(l => l.fromPt.key === l.toPt.key && l.toPt.stadium);
  const legRow = (l, label) => `<div class="g-row"><span class="ic">${MODE_ICON[l.mode] || "🧭"}</span><span class="g-txt">${label}<small>${fmtDate(l.day)} · ${fmtHours(l.hours)}</small></span>${
    l.mode === "flight" ? extLink(gFlights(`One way flights from ${l.fromPt.key || l.fromPt.label} to ${l.toPt.key || l.toPt.label} on ${isoOf(l.day)}`), "Google Flights", "flight_leg", `${l.fromPt.key} -> ${l.toPt.key}`, l.day)
    : extLink(gMaps(l.fromPt, l.toPt, q.mode), "Google Maps", l.fromPt.key === l.toPt.key ? "maps_stadium" : "maps_intercity", `${l.fromPt.key} -> ${l.toPt.stadium || l.toPt.key}`, l.day)}</div>`;
  return `<div class="card go-card"><h2>🧭 יוצאים לדרך</h2><p class="sub">קישורים מוכנים לגוגל עם הערים והתאריכים של המסלול.</p>
    <div class="g-row g-main"><span class="ic">✈️</span><span class="g-txt">טיסות: תל אביב ⇄ ${DEST[q.dest].he}<small>⁦${fmtDate(q.arrDay)} – ${fmtDate(q.depDay)}⁩</small></span>
      ${extLink(gFlights(`Flights to ${base.key} from Tel Aviv on ${q.arrIso} through ${q.depIso}`), "Google Flights", "flights", `Tel Aviv -> ${base.key}`)}</div>
    ${between.length ? `<h3>מעברים בין ערים</h3>${between.map(l => legRow(l, `${l.fromPt.label} ← ${l.toPt.label}${l.toPt.stadium ? ` <span class="g-st">(${l.toPt.stadium})</span>` : ""}`)).join("")}` : ""}
    ${local.length ? `<h3>הדרך לאצטדיון</h3>${local.map(l => legRow(l, `🏟️ ${l.toPt.stadium}, ${l.toPt.label}`)).join("")}` : ""}
    ${legs.length ? `<p class="sub g-note">בגוגל מפות בוחרים את שעת היציאה בעצמכם${q.mode === "car" ? "" : " (ברירת המחדל היא \"עכשיו\")"}.</p>` : ""}
  </div>`;
}

function timelineHtml(plan, q) {
  const byDay = new Map();
  for (const b of plan.timeline) { if (!byDay.has(b.day)) byDay.set(b.day, []); byDay.get(b.day).push(b); }
  let n = 0;
  return [...byDay.entries()].map(([d, blocks]) => `<div class="day"><div class="day-head">יום ${d - q.arrDay + 1} · ${fmtDate(d)}</div>${blocks.map(b => {
    if (b.kind === "match") { n++; return `<div class="num-row"><span class="num">${n}</span>${matchCard(b.f, { schedule: b.schedule })}</div>`; }
    if (b.kind === "leg") return legHtml(b);
    if (b.kind === "night") return `<div class="row night"><span class="ic">🛏️</span>לינה ב${b.city} (~€${b.price})</div>`;
    return `<div class="row"><span class="ic">${b.kind === "arrive" ? "🛬" : "🛫"}</span>${b.time} · ${b.label}</div>`;
  }).join("")}</div>`).join("");
}

function allMatchesHtml(plan) {
  if (!state.cands.length) return `<div class="empty">אין משחקים בטווח – נסה להגדיל את זמן הנסיעה או לאפשר מעברים בין ערים.</div>`;
  const byDay = new Map();
  for (const f of state.cands) { if (!byDay.has(f.day)) byDay.set(f.day, []); byDay.get(f.day).push(f); }
  const q = state.q;
  return [...byDay.entries()].map(([d, list]) => `<div class="day"><div class="day-head">${fmtDate(d)} · ${list.length} משחקים</div>${list.map(f => {
    const chosen = plan.path.some(g => g.id === f.id);
    let action;
    if (chosen) action = `<div class="m-action"><span class="in-plan">✅ במסלול</span><button class="btn small ghost" data-toggle="${f.id}">➖ הסר</button></div>`;
    else {
      const fit = fitCheck(f, plan);
      const fb = f.fromBase.kind === "none" ? "" : `<span class="from-base">${MODE_ICON[f.fromBase.kind] || ""} ${fmtHours(f.fromBase.hours)} מ${DEST[q.dest].he}</span>`;
      action = `<div class="m-action">${fb}${
        fit.kind === "fits" ? `<span class="fits">✓ משתלב בלי לוותר על משחק</span><button class="btn small" data-toggle="${f.id}">➕ הוסף</button>`
        : fit.kind === "swap" ? `<span class="reason">ייכנס במקום: ${fit.drop.map(g => `${TEAM[g.home].he}–${TEAM[g.away].he}`).join(", ")}</span><button class="btn small ghost" data-toggle="${f.id}">🔄 החלף</button>`
        : `<span class="reason">${fit.reason}</span>`}</div>`;
    }
    return `<div class="${chosen ? "chosen" : ""}">${matchCard(f, { compact: true, action })}</div>`;
  }).join("")}</div>`).join("");
}

// Would match f fit into this plan? Runs the optimiser with the current matches + f forced in.
function fitCheck(f, plan) {
  // f is mandatory; the current matches are strongly preferred, so only true conflicts get dropped.
  const path = optimise(state.cands, state.q, profileFor("custom"), { forced: new Set([f.id]), keep: new Set(plan.path.map(g => g.id)) });
  if (!path.some(g => g.id === f.id)) {
    const r = whyNot(f, plan.path, state.q);
    return { kind: "no", reason: r || "לא משתלב בזמנים של חלון הטיול" };
  }
  const drop = plan.path.filter(g => !path.some(x => x.id === g.id));
  return drop.length ? { kind: "swap", drop } : { kind: "fits" };
}

// ---------- Map ----------
const LINE = { train: { color: "#15803d", weight: 4 }, bus: { color: "#65a30d", weight: 3, dashArray: "2 6" }, metro: { color: "#64748b", weight: 2 }, walk: { color: "#64748b", weight: 2 }, car: { color: "#2563eb", weight: 4 }, flight: { color: "#d97706", weight: 3, dashArray: "8 8" } };
function arc(a, b) {
  // gentle curve for flights
  const pts = [], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
  const cx = mx - dy * 0.2, cy = my + dx * 0.2;
  for (let t = 0; t <= 1; t += 0.05) pts.push([(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * cx + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * cy + t * t * b[1]]);
  return pts;
}
function drawMap(plan, dest) {
  const el = $("#map");
  if (!el) return;
  if (!window.L) { el.innerHTML = '<div class="empty">המפה לא נטענה (אין חיבור לאינטרנט)</div>'; return; }
  if (map) { map.remove(); map = null; }
  map = L.map("map", { zoomControl: true, scrollWheelZoom: false });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap contributors", maxZoom: 18, className: "map-tiles" }).addTo(map);
  const bounds = [[dest.lat, dest.lng]];
  L.marker([dest.lat, dest.lng], { icon: L.divIcon({ className: "", html: `<div class="base-marker">🛬 ${dest.he}</div>`, iconSize: null }), zIndexOffset: 500 }).addTo(map);

  // Other fixtures in range (grouped per stadium)
  const chosenIds = new Set(plan.path.map(f => f.id));
  const byStadium = new Map();
  for (const f of state.cands) { if (chosenIds.has(f.id)) continue; const k = f.home + f.day; if (!byStadium.has(k)) byStadium.set(k, f); }
  for (const f of byStadium.values()) {
    const t = TEAM[f.home];
    L.marker([t.lat, t.lng], { icon: L.divIcon({ className: "", html: `<div class="other-marker">${crest(f.home, "crest")}</div>`, iconSize: [26, 26], iconAnchor: [13, 13] }) })
      .addTo(map).bindPopup(`<div class="pop"><b>${t.he} – ${TEAM[f.away].he}</b><br>${fmtDate(f.day)} ${f.time} · ${COMPETITIONS[f.comp].name}<br><bdi>${t.stadium}</bdi><br>${fmtHours(f.fromBase.hours)} מ${dest.he}<br><button class="btn small" data-toggle="${f.id}">➕ הוסף למסלול</button></div>`);
    if (plan.path.length < 1) bounds.push([t.lat, t.lng]);
  }

  // Route legs
  for (const l of plan.legs) {
    const a = [l.fromPt.lat, l.fromPt.lng], b = [l.toPt.lat, l.toPt.lng];
    const style = LINE[l.mode] || LINE.train;
    L.polyline(l.mode === "flight" ? arc(a, b) : [a, b], { ...style, opacity: 0.9 }).addTo(map)
      .bindTooltip(`${MODE_ICON[l.mode] || ""} ${l.label} · ${fmtHours(l.hours)}${l.freq ? " · " + l.freq : ""}`, { sticky: true });
  }
  // Chosen matches
  plan.path.forEach((f, i) => {
    const t = TEAM[f.home];
    bounds.push([t.lat, t.lng]);
    L.marker([t.lat, t.lng], { zIndexOffset: 1000, icon: L.divIcon({ className: "", html: `<div class="route-marker">${crest(f.home, "crest")}<span>${i + 1}</span></div>`, iconSize: [38, 38], iconAnchor: [19, 19] }) })
      .addTo(map).bindPopup(`<div class="pop"><b>${i + 1}. ${t.he} – ${TEAM[f.away].he}</b><br>${fmtDate(f.day)} ${f.time} · ${COMPETITIONS[f.comp].name}<br><bdi>${t.stadium}</bdi><br>${STATUS_ICON[f.status.state]} ${f.status.label}<br><button class="btn small ghost" data-toggle="${f.id}">➖ הסר מהמסלול</button></div>`);
  });
  map.fitBounds(L.latLngBounds(bounds).pad(0.2));
}

function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 3200);
}

document.addEventListener("click", (e) => {
  const pt = e.target.closest("[data-partner]");
  if (pt) { toast("בקרוב: הזמנה ישירה דרך גול הדרך ⚽"); logClick("partner", state.q.dest, pt.dataset.partner); return; }
  const lc = e.target.closest("[data-lc]");
  if (lc) { logClick(lc.dataset.lc, state.q.dest, lc.dataset.lcTarget, lc.dataset.lcDay); return; } // the link opens normally
  const fx = e.target.closest("[data-fix]");
  if (fx) { applyFix(FIX_ACTS[+fx.dataset.fix]); return; }
  const tg = e.target.closest("[data-toggle]");
  if (tg) { toggleMatch(tg.dataset.toggle); return; }
  const g = e.target.closest("[data-go]");
  if (g && !g.disabled) { const n = +g.dataset.go; if (n === 4 && !state.plans.length) return; go(n); }
});

function stageHe(s) {
  const m = { "League phase": "שלב הליגה", "League phase MD8": "שלב הליגה – מחזור 8", Playoff: "פלייאוף", R32: "סיבוב 32", R16: "שמינית גמר", QF: "רבע גמר", SF: "חצי גמר", R3: "סיבוב 3", R4: "סיבוב 4", R5: "סיבוב 5" };
  if (ROUND_HE[s]) return ROUND_HE[s];
  const md = /^League phase MD(\d+)$/.exec(s);
  if (md) return `שלב הליגה – מחזור ${md[1]}`;
  return m[s] || s;
}

// Leagues we plan to add next (shown as "coming soon" in step 1). Logos: Wikipedia / Wikimedia Commons.
const WM = "https://thumb.wikimedia.org/wikipedia/";
const SOON_COUNTRIES = [
  { id: "POR", name: "פורטוגל", league: "ליגה פורטוגל", logo: WM + "commons/thumb/d/d5/Liga_Portugal_Betclic_logo.svg/120px-Liga_Portugal_Betclic_logo.svg.png" },
  { id: "NED", name: "הולנד", league: "ארדיביזי", logo: WM + "commons/thumb/8/81/VriendenLoterij_Eredivisie_Logo.png/120px-VriendenLoterij_Eredivisie_Logo.png" },
  { id: "BEL", name: "בלגיה", league: "הליגה הבלגית", logo: WM + "commons/thumb/8/8e/Jupilier_Pro_League_%28black%29.png/120px-Jupilier_Pro_League_%28black%29.png" },
  { id: "SCO", name: "סקוטלנד", league: "הפרמיירשיפ הסקוטית", logo: WM + "en/thumb/e/ea/Scottish_Premiership_logo.svg/120px-Scottish_Premiership_logo.svg.png" },
];
function soonCountriesHtml() {
  return `<div class="soon-row"><span class="soon-label">🔜 בקרוב:</span>${SOON_COUNTRIES.map(c =>
    `<button type="button" class="soon-country" data-soon="${c.name}" data-soon-id="${c.id}" title="${c.league}"><span class="logo-pill"><img class="crest sm" src="${c.logo}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"></span>${c.name}<span class="soon-tag">בקרוב</span></button>`).join("")}
    <button type="button" class="soon-country soon-more" data-soon-more>➕ ועוד ליגות באירופה בהמשך</button></div>`;
}
document.addEventListener("click", (e) => {
  const s = e.target.closest("[data-soon]");
  if (s) { toast(`${s.dataset.soon} בדרך! אנחנו מרחיבים את גול הדרך לעוד ליגות באירופה ⚽`); logClick("expansion", state.q.dest, s.dataset.soonId); }
  if (e.target.closest("[data-soon-more]")) { toast("גול הדרך מתרחב בהדרגה לעוד מדינות וליגות ברחבי אירופה ⚽"); logClick("expansion", state.q.dest, "MORE"); }
});

// Hero competition logos
$("#heroLogos").innerHTML = ["PL", "LL", "BL", "SA", "L1", "UCL", "UEL", "UECL"].map(id => `<span class="hero-logo" title="${COMPETITIONS[id].name}"><img src="${logo(id)}" alt="${COMPETITIONS[id].name}"></span>`).join("")
  + `<span class="hero-more">+ גביעים מקומיים</span>`
  + `<span class="hero-soon">🔜 בקרוב: עוד ליגות באירופה</span>`;

// Data freshness badge
{
  const u = FIXTURE_META.updated ? new Date(FIXTURE_META.updated) : null;
  const when = u ? `${u.getDate()}.${u.getMonth() + 1}.${u.getFullYear()}` : "—";
  $("#dataBadge").innerHTML = `<span class="live"></span>לוח משחקים לעונת 2026/27 · ${FIXTURE_META.real.toLocaleString()} משחקים · עודכן ${when}`;
  $("#dataBadge").title = `מקור: ${FIXTURE_META.source}. ליגות ושלב הליגה באירופה – נתונים רשמיים כולל שינויי מועדים לטלוויזיה. גביעים – זוגות שכבר הוגרלו (ויקיפדיה). שלבים שעוד לא הוגרלו מוצגים כ"שלבים צפויים בחלון שלך".`;
}

// Re-open a saved trip: restore its settings and the exact matches that were in it.
window.__openTrip = (t) => {
  if (!t?.params) return;
  const { forced = [], ...params } = t.params;
  Object.assign(state.q, params);
  state.forced = new Set(); state.excluded = new Set(); state.keep = new Set();
  computePlans();
  const ids = new Set(state.cands.map(f => f.id));
  const keep = forced.filter(id => ids.has(id));
  if (keep.length) { state.forced = new Set(keep); computeCustom(); }
  if (keep.length < forced.length) toast("חלק מהמשחקים בטיול השמור כבר לא בלוח (שוחקו או הוזזו) – המסלול עודכן.");
  go(4);
};

render(false);
initAuth((u) => { if (!u && state.step === 4) { state.plans = []; go(3); } });
console.info(`גול הדרך: ${FIXTURE_META.real} fixtures (${FIXTURE_META.source}, updated ${FIXTURE_META.updated}), ${FIXTURE_META.knownTies} known cup ties at lower-league grounds. Supabase: ${hasSupabase() ? "on" : "off"}`);
