// גול הדרך – planning engine: travel model (rail corridors + frequency, car, flights),
// fixture date status, multi-match route optimisation incl. cross-country transfers,
// lodging strategy, budget and matchday schedule.
import { TEAM, COMPETITIONS, COUNTRIES, DERBIES, DEST, CITY_HE } from "./data.js";
import { isoOf, dow, tzOffset } from "./fixtures.js";
import { corridor, viaHub, ISLANDS } from "./rail.js";

const R = 6371;
export function haversine(a, b) {
  const toRad = x => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const DEST_CITY = { london: "London", manchester: "Manchester", liverpool: "Liverpool", newcastle: "Newcastle", madrid: "Madrid", barcelona: "Barcelona", seville: "Seville", valencia: "Valencia", bilbao: "Bilbao", munich: "Munich", cologne: "Cologne", frankfurt: "Frankfurt", berlin: "Berlin", hamburg: "Hamburg", milan: "Milan", turin: "Turin", rome: "Rome", naples: "Naples", bologna: "Bologna", paris: "Paris", lyon: "Lyon", nice: "Nice", lille: "Lille" };
export const pointOfFixture = (f) => { const t = TEAM[f.home]; return { lat: t.lat, lng: t.lng, country: t.country, label: CITY_HE[t.city] || t.city, key: t.city, stadium: t.stadium }; };
export const pointOfDest = (d) => ({ lat: d.lat, lng: d.lng, country: d.country, label: d.he, key: DEST_CITY[d.id] });

// ---------- Travel model ----------
// Flights are opt-in: when off, a leg that would need a plane is unreachable.
let FLIGHTS = false;
export const setFlights = (v) => { FLIGHTS = !!v; };
const NO_ROUTE = (km) => ({ km, hours: 99, cost: 0, label: "אין חיבור יבשתי סביר", kind: "none", freq: null });

// Returns { km, hours, cost, label, kind: walk|metro|bus|train|car|flight|none, freq, approx }
export function travel(a, b, mode) {
  const t = rawTravel(a, b, mode);
  if (t.kind === "flight" && !FLIGHTS) return t.rail || NO_ROUTE(t.km);
  return t;
}
function rawTravel(a, b, mode) {
  const km = Math.round(haversine(a, b) * 1.25);
  const sameCity = a.key && a.key === b.key;
  if (km < 4) return { km, hours: 0.25, cost: 0, label: "הליכה / מונית קצרה", kind: "walk", freq: null };
  if (sameCity || km < 35) {
    return mode === "car"
      ? { km, hours: 0.35 + km / 35, cost: Math.round(km * 0.15) + 15, label: "נסיעה עירונית + חניה", kind: "car", freq: null }
      : { km, hours: 0.45 + km / 28, cost: 5, label: "מטרו / תחבורה עירונית", kind: "metro", freq: "כל 3–10 דק'" };
  }
  const island = (ISLANDS.has(a.key) || ISLANDS.has(b.key));
  const channel = (a.country === "ENG") !== (b.country === "ENG");
  if (island) return flight(km);
  if (mode === "car") {
    let hours = km / 85 + 0.4, cost = km * 0.13;
    if (["FRA", "ITA", "ESP"].includes(a.country)) cost += km * 0.07; // tolls
    let label = "נסיעה ברכב";
    if (channel) { hours += 2; cost += 160; label = "נסיעה ברכב + Eurotunnel"; }
    return { km, hours, cost: Math.round(cost), label, kind: "car", freq: null };
  }
  const c = corridor(a.key, b.key);
  if (c) {
    const isBus = c.freq.includes("אוטובוס");
    const intl = a.country !== b.country;
    const cost = Math.round(km * (intl ? 0.16 : COUNTRIES[a.country].trainEurPerKm) + (c.op.includes("Eurostar") ? 50 : 0));
    const hours = c.hours + 0.5 + (c.op.includes("Eurostar") ? 0.5 : 0); // station ↔ stadium/hotel, Eurostar check-in
    const rail = { km, hours, cost, label: `${isBus ? "אוטובוס" : "רכבת"} – ${c.op}`, kind: isBus ? "bus" : "train", freq: c.freq, approx: false };
    const viaAir = hours > 6.5 ? flight(km) : null;
    if (viaAir && viaAir.hours < hours) return { ...viaAir, alt: `או ${c.op} ברכבת (~${fmtHours(c.hours)})`, rail };
    return rail;
  }
  // One change via a hub (e.g. Lille → London → Birmingham)
  const v = viaHub(a.key, b.key);
  if (v && v.hours < 8) {
    const hours = v.hours + 0.5 + ([v.c1.op, v.c2.op].some(o => o.includes("Eurostar")) ? 0.5 : 0);
    const rail = { km, hours, cost: Math.round(km * (a.country !== b.country ? 0.16 : COUNTRIES[a.country].trainEurPerKm)) + ([v.c1.op, v.c2.op].some(o => o.includes("Eurostar")) ? 50 : 0),
      label: `רכבת – ${v.c1.op} ← ${v.c2.op} (החלפה ב${CITY_HE[v.hub] || v.hub})`, kind: "train", freq: `${v.c1.freq} / ${v.c2.freq}`, approx: false };
    const viaAir = (hours > 6.5 || channel) && km > 400 ? flight(km) : null;
    if (viaAir && viaAir.hours < hours) return { ...viaAir, alt: `או ברכבת עם החלפה ב${CITY_HE[v.hub] || v.hub} (~${fmtHours(hours)})`, rail };
    return rail;
  }
  // Fallback estimate when no curated corridor exists
  if (km > 900 || channel) return flight(km);
  const cc = COUNTRIES[a.country];
  if (a.country !== b.country && km > 500) return flight(km); // long cross-border hops without a direct train
  const hours = km / cc.trainKmh + 0.9;
  const freq = km < 90 ? "2–4 בשעה (משוער)" : km < 300 ? "1–2 בשעה (משוער)" : "כל 1–2 שעות (משוער)";
  return { km, hours, cost: Math.round(km * cc.trainEurPerKm), label: `רכבת – ${a.country === b.country ? cc.rail : "רכבת בין-לאומית"}`, kind: "train", freq, approx: true };
}
function flight(km) {
  return { km, hours: 1.5 + km / 750 + 1.5, cost: 90 + Math.round(km * 0.05), label: "טיסה פנימית (כולל הגעה לשדה ובידוק)", kind: "flight", freq: "כמה טיסות ביום" };
}

const tzOf = (f) => tzOffset(TEAM[f.home].country, f.day);
export const hm = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
export const absStart = (f) => f.utcMin ?? (f.day * 1440 + hm(f.time) - tzOf(f) * 60);
export const fmtTime = (mins) => { mins = ((mins % 1440) + 1440) % 1440; return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(Math.round(mins % 60)).padStart(2, "0")}`; };
export const fmtHours = (h) => h < 1 ? `${Math.round(h * 60)} דק'` : `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, "0")} ש'`;
const HE_DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
export const dayName = (d) => HE_DAYS[dow(d)];
export const fmtDate = (d) => { const s = isoOf(d); return `${HE_DAYS[dow(d)]} ${+s.slice(8, 10)}.${+s.slice(5, 7)}`; };
const fmtShort = (d) => { const s = isoOf(d); return `${+s.slice(8, 10)}.${+s.slice(5, 7)}`; };

// ---------- Date status: is the date/time officially fixed? ----------
export function dateStatus(f, today) {
  const ahead = f.day - today;
  if (f.type === "europe") {
    if (f.qualificationDependent) return { state: "tbd", label: "תלוי בהעפלה", note: "שבוע המשחקים קבוע בלוח אופ\"א, אבל הזוגות עוד לא ידועים – מה שמוצג כאן הוא הערכה. היריבות והמארחות ייקבעו בהגרלה אחרי השלב הקודם." };
    return { state: "final", label: "מועד סופי", note: "משחק אמיתי מלוח שלב הליגה של אופ\"א – תאריך ושעה רשמיים." };
  }
  if (f.type === "cup") {
    if (f.qualificationDependent) return { state: "tbd", label: "תלוי בהעפלה", note: "הזוג כבר נקבע בהגרלה, אבל לפחות אחת הקבוצות צריכה קודם לעבור את הסיבוב הקודם שעוד לא שוחק." };
    if (f.dateRange) return { state: "provisional", label: "יום ייקבע", confirmBy: f.dateRange[0] - 21, note: `הזוג נקבע בהגרלה. ההתאחדות תקבע יום ושעה בין ${fmtDate(f.dateRange[0])} ל${fmtDate(f.dateRange[1])} – כאן מוצג המועד המוקדם.` };
    if (f.timeTBC) return { state: "provisional", label: "שעה תיקבע", note: "התאריך נקבע, שעת הפתיחה תפורסם בהמשך – מוצגת השעה הטיפוסית." };
    return { state: "final", label: "מועד סופי", note: "הזוג נקבע בהגרלה והמועד פורסם רשמית." };
  }
  const comp = COMPETITIONS[f.comp];
  if (ahead <= comp.lagDays) return { state: "final", label: "מועד סופי", note: `${comp.name} מפרסמת מועדים סופיים כ-${Math.round(comp.lagDays / 7)} שבועות מראש – המשחק הזה כבר בתוך החלון.` };
  const confirmBy = f.day - comp.lagDays;
  const a = f.roundAnchor ?? f.day;
  return {
    state: "provisional", label: "מועד זמני", confirmBy,
    note: `${comp.name} קובעת יום ושעה סופיים כ-${Math.round(comp.lagDays / 7)} שבועות מראש (לפי שידורי הטלוויזיה). צפוי להיסגר סביב ${fmtShort(confirmBy)}. עד אז המשחק עשוי לזוז בין ${fmtDate(a - 1)} ל${fmtDate(a + 2)}.`,
  };
}
export const STATUS_ICON = { final: "✅", provisional: "⏳", tbd: "❔" };

// ---------- Attraction & prices ----------
export const isDerby = (f) => DERBIES.includes([f.home, f.away].sort().join("-"));
export function attraction(f) {
  const h = TEAM[f.home], a = TEAM[f.away];
  let s = (4 - h.tier) * 10 + (4 - a.tier) * 6;
  if (isDerby(f)) s += 30;
  if (f.type === "europe") s += f.comp === "UCL" ? 30 : 15;
  if (f.stage && /QF|SF|Quarter|Semi|Final/.test(f.stage)) s += 20;
  return s;
}
export function ticketEstimate(f) {
  let p = [0, 110, 65, 45][TEAM[f.home].tier];
  if (f.comp === "PL") p *= 1.4;
  if (f.comp === "UCL") p *= 1.6; else if (f.comp === "UECL") p *= 0.8;
  if (f.type === "cup") p *= 0.7;
  if (isDerby(f)) p *= 1.35;
  return Math.round(p / 5) * 5;
}
const HOTEL = { London: 190, Paris: 175, Barcelona: 160, Madrid: 140, Munich: 150, Milan: 150, Rome: 150, Manchester: 120, Liverpool: 110, Monaco: 230, Nice: 140, Florence: 140, Naples: 110, Frankfurt: 130, Berlin: 120, Hamburg: 125, Seville: 120, Valencia: 110, Bilbao: 120, Turin: 110, Bologna: 120, Lyon: 120, Lille: 105 };
const hotelPrice = (key) => HOTEL[key] ?? 100;

// ---------- Candidates ----------
export const reachLimit = (q) => (q.allowTransfers ? Math.max(q.transferHours, q.maxHours) : q.maxHours);
export function candidates(fixtures, q, today) {
  const base = pointOfDest(DEST[q.dest]);
  const favs = new Set(q.favorites);
  const limit = reachLimit(q);
  return fixtures
    .filter(f => f.day >= q.arrDay && f.day <= q.depDay && q.comps.includes(f.comp))
    .filter(f => !q.onlyFavorites || favs.has(f.home) || favs.has(f.away))
    .map(f => {
      const point = pointOfFixture(f);
      const fromBase = travel(base, point, q.mode);
      return { ...f, point, fromBase, status: dateStatus(f, today), attraction: attraction(f), fav: favs.has(f.home) || favs.has(f.away), ticket: ticketEstimate(f), abs: absStart(f) };
    })
    .filter(f => f.fromBase.hours <= limit);
}

// ---------- Optimiser (longest path in a time-ordered DAG) ----------
const MATCH_MIN = 115, EXIT_MIN = 30, PRE_MIN = 60;
export const PROFILES = {
  max: { key: "max", name: "מקסימום משחקים", icon: "⚡", desc: "כמה שיותר משחקים בחלון הזמן", matchVal: 100, fav: 60, attr: 1, travel: 4, perDay: 2 },
  fav: { key: "fav", name: "הקבוצות שלי", icon: "❤️", desc: "המסלול נבנה סביב הקבוצות שבחרת", matchVal: 35, fav: 220, attr: 0.6, travel: 6, perDay: 2 },
  big: { key: "big", name: "המשחקים הגדולים", icon: "🏟️", desc: "דרבים, ענקיות ולילות אירופיים", matchVal: 40, fav: 40, attr: 3, travel: 6, perDay: 2 },
  easy: { key: "easy", name: "מינימום נסיעות", icon: "🧳", desc: "משחק אחד ביום לכל היותר, מעט מעברים", matchVal: 60, fav: 70, attr: 0.8, travel: 30, perDay: 1 },
  custom: { key: "custom", name: "המסלול שלי", icon: "✏️", desc: "המסלול שבנית – עם המשחקים שהוספת והסרת", matchVal: 100, fav: 60, attr: 1, travel: 4, perDay: 2 },
};

// Can we go from match g to match f? Returns the travel leg or null.
export function link(g, f, q) {
  if (g.day === f.day && g.home === f.home) return null;
  const t = travel(g.point, f.point, q.mode);
  const gapMin = f.abs - (g.abs + MATCH_MIN + EXIT_MIN);
  if (gapMin < t.hours * 60 + PRE_MIN) return null;
  if (t.hours <= q.maxHours) return t;
  // Longer moves (other region / country) only as a "transfer": the next morning or later.
  // With two or more days between the matches the move can be split over two travel days.
  const maxMove = f.day - g.day >= 2 ? q.transferHours * 2 : q.transferHours;
  if (!q.allowTransfers || t.hours > maxMove || f.day <= g.day) return null;
  const morning = f.day * 1440 + 7 * 60 - tzOf(f) * 60; // leave 07:00 on match day at the earliest
  if (f.abs - Math.max(morning, g.abs + MATCH_MIN + 10 * 60) < t.hours * 60 + PRE_MIN && f.day - g.day < 2) return null;
  return { ...t, transfer: true };
}

const baseTimes = (q) => {
  const c = DEST[q.dest].country;
  return { arrAbs: q.arrDay * 1440 + hm(q.arrTime) - tzOffset(c, q.arrDay) * 60, depAbs: q.depDay * 1440 + hm(q.depTime) - tzOffset(c, q.depDay) * 60 };
};

export function optimise(cands, q, profile, { forced = new Set(), excluded = new Set(), keep = new Set() } = {}) {
  const base = pointOfDest(DEST[q.dest]);
  const { arrAbs, depAbs } = baseTimes(q);
  const nodes = cands.filter(f => !excluded.has(f.id)).sort((a, b) => a.abs - b.abs);
  const val = (f) => (forced.has(f.id) ? 10000 : keep.has(f.id) ? 1000 : 0) + profile.matchVal + (f.fav ? profile.fav : 0) + f.attraction * profile.attr;
  const legCost = (t) => t.hours * profile.travel;
  const best = new Array(nodes.length).fill(-Infinity), prev = new Array(nodes.length).fill(-1);
  const startOk = (f) => f.abs - arrAbs >= f.fromBase.hours * 60 + 90 && f.fromBase.hours <= reachLimit(q);

  for (let j = 0; j < nodes.length; j++) {
    const f = nodes[j];
    if (startOk(f)) best[j] = val(f) - legCost(f.fromBase);
    for (let i = 0; i < j; i++) {
      if (best[i] === -Infinity) continue;
      const g = nodes[i];
      if (profile.perDay === 1 && g.day === f.day) continue;
      // forced matches between g and f must not be skipped
      const t = link(g, f, q);
      if (!t) continue;
      const v = best[i] + val(f) - legCost(t);
      if (v > best[j]) { best[j] = v; prev[j] = i; }
    }
  }
  let end = -1, endVal = -Infinity;
  for (let j = 0; j < nodes.length; j++) {
    if (best[j] === -Infinity) continue;
    const back = travel(nodes[j].point, base, q.mode);
    if (nodes[j].abs + MATCH_MIN + EXIT_MIN + back.hours * 60 + 150 > depAbs) continue;
    const v = best[j] - legCost(back);
    if (v > endVal) { endVal = v; end = j; }
  }
  const path = [];
  for (let k = end; k >= 0; k = prev[k]) path.unshift(nodes[k]);
  return path;
}

// Why can't match f join this path? Returns a short Hebrew reason, or null if it fits.
export function whyNot(f, path, q) {
  const { arrAbs, depAbs } = baseTimes(q);
  const base = pointOfDest(DEST[q.dest]);
  const name = (g) => `${TEAM[g.home].he}–${TEAM[g.away].he}`;
  if (f.fromBase.kind === "none") return "אין חיבור יבשתי סביר – אפשר לאפשר טיסות בשלב 3";
  if (f.abs - arrAbs < f.fromBase.hours * 60 + 90) return `מתחיל מוקדם מדי – לא מספיקים להגיע אחרי הנחיתה (${fmtHours(f.fromBase.hours)} נסיעה)`;
  const back = travel(f.point, base, q.mode);
  if (f.abs + MATCH_MIN + EXIT_MIN + back.hours * 60 + 150 > depAbs) return "נגמר מאוחר מדי – לא מספיקים לחזור לפני היציאה";
  const same = path.find(g => Math.abs(g.abs - f.abs) < 30);
  if (same) return `באותה שעה כמו ${name(same)}`;
  const prev = path.filter(g => g.abs < f.abs).pop(), next = path.find(g => g.abs > f.abs);
  for (const g of [prev, next].filter(Boolean)) {
    const [x, y] = g.abs < f.abs ? [g, f] : [f, g];
    if (link(x, y, q)) continue;
    const t = travel(x.point, y.point, q.mode);
    if (t.kind === "none") return `אין חיבור יבשתי סביר אל/מ${g.point.label}`;
    if (x.day === y.day) return `מתנגש עם ${name(g)} – ${fmtHours(t.hours)} נסיעה בין האצטדיונים, אין מספיק זמן`;
    return `המעבר אל/מ${name(g)} ב${g.point.label} ארוך מדי (${fmtHours(t.hours)})`;
  }
  return null;
}

// ---------- Plan assembly ----------
export function buildPlan(path, q, profile) {
  const destObj = DEST[q.dest];
  const base = pointOfDest(destObj);
  const days = [];
  for (let d = q.arrDay; d <= q.depDay; d++) days.push(d);

  const singleBase = path.every(f => f.fromBase.hours <= 1.3);
  const sleep = {};
  for (const d of days.slice(0, -1)) {
    if (singleBase) { sleep[d] = base; continue; }
    const today = path.filter(f => f.day === d);
    const next = path.find(f => f.day > d);
    if (today.length) sleep[d] = today[today.length - 1].point;
    else if (next) sleep[d] = next.point;
    else sleep[d] = base;
  }

  const timeline = [];
  let pos = base, totalHours = 0, totalKm = 0, transportCost = 0;
  const legs = [];
  const name = (p) => (p.stadium ? `${p.stadium}, ${p.label}` : p.label);
  const pushLeg = (from, to, day, why, afterMatch) => {
    if (haversine(from, to) < 1.5) return null;
    const t = travel(from, to, q.mode);
    totalHours += t.hours; totalKm += t.km; transportCost += t.cost;
    const leg = { ...t, mode: t.kind, kind: "leg", day, from: name(from), to: name(to), why, fromPt: from, toPt: to };
    if (afterMatch && q.mode !== "car" && t.kind === "train" && t.hours > 1.2) {
      const end = hm(afterMatch.time) + MATCH_MIN + 20;
      if (end > 21 * 60 + 30) leg.warn = `המשחק נגמר בסביבות ${fmtTime(end)} – בדוק שיש רכבת מאוחרת, או שקול ללון ב${afterMatch.point.label}.`;
    }
    if (t.hours > q.maxHours) leg.transfer = true;
    timeline.push(leg); legs.push(leg);
    return leg;
  };
  timeline.push({ kind: "arrive", day: q.arrDay, label: `הגעה ל${destObj.he}`, time: q.arrTime });
  for (const d of days) {
    const matches = path.filter(f => f.day === d);
    matches.forEach((f, i) => {
      const leg = pushLeg(pos, f.point, d, i ? "ישר מהמשחק הקודם" : "לכיוון האצטדיון", i ? matches[i - 1] : null);
      timeline.push({ kind: "match", day: d, f, schedule: matchSchedule(f, leg, matches[i + 1]) });
      pos = f.point;
    });
    const lastMatch = matches[matches.length - 1];
    if (d === q.depDay) {
      pushLeg(pos, base, d, "חזרה לנקודת היציאה", lastMatch);
      timeline.push({ kind: "depart", day: d, label: `סיום הטיול ב${destObj.he}`, time: q.depTime });
    } else {
      const s = sleep[d];
      pushLeg(pos, s, d, matches.length ? "חזרה ללינה" : "מעבר לבסיס הבא", lastMatch);
      pos = s;
      timeline.push({ kind: "night", day: d, city: s.label, price: hotelPrice(s.key) });
    }
  }

  const hotels = [];
  for (const d of days.slice(0, -1)) {
    const c = sleep[d].label;
    const last = hotels[hotels.length - 1];
    const surge = path.some(f => f.day === d && f.point.label === c && f.attraction > 40) ? 1.2 : 1;
    const price = Math.round(hotelPrice(sleep[d].key) * surge);
    if (last && last.city === c) { last.nights++; last.cost += price; }
    else hotels.push({ city: c, from: d, nights: 1, cost: price });
  }

  const nTripDays = days.length;
  const tickets = path.reduce((s, f) => s + f.ticket, 0);
  const lodging = hotels.reduce((s, h) => s + h.cost, 0);
  const transport = transportCost + (q.mode === "car" ? nTripDays * 55 + path.length * 20 : nTripDays * 8);
  const food = nTripDays * 55;
  const budget = { tickets, lodging, transport: Math.round(transport), food, total: Math.round(tickets + lodging + transport + food) };
  const cities = [...new Set(path.map(f => f.point.label))];
  const countries = [...new Set(path.map(f => f.point.country))];
  return { profile, path, timeline, legs, hotels, budget, singleBase, totalHours, totalKm, cities, countries, nTripDays, base: destObj };
}

function matchSchedule(f, leg, nextMatch) {
  const k = hm(f.time);
  const travelMin = leg ? Math.round(leg.hours * 60) : 15;
  const steps = [];
  const leave = Math.floor((k - PRE_MIN - 75 - travelMin) / 5) * 5;
  steps.push([leave, leg ? `יציאה – ${leg.label} (${fmtHours(leg.hours)})${leg.freq ? ` · תדירות: ${leg.freq}` : ""}` : "יציאה מהמלון לכיוון האצטדיון"]);
  steps.push([k - PRE_MIN - 75, "הגעה לאזור האצטדיון – אוכל ופאבים של אוהדי הבית"]);
  steps.push([k - PRE_MIN, `פתיחת שערים – כניסה ל-${TEAM[f.home].stadium} (בדיקות ביטחון, כדאי להגיע מוקדם)`]);
  steps.push([k, "שריקת פתיחה ⚽"]);
  steps.push([k + MATCH_MIN - 5, "שריקת סיום (משוער)"]);
  if (nextMatch) steps.push([k + MATCH_MIN, "⚠️ יציאה מיידית – יש משחק נוסף היום"]);
  else steps.push([k + MATCH_MIN + 20, "המתנה ~20 דק' לפיזור העומס בתחנות, ואז יציאה"]);
  return steps.map(([t, txt]) => ({ time: fmtTime(t), txt }));
}

export function compareModes(path, q) {
  const res = {};
  for (const mode of ["public", "car"]) {
    const plan = buildPlan(path, { ...q, mode }, PROFILES.max);
    res[mode] = { hours: plan.totalHours, cost: plan.budget.transport };
  }
  return res;
}

export function insights(plan, q) {
  const out = [];
  const { path } = plan;
  if (!path.length) return out;
  out.push(`${path.length} משחקים ב-${plan.cities.length} ערים${plan.countries.length > 1 ? ` וב-${plan.countries.length} מדינות` : ""}, ${fmtHours(plan.totalHours)} נסיעה בסך הכל (${Math.round(plan.totalKm)} ק"מ).`);
  out.push(plan.singleBase ? `כל המשחקים במרחק נסיעת יום – אפשר להישאר כל הטיול במלון אחד ב${plan.base.he}.` : `המסלול עובר בכמה ערים – ${plan.hotels.length} מלונות לאורך הטיול (${plan.hotels.map(h => h.city).join(" ← ")}).`);
  const doubles = Object.values(path.reduce((m, f) => ((m[f.day] = (m[f.day] || 0) + 1), m), {})).filter(n => n > 1).length;
  if (doubles) out.push(`כולל ${doubles} ימים עם שני משחקים באותו יום – הזמנים צפופים, כדאי לעקוב אחרי הלו"ז.`);
  const transfers = plan.legs.filter(l => l.transfer);
  if (transfers.length) out.push(`🚄 ${transfers.length === 1 ? "מעבר ארוך אחד" : `${transfers.length} מעברים ארוכים`}: ${transfers.map(l => `${l.fromPt.label} → ${l.toPt.label} (${l.label}, ${fmtHours(l.hours)})`).join("; ")}.`);
  const prov = path.filter(f => f.status.state !== "final");
  if (prov.length) {
    const by = Math.max(...prov.filter(f => f.status.confirmBy).map(f => f.status.confirmBy), -Infinity);
    out.push(`⏳ ${path.length - prov.length} מתוך ${path.length} משחקים כבר במועד סופי.${by > 0 ? ` שאר המועדים צפויים להיסגר עד ~${fmtShort(by)}. עד אז כדאי להזמין לינה עם ביטול חינם.` : ""}`);
  } else out.push("✅ כל המשחקים במסלול כבר במועד סופי – אפשר להזמין הכול.");
  const derby = path.find(f => isDerby(f));
  if (derby) out.push(`🔥 דרבי במסלול: ${TEAM[derby.home].he} נגד ${TEAM[derby.away].he} – הכרטיסים נגמרים מהר.`);
  if (q.mode === "car") plan.countries.forEach(c => out.push(`🚗 ${COUNTRIES[c].zone}`));
  if (path.some(f => f.comp === "PL" && TEAM[f.home].tier === 1)) out.push("🎟️ במועדוני הצמרת בפרמייר ליג רוב הכרטיסים נמכרים לחברי מועדון – כדאי לקנות חברות מראש או להשתמש בפלטפורמת המכירה החוזרת הרשמית.");
  return out;
}
