// 2026/27 fixtures.
// • Leagues (PL, LaLiga, Bundesliga, Serie A, Ligue 1) and the UEFA league phases (UCL/UEL/UECL) are REAL:
//   loaded from data/feeds/*.json (fixturedownload.com – official fixture lists incl. TV-moved dates & times,
//   refreshed by tools/update-fixtures.ps1, and in production by the Supabase sync).
// • Domestic cups: ties that are already drawn (Wikipedia, via tools/cups.ps1 -> data/feeds/CUPS.json).
// • Rounds that are scheduled but not drawn yet are NOT invented: they are returned as "stage windows"
//   (stagesInWindow) so the site can say "this stage happens during your trip".
import { TEAMS, TEAM, COMPETITIONS, COUNTRIES, NAME_TO_ID, norm, guestTeam, STAGES } from "./data.js";

export const dayNum = (iso) => Math.round(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000);
export const isoOf = (n) => new Date(n * 86400000).toISOString().slice(0, 10);
export const dow = (n) => new Date(n * 86400000).getUTCDay(); // 0 = Sunday

// Central-European / UK offset from UTC incl. daylight-saving (last Sunday of March → last Sunday of October).
const lastSunday = (y, m) => { const d = new Date(Date.UTC(y, m + 1, 0)); return Math.round(d.getTime() / 86400000) - d.getUTCDay(); };
export function tzOffset(country, day) {
  const y = +isoOf(day).slice(0, 4);
  const dst = day >= lastSunday(y, 2) && day < lastSunday(y, 9);
  return (COUNTRIES[country]?.tz ?? 1) + (dst ? 1 : 0);
}

// Weekends with no top-flight football at all (computed from the real fixtures) = international breaks.
export let INTL_BREAKS = [];
export let FIXTURE_META = { updated: null, source: null, real: 0, knownTies: 0 };


let idc = 0;
const mk = (comp, home, away, day, time, extra = {}) => ({ id: `f${++idc}`, comp, home, away, day, date: isoOf(day), time, type: COMPETITIONS[comp].type, ...extra });
const pad = (n) => String(n).padStart(2, "0");

// Saturday a league match "belongs" to (Fri → next day, Sun/Mon → previous Saturday).
function anchorOf(day) {
  const off = { 5: 1, 6: 0, 0: -1, 1: -2 }[dow(day)];
  return off === undefined ? day : day + off;
}

function fromFeed(comp, rows, warn) {
  const out = [];
  for (const r of rows) {
    const home = NAME_TO_ID[norm(r.HomeTeam)];
    if (!home) { if (COMPETITIONS[comp].type === "league") warn.add(`${comp}: ${r.HomeTeam}`); continue; } // foreign host
    const away = NAME_TO_ID[norm(r.AwayTeam)] || guestTeam(r.AwayTeam);
    const utc = Date.parse(r.DateUtc.replace(" ", "T"));
    const utcDay = Math.floor(utc / 86400000);
    const country = TEAM[home].country;
    let localMin = Math.round(utc / 60000) + tzOffset(country, utcDay) * 60;
    const day = Math.floor(localMin / 1440), m = localMin - day * 1440;
    const isLeague = COMPETITIONS[comp].type === "league";
    const played = r.HomeTeamScore !== null && r.HomeTeamScore !== undefined;
    out.push(mk(comp, home, away, day, `${pad(Math.floor(m / 60))}:${pad(m % 60)}`, {
      real: true, utcMin: Math.round(utc / 60000), round: r.RoundNumber,
      roundAnchor: isLeague ? anchorOf(day) : day, midweek: isLeague && anchorOf(day) === day && dow(day) !== 6,
      stage: isLeague ? null : `League phase MD${r.RoundNumber}`,
      score: played ? [r.HomeTeamScore, r.AwayTeamScore] : null,
      venue: r.Location || null,
    }));
  }
  return out;
}

