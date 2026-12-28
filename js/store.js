// Back end: Supabase Auth (email + password) and the tables profiles / searches / trips / itinerary_blocks.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

let client = null;
export const hasSupabase = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export async function sb() {
  if (!hasSupabase()) return null;
  if (!client) {
    const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return client;
}

// ---------- Auth ----------
const HE_ERR = [
  [/already registered|already exists/i, "כבר קיים חשבון עם המייל הזה – אפשר להתחבר."],
  [/Invalid login credentials/i, "המייל או הסיסמה שגויים."],
  [/Email not confirmed/i, "צריך קודם לאשר את המייל – בדוק את תיבת הדואר (וגם את הספאם)."],
  [/Password should be|weak/i, "הסיסמה חלשה מדי – לפחות 8 תווים, מומלץ לשלב אותיות ומספרים."],
  [/rate limit|too many/i, "יותר מדי ניסיונות. נסה שוב בעוד כמה דקות."],
  [/invalid.*email|Unable to validate email/i, "כתובת המייל לא תקינה."],
  [/Failed to fetch|NetworkError/i, "אין חיבור לשרת. בדוק את החיבור לאינטרנט."],
  [/not authorized|sending confirmation|Error sending/i, "לא הצלחנו לשלוח מייל אישור כרגע. נסה שוב מאוחר יותר."],
];
export const heError = (e) => (HE_ERR.find(([re]) => re.test(e?.message || "")) || [null, e?.message || "שגיאה לא צפויה"])[1];

export async function currentUser() {
  const c = await sb(); if (!c) return null;
  const { data } = await c.auth.getSession();
  return data.session?.user ?? null;
}
export async function onAuth(cb) {
  const c = await sb(); if (!c) return;
  c.auth.onAuthStateChange((_ev, session) => cb(session?.user ?? null));
}
export async function signUp({ email, password, fullName, favoriteTeam, consent }) {
  const c = await sb();
  const { data, error } = await c.auth.signUp({
    email, password,
    options: { data: { full_name: fullName, favorite_team: favoriteTeam || null, marketing_consent: !!consent }, emailRedirectTo: location.origin + location.pathname },
  });
  if (error) throw error;
  // Supabase returns a user with no identities when the email is already registered (anti-enumeration).
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) throw new Error("already registered");
  return { user: data.user, needsConfirm: !data.session };
}
export async function signIn({ email, password }) {
  const c = await sb();
  const { data, error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}
export async function signOut() { const c = await sb(); if (c) await c.auth.signOut(); }
export async function resetPassword(email) {
  const c = await sb();
  const { error } = await c.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  if (error) throw error;
}
export async function getProfile() {
  const c = await sb(); const u = await currentUser(); if (!c || !u) return null;
  const { data } = await c.from("profiles").select("full_name, favorite_team, email").eq("id", u.id).maybeSingle();
  return data;
}

// ---------- Data ----------
const paramsOf = (q) => ({
  destCountry: q.destCountry, dest: q.dest, arrIso: q.arrIso, arrTime: q.arrTime, depIso: q.depIso, depTime: q.depTime,
  comps: q.comps, favorites: q.favorites, onlyFavorites: q.onlyFavorites, teamCountry: q.teamCountry, mode: q.mode,
  maxHours: q.maxHours, allowDouble: q.allowDouble, allowTransfers: q.allowTransfers, transferHours: q.transferHours, allowFlights: q.allowFlights,
});

// Every route request is logged (the product's usage data). Fire-and-forget.
// The id of the latest logged search (a promise, so events logged right after the search wait for it).
let lastSearchId = Promise.resolve(null);
export function logSearch(q, plans, candidatesCount) {
  lastSearchId = (async () => {
    try {
      const c = await sb(); if (!c || !(await currentUser())) return null;
      const best = plans[0];
      const { data, error } = await c.from("searches").insert({
        destination: q.dest, dest_country: q.destCountry, start_date: q.arrIso, end_date: q.depIso, transport_mode: q.mode,
        competitions: q.comps, favorite_teams: q.favorites, max_travel_hours: q.maxHours, allow_transfers: q.allowTransfers,
        candidates_count: candidatesCount, best_plan_matches: best?.path.length ?? 0, best_plan_budget_eur: best?.budget.total ?? null, params: paramsOf(q),
      }).select("id").single();
      if (error) throw error;
      return data.id;
    } catch (e) { console.warn("search log failed", e); return null; }
  })();
  return lastSearchId;
}

// Fire-and-forget event logging for the stats tables (signed-in users only).
async function logEvent(table, row) {
  try {
    const c = await sb(); if (!c || !(await currentUser())) return;
    const { error } = await c.from(table).insert({ ...row, search_id: await lastSearchId });
    if (error) throw error;
  } catch (e) { console.warn(`${table} log failed`, e); }
}
// kind: flights | flight_leg | maps_intercity | maps_stadium | partner | expansion (coming-soon leagues)
export const logClick = (kind, destination, target, tripDay) =>
  logEvent("link_clicks", { kind, destination, target: target || null, trip_day: tripDay || null });
// event: shown | fix_clicked; reason: see the search_outcomes check constraint.
export const logOutcome = (event, reason, { teamId = null, fixType = null, resultMatches = null } = {}) =>
  logEvent("search_outcomes", { event, reason, team_id: teamId, fix_type: fixType, result_matches: resultMatches });

export async function saveTrip(q, plan, title) {
  const c = await sb();
  if (!c || !(await currentUser())) throw new Error("צריך להתחבר כדי לשמור טיול");
  const trip = {
    title, destination: q.dest, start_date: q.arrIso, end_date: q.depIso, transport_mode: q.mode,
    favorite_teams: q.favorites, competitions: q.comps, max_travel_hours: q.maxHours,
    plan_profile: plan.profile.key, est_budget_eur: plan.budget.total, matches_count: plan.path.length,
    params: { ...paramsOf(q), forced: plan.path.map(f => f.id) },
  };
  const blocks = plan.timeline.map((b, i) => ({
    seq: i, day: new Date(b.day * 86400000).toISOString().slice(0, 10), block_type: b.kind,
    title: b.kind === "match" ? `${b.f.home} vs ${b.f.away}` : b.kind === "leg" ? `${b.from} → ${b.to}` : b.label || b.city || "",
    fixture_ref: b.f?.id ?? null, kickoff_local: b.f?.time ?? null,
    date_status: b.f?.status.state ?? null,
    travel_mode: b.kind === "leg" ? b.mode : null, travel_hours: b.hours ?? null, cost_eur: b.cost ?? b.price ?? null,
    details: b.kind === "match" ? { comp: b.f.comp, home: b.f.home, away: b.f.away, schedule: b.schedule, status_note: b.f.status.note } : b.kind === "leg" ? { frequency: b.freq, label: b.label } : null,
  }));
  const { data, error } = await c.from("trips").insert(trip).select("id").single();
  if (error) throw error;
  const { error: e2 } = await c.from("itinerary_blocks").insert(blocks.map(b => ({ ...b, trip_id: data.id })));
  if (e2) throw e2;
  return data.id;
}

export async function listTrips() {
  const c = await sb(); if (!c) return [];
  const { data, error } = await c.from("trips").select("id, title, destination, start_date, end_date, transport_mode, matches_count, est_budget_eur, params, created_at, itinerary_blocks(block_type, details, seq)").order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}
export async function deleteTrip(id) {
  const c = await sb();
  const { error } = await c.from("trips").delete().eq("id", id);
  if (error) throw error;
}
