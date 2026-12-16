// Explains empty or partial results: why a favourite team is missing from the route,
// and why a search found no route at all. Each explanation can carry one-click "fixes"
// that app.js applies to the search and then rebuilds the route.
import { COMPETITIONS, COUNTRIES, TEAM, DEST, CITY_HE } from "./data.js";
import { INTL_BREAKS, dayNum, isoOf } from "./fixtures.js";
import { travel, pointOfDest, pointOfFixture, reachLimit, whyNot, setFlights, fmtHours, fmtDate } from "./engine.js";

const SEASON_FIRST = dayNum("2026-08-15"), SEASON_LAST = dayNum("2027-05-31");
const MAX_TRANSFER = 8; // the slider's maximum in step 3

const teamHe = (id) => TEAM[id]?.he || id;
const cityOf = (f) => CITY_HE[TEAM[f.home]?.city] || TEAM[f.home]?.city || "";
export const matchName = (f) => `${teamHe(f.home)}–${teamHe(f.away)}`;

// Travel time from the base, also when flights are needed (computed with flights on, then restored).
function reachOf(f, q) {
  const base = pointOfDest(DEST[q.dest]), point = pointOfFixture(f);
  const land = travel(base, point, q.mode);
  if (land.kind !== "none") return { hours: land.hours, flight: false };
  setFlights(true);
  const air = travel(base, point, q.mode);
  setFlights(q.allowTransfers && q.allowFlights);
  return air.kind === "none" ? null : { hours: air.hours, flight: true };
}

// The fix that makes a match at this travel time reachable.
function reachFix(r) {
  if (!r) return null;
  const hours = Math.min(MAX_TRANSFER, Math.ceil(r.hours * 2) / 2);
  if (r.flight || r.hours > MAX_TRANSFER) return { label: "✈️ לאפשר טיסות פנימיות", act: { t: "reach", hours: MAX_TRANSFER, flights: true } };
  return { label: `🚆 לאפשר נסיעה של עד ${fmtHours(hours)}`, act: { t: "reach", hours } };
}

// Move the trip window (same length) so that it contains day d.
function datesFix(d, q, today, extra = {}) {
  const len = q.depDay - q.arrDay;
  let from = Math.max(today, d - Math.floor(len / 2), SEASON_FIRST);
  let to = Math.min(from + len, SEASON_LAST);
  from = Math.max(today, Math.min(from, to - len));
  if (d < from || d > to) return null;
  return { label: `📅 להזיז את הטיול ל־⁦${fmtDate(from).split(" ")[1]}–${fmtDate(to).split(" ")[1]}⁩`, act: { t: "dates", from: isoOf(from), to: isoOf(to), ...extra } };
}

// ---- A: favourite teams that are not in the route ----
export function teamReport(q, plan, cands, fixtures, today) {
  const inPlan = new Set(plan.path.flatMap(f => [f.home, f.away]));
  const limit = reachLimit(q);
  const base = DEST[q.dest].he;
  return q.favorites.filter(id => !inPlan.has(id)).map(id => {
    const mine = fixtures.filter(f => f.home === id || f.away === id).sort((a, b) => a.day - b.day);
    const games = mine.filter(f => f.day >= q.arrDay && f.day <= q.depDay).map(f => {
      if (!q.comps.includes(f.comp)) {
        return { f, code: "team_comp_not_selected", reason: `${COMPETITIONS[f.comp].name} לא מסומן בשלב 2`, fix: { label: `➕ להוסיף את ${COMPETITIONS[f.comp].name}`, act: { t: "comp", comp: f.comp } } };
      }
      const c = cands.find(x => x.id === f.id);
      if (!c) {
        const r = reachOf(f, q);
        const reason = !r ? `${cityOf(f)} – אין דרך סבירה להגיע מ${base}`
          : r.flight && !(q.allowTransfers && q.allowFlights) ? `${cityOf(f)} – רחוק מ${base}, צריך טיסה פנימית (${fmtHours(r.hours)})`
          : `${cityOf(f)} – ${fmtHours(r.hours)} נסיעה מ${base}, יותר מ־${fmtHours(limit)} שהגדרת`;
        return { f, code: "team_too_far", reason, fix: reachFix(r) };
      }
      const why = whyNot(c, plan.path, q);
      const timing = why && /מוקדם מדי|מאוחר מדי/.test(why);
      return { f, code: "team_conflict", reason: why || "לא נכנס למסלול האוטומטי", fix: timing ? null : { label: "⭐ להכניס למסלול", act: { t: "force", id: f.id } } };
    });
    let next = null;
    if (!games.length) {
      const after = mine.find(f => f.day > q.depDay);
      const before = [...mine].reverse().find(f => f.day < q.arrDay && f.day >= today);
      const near = [after, before].filter(Boolean).sort((a, b) => Math.abs(a.day - q.arrDay) - Math.abs(b.day - q.arrDay))[0];
      if (near) {
        const r = reachOf(near, q);
        next = { f: near, code: "team_no_games", city: cityOf(near), hours: r?.hours ?? null,
          fix: datesFix(near.day, q, today, q.comps.includes(near.comp) ? {} : { comp: near.comp }) };
      }
    }
    return { id, games, next };
  });
}