// ---- Domestic cups: drawn ties (Wikipedia). Ties hosted by clubs outside the top flight are kept as "known ties". ----
const CUP_TIME = { FAC: "15:00", CDR: "21:00", DFB: "20:45", CI: "21:00", CDF: "21:00" };
export let KNOWN_TIES = [];
const idOf = (name, link) => NAME_TO_ID[norm(name || "")] || NAME_TO_ID[norm(link || "")] || null;
function fromCups(rows) {
  const out = [];
  KNOWN_TIES = [];
  const sorted = [...rows].sort((x, y) => x.from.localeCompare(y.from));
  const pendingBefore = new Map(); // `${comp}|${team}` -> earliest pending tie day
  for (const r of sorted) {
    const h = idOf(r.team1, r.link1), a = idOf(r.team2, r.link2);
    const from = dayNum(r.from), to = dayNum(r.to);
    const cond = [r.team1, r.team2].some(t => pendingBefore.has(`${r.comp}|${t}`) && pendingBefore.get(`${r.comp}|${t}`) < from);
    for (const t of [r.team1, r.team2]) if (!pendingBefore.has(`${r.comp}|${t}`)) pendingBefore.set(`${r.comp}|${t}`, from);
    if (!h && !a) continue;
    if (h) {
      out.push(mk(r.comp, h, a || guestTeam(r.team2), from, r.time || CUP_TIME[r.comp], {
        real: true, stage: r.round, roundAnchor: from, dateRange: to > from ? [from, to] : null, timeTBC: !r.time, qualificationDependent: cond,
      }));
    } else {
      KNOWN_TIES.push({ comp: r.comp, round: r.round, day: from, to, time: r.time, home: r.team1, away: a, stadium: r.stadium, location: r.location, cond });
    }
  }
  return out;
}
const FEEDS = ["PL", "LL", "BL", "SA", "L1", "UCL", "UEL", "UECL"];

export async function loadFixtures(base = "data/feeds") {
  idc = 0;
  const [meta, ...feeds] = await Promise.all([
    fetch(`${base}/meta.json`).then(r => r.json()).catch(() => ({})),
    ...FEEDS.map(c => fetch(`${base}/${c}.json`).then(r => r.ok ? r.json() : []).catch(() => [])),
  ]);
  const cupRows = await fetch(`${base}/CUPS.json`).then(r => r.ok ? r.json() : []).catch(() => []);
  const warn = new Set();
  const out = [];
  FEEDS.forEach((c, i) => out.push(...fromFeed(c, feeds[i], warn)));
  if (warn.size) console.warn("Unmatched clubs in feed:", [...warn]);

  // Which of our clubs play in which UEFA competition this season (from the real league-phase fixtures).
  for (const t of TEAMS) t.europe = null;
  for (const f of out) if (f.type === "europe") for (const id of [f.home, f.away]) if (TEAM[id] && !TEAM[id].guest) TEAM[id].europe = f.comp;

  // International breaks = Saturdays in the season with no league match anywhere in the weekend.
  const leagueAnchors = new Set(out.filter(f => f.type === "league").map(f => f.roundAnchor));
  INTL_BREAKS = [];
  for (let sat = dayNum("2026-08-22"); sat <= dayNum("2027-05-22"); sat += 7) if (!leagueAnchors.has(sat)) INTL_BREAKS.push(isoOf(sat));

  out.push(...fromCups(cupRows));
  FIXTURE_META = { updated: meta.updated || null, source: meta.source || "fixturedownload.com", real: out.length, knownTies: KNOWN_TIES.length };
  FIXTURES_REF.list = out.sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
  return FIXTURES_REF.list;
}

// Rounds with fixed dates but unknown ties that overlap the trip window.
export function stagesInWindow(from, to, comps) {
  const res = [];
  for (const st of STAGES) {
    if (!comps.includes(st.comp)) continue;
    const legs = st.legs.map(([a, b]) => [dayNum(a), dayNum(b)]).filter(([a, b]) => b >= from && a <= to);
    if (!legs.length) continue;
    const known = KNOWN_TIES.filter(k => k.comp === st.comp && k.round === st.round && k.day >= from - 1 && k.day <= to + 1);
    const drawnHere = known.length > 0 || FIXTURES_REF.list.some(f => f.comp === st.comp && f.stage === st.round);
    // Clubs of ours still involved: UEFA = league-phase participants; cups = clubs seen in the latest known ties.
    const clubs = COMPETITIONS[st.comp].type === "europe"
      ? TEAMS.filter(t => t.europe === st.comp).map(t => t.id)
      : [...new Set([...FIXTURES_REF.list.filter(f => f.comp === st.comp).flatMap(f => [f.home, f.away]), ...KNOWN_TIES.filter(k => k.comp === st.comp).map(k => k.away)])].filter(id => TEAM[id] && !TEAM[id].guest);
    res.push({ ...st, legDays: legs, known, drawn: drawnHere, clubs });
  }
  return res.sort((a, b) => a.legDays[0][0] - b.legDays[0][0]);
}
export const FIXTURES_REF = { list: [] };