// ---- C: why there is no route at all ----
function breakName(from, to) {
  const md = (d) => isoOf(d).slice(5);
  if (to < SEASON_FIRST) return "העונה עוד לא התחילה";
  if (from > SEASON_LAST || md(from) >= "06-01" && md(from) <= "08-10") return "פגרת הקיץ – העונה הסתיימה";
  if (INTL_BREAKS.map(dayNum).some(s => s >= from - 3 && s <= to + 3)) return "פגרת נבחרות";
  if (md(from) >= "12-21" || md(to) <= "01-04") return "פגרת החגים והחורף";
  return null;
}

export function emptyReport(q, plan, cands, fixtures, today) {
  if (plan.path.length) return null;
  const all = fixtures.filter(f => f.day >= q.arrDay && f.day <= q.depDay);
  const base = DEST[q.dest].he;
  if (!all.length) {
    const later = fixtures.filter(f => f.day > q.depDay).sort((a, b) => a.day - b.day);
    const day = later[0]?.day;
    const where = [...new Set(later.filter(f => f.day === day).map(f => COUNTRIES[COMPETITIONS[f.comp].country]?.name).filter(Boolean))].join(", ");
    // The date fix aims at the first match the user can actually reach from the base, in the competitions they picked.
    const limit = reachLimit(q);
    const near = later.find(f => q.comps.includes(f.comp) && (reachOf(f, q)?.hours ?? 99) <= limit);
    return {
      code: "no_matches", title: "אין משחקים בכלל בתאריכים האלה",
      text: `בין ${fmtDate(q.arrDay)} ל־${fmtDate(q.depDay)} אין אף משחק באף אחת מהליגות והמפעלים שבאתר${breakName(q.arrDay, q.depDay) ? ` (${breakName(q.arrDay, q.depDay)})` : ""}.`
        + (day ? ` המשחקים חוזרים ב${fmtDate(day)}${where ? ` ב${where}` : ""}.` : "")
        + (near && near.day !== day ? ` המשחק הקרוב בטווח הנסיעה שלך מ${base}: ${matchName(near)} ב${cityOf(near)}, ${fmtDate(near.day)}.` : ""),
      fixes: [near && datesFix(near.day, q, today)].filter(Boolean),
    };
  }
  const sel = all.filter(f => q.comps.includes(f.comp));
  if (!sel.length) {
    const byComp = {};
    all.forEach(f => { byComp[f.comp] = (byComp[f.comp] || 0) + 1; });
    const list = Object.entries(byComp).sort((a, b) => b[1] - a[1]).map(([c, n]) => `${COMPETITIONS[c].name} (${n})`).join(", ");
    return {
      code: "wrong_comps", title: "יש משחקים, אבל לא במפעלים שבחרת",
      text: `בתאריכים שלך יש ${all.length} משחקים, אבל אף אחד מהם לא במפעלים שסימנת בשלב 2. יש משחקים ב: ${list}.`,
      fixes: [{ label: "➕ להוסיף את כל המפעלים", act: { t: "allcomps" } }],
    };
  }
  if (!cands.length) {
    const near = sel.map(f => ({ f, r: reachOf(f, q) })).filter(x => x.r).sort((a, b) => a.r.hours - b.r.hours)[0];
    return {
      code: "too_far", title: "יש משחקים, אבל רחוק מדי מ" + base,
      text: `בתאריכים שלך יש ${sel.length} משחקים במפעלים שבחרת, אבל אף אחד מהם לא נמצא עד ${fmtHours(reachLimit(q))} נסיעה מ${base}.`
        + (near ? ` הקרוב ביותר: ${matchName(near.f)} ב${cityOf(near.f)}, ${fmtDate(near.f.day)} – ${fmtHours(near.r.hours)}${near.r.flight ? " בטיסה" : ""}.` : ""),
      fixes: [near && reachFix(near.r)].filter(Boolean),
    };
  }
  const why = whyNot(cands[0], [], q);
  return {
    code: "timing", title: "יש משחקים בטווח, אבל הם לא מסתדרים עם השעות",
    text: `יש ${cands.length} משחקים בטווח הנסיעה, אבל אף אחד מהם לא מסתדר עם שעת ההגעה והיציאה שלך.${why ? ` למשל ${matchName(cands[0])}: ${why}.` : ""}`,
    fixes: [{ label: "🕑 לשנות תאריכים ושעות", act: { t: "step1" } }],
  };
}
