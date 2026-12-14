// Curated intercity rail corridors: [cityA, cityB, hours (centre to centre), frequency (Hebrew), operator].
// Times and frequencies are typical weekday values, rounded – shown to users as approximate.
export const CORRIDORS = [
  // England
  ["London", "Manchester", 2.1, "3 בשעה", "Avanti West Coast"],
  ["London", "Liverpool", 2.2, "1–2 בשעה", "Avanti West Coast"],
  ["London", "Birmingham", 1.4, "4+ בשעה", "Avanti / West Midlands"],
  ["London", "Wolverhampton", 1.75, "2 בשעה", "Avanti West Coast"],
  ["London", "Newcastle", 2.9, "2 בשעה", "LNER"],
  ["London", "Sunderland", 3.5, "~6 ביום (ישיר)", "Grand Central"],
  ["London", "Leeds", 2.2, "2 בשעה", "LNER"],
  ["London", "Brighton", 1.0, "4–6 בשעה", "Thameslink / Southern"],
  ["London", "Nottingham", 1.7, "2 בשעה", "East Midlands Railway"],
  ["London", "Bournemouth", 2.0, "2 בשעה", "South Western Railway"],
  ["Manchester", "Liverpool", 0.8, "4+ בשעה", "Northern / TPE"],
  ["Manchester", "Leeds", 0.9, "4+ בשעה", "TransPennine Express"],
  ["Manchester", "Burnley", 0.9, "כל שעה", "Northern"],
  ["Manchester", "Birmingham", 1.5, "2–3 בשעה", "CrossCountry / Avanti"],
  ["Manchester", "Newcastle", 2.4, "2 בשעה", "TransPennine Express"],
  ["Manchester", "Nottingham", 1.9, "כל שעה", "East Midlands Railway"],
  ["Leeds", "Newcastle", 1.5, "3 בשעה", "LNER / TPE"],
  ["Newcastle", "Sunderland", 0.5, "כל 12 דק'", "Tyne and Wear Metro"],
  ["Birmingham", "Wolverhampton", 0.3, "6+ בשעה", "West Midlands Railway"],
  ["Birmingham", "Nottingham", 1.2, "2 בשעה", "CrossCountry"],
  ["Liverpool", "Leeds", 1.6, "2 בשעה", "TransPennine Express"],
  // Channel & cross-border
  ["London", "Paris", 2.3, "~15 ביום", "Eurostar"],
  ["London", "Lille", 1.4, "~8 ביום", "Eurostar"],
  ["Paris", "Cologne", 3.3, "~6 ביום", "Eurostar (דרך בריסל)"],
  ["Paris", "Dortmund", 4.6, "~4 ביום", "Eurostar + ICE"],
  ["Paris", "Frankfurt", 3.9, "~5 ביום", "ICE / TGV"],
  ["Paris", "Stuttgart", 3.2, "~5 ביום", "TGV / ICE"],
  ["Paris", "Munich", 5.8, "~2 ביום (ישיר)", "TGV"],
  ["Paris", "Barcelona", 6.6, "~2 ביום", "TGV / AVE"],
  ["Paris", "Milan", 7.2, "~3 ביום", "TGV / Frecciarossa"],
  ["Paris", "Turin", 5.8, "~3 ביום", "TGV / Frecciarossa"],
  ["Strasbourg", "Freiburg", 1.3, "כל שעה (החלפה באופנבורג)", "TER / DB"],
  ["Strasbourg", "Stuttgart", 1.5, "~6 ביום", "TGV"],
  ["Nice", "Genoa", 3.2, "כל 1–2 שעות (החלפה בוונטימיליה)", "TER / Trenitalia"],
  ["Marseille", "Barcelona", 4.4, "~2 ביום", "AVE / TGV"],
  ["Lyon", "Turin", 4.0, "~3 ביום", "TGV / Frecciarossa"],
  ["Lyon", "Milan", 5.0, "~3 ביום", "TGV / Frecciarossa"],
  // France
  ["Paris", "Lille", 1.05, "1–2 בשעה", "TGV"],
  ["Paris", "Lens", 1.2, "~10 ביום", "TGV"],
  ["Lille", "Lens", 0.6, "1–2 בשעה", "TER"],
  ["Paris", "Lyon", 2.0, "2 בשעה", "TGV / Ouigo"],
  ["Paris", "Marseille", 3.2, "כל שעה", "TGV"],
  ["Paris", "Strasbourg", 1.85, "כל שעה", "TGV"],
  ["Paris", "Rennes", 1.5, "כל שעה", "TGV"],
  ["Paris", "Nantes", 2.1, "כל שעה", "TGV"],
  ["Paris", "Angers", 1.6, "כל שעה", "TGV"],
  ["Paris", "Metz", 1.4, "~10 ביום", "TGV"],
  ["Paris", "Le Havre", 2.1, "כל 1–2 שעות", "Nomad / Intercités"],
  ["Paris", "Auxerre", 1.8, "~8 ביום", "TER"],
  ["Paris", "Lorient", 3.3, "~6 ביום", "TGV"],
  ["Paris", "Toulouse", 4.3, "~8 ביום", "TGV / Ouigo"],
  ["Paris", "Nice", 5.8, "~5 ביום", "TGV"],
  ["Lyon", "Marseille", 1.7, "כל שעה", "TGV"],
  ["Marseille", "Nice", 2.6, "כל שעה", "TER / TGV"],
  ["Nice", "Monaco", 0.4, "2–4 בשעה", "TER"],
  ["Marseille", "Monaco", 3.0, "כל שעה", "TER / TGV"],
  ["Rennes", "Nantes", 1.3, "כל 1–2 שעות", "TER"],
  ["Nantes", "Angers", 0.6, "2 בשעה", "TER / TGV"],
  ["Rennes", "Lorient", 1.3, "כל שעה", "TGV / TER"],
  ["Strasbourg", "Metz", 1.4, "כל שעה", "TER"],
  ["Marseille", "Toulouse", 3.8, "~8 ביום", "Intercités / TGV"],
  // Spain
  ["Madrid", "Barcelona", 2.6, "2–3 בשעה", "AVE / Ouigo / Iryo"],
  ["Madrid", "Seville", 2.6, "2 בשעה", "AVE / Ouigo / Iryo"],
  ["Madrid", "Valencia", 1.8, "1–2 בשעה", "AVE / Ouigo / Iryo"],
  ["Madrid", "Bilbao", 4.8, "~4 ביום", "Alvia"],
  ["Madrid", "Pamplona", 3.2, "~5 ביום", "Alvia"],
  ["Madrid", "Vitoria-Gasteiz", 3.8, "~4 ביום", "Alvia"],
  ["Madrid", "Oviedo", 3.4, "~6 ביום", "Alvia / Avlo"],
  ["Madrid", "Vigo", 4.3, "~4 ביום", "Alvia / Avant"],
  ["Madrid", "Elche", 2.4, "~8 ביום", "AVE"],
  ["Barcelona", "Girona", 0.6, "2 בשעה", "AVE / Rodalies"],
  ["Barcelona", "Valencia", 3.0, "כל 1–2 שעות", "Euromed"],
  ["Valencia", "Villarreal", 0.8, "2 בשעה", "Rodalia"],
  ["Valencia", "Elche", 1.6, "כל 1–2 שעות", "Intercity / רכבת אזורית"],
  ["Bilbao", "San Sebastián", 1.3, "כל 30 דק' (אוטובוס)", "Pesa / Lurraldebus"],
  ["Bilbao", "Vitoria-Gasteiz", 1.0, "כל 30 דק' (אוטובוס)", "Bizkaibus / La Unión"],
  ["Pamplona", "San Sebastián", 1.2, "כל שעה (אוטובוס)", "Alsa"],
  ["Seville", "Valencia", 3.9, "~3 ביום", "AVE"],
  // Germany
  ["Dortmund", "Cologne", 1.2, "3+ בשעה", "ICE / RE"],
  ["Cologne", "Leverkusen", 0.25, "S-Bahn כל 10–20 דק'", "S-Bahn"],
  ["Dortmund", "Leverkusen", 1.0, "2 בשעה", "RE"],
  ["Cologne", "Mönchengladbach", 0.75, "2 בשעה", "RE"],
  ["Dortmund", "Mönchengladbach", 1.4, "כל שעה", "RE"],
  ["Cologne", "Frankfurt", 1.1, "2 בשעה", "ICE"],
  ["Dortmund", "Frankfurt", 2.3, "כל שעה", "ICE"],
  ["Frankfurt", "Mainz", 0.5, "S-Bahn 4 בשעה", "S-Bahn"],
  ["Frankfurt", "Stuttgart", 1.3, "כל שעה", "ICE"],
  ["Frankfurt", "Freiburg", 2.0, "כל שעה", "ICE"],
  ["Frankfurt", "Munich", 3.2, "כל שעה", "ICE"],
  ["Stuttgart", "Munich", 2.2, "1–2 בשעה", "ICE"],
  ["Munich", "Augsburg", 0.6, "4+ בשעה", "ICE / RE"],
  ["Stuttgart", "Augsburg", 1.6, "1–2 בשעה", "ICE"],
  ["Hamburg", "Bremen", 1.0, "2+ בשעה", "ICE / RE"],
  ["Hamburg", "Berlin", 1.8, "כל שעה+", "ICE"],
  ["Berlin", "Leipzig", 1.2, "כל שעה+", "ICE"],
  ["Berlin", "Wolfsburg", 1.0, "כל שעה", "ICE"],
  ["Munich", "Berlin", 4.0, "כל שעה", "ICE Sprinter"],
  ["Munich", "Leipzig", 3.2, "כל שעה", "ICE"],
  ["Cologne", "Hamburg", 4.0, "כל שעה", "ICE / IC"],
  ["Dortmund", "Bremen", 2.3, "כל שעה", "IC"],
  ["Frankfurt", "Leipzig", 3.1, "כל שעה", "ICE"],
  ["Cologne", "Mainz", 1.4, "כל שעה", "ICE / IC"],
  // Italy
  ["Milan", "Turin", 1.0, "1–2 בשעה", "Frecciarossa / Italo"],
  ["Milan", "Bergamo", 0.8, "2 בשעה", "Trenord"],
  ["Milan", "Como", 0.65, "2 בשעה", "Trenord"],
  ["Milan", "Bologna", 1.1, "3+ בשעה", "Frecciarossa / Italo"],
  ["Milan", "Florence", 1.9, "2–3 בשעה", "Frecciarossa / Italo"],
  ["Milan", "Rome", 3.2, "2–3 בשעה", "Frecciarossa / Italo"],
  ["Milan", "Genoa", 1.7, "כל שעה", "Intercity / Frecciabianca"],
  ["Milan", "Verona", 1.2, "2 בשעה", "Frecciarossa / Italo"],
  ["Milan", "Cremona", 1.1, "כל שעה", "Trenord"],
  ["Milan", "Parma", 1.2, "1–2 בשעה", "Frecciabianca / Regionale"],
  ["Milan", "Reggio Emilia", 0.9, "כל שעה", "Frecciarossa (Mediopadana)"],
  ["Bologna", "Florence", 0.65, "4 בשעה", "Frecciarossa / Italo"],
  ["Bologna", "Parma", 0.9, "2 בשעה", "Regionale Veloce"],
  ["Bologna", "Reggio Emilia", 0.6, "2 בשעה", "Regionale Veloce"],
  ["Bologna", "Verona", 0.9, "כל שעה", "Frecciarossa / Regionale"],
  ["Bologna", "Rome", 2.2, "3 בשעה", "Frecciarossa / Italo"],
  ["Rome", "Naples", 1.2, "3 בשעה", "Frecciarossa / Italo"],
  ["Rome", "Florence", 1.5, "3 בשעה", "Frecciarossa / Italo"],
  ["Florence", "Pisa", 1.0, "2–3 בשעה", "Regionale"],
  ["Turin", "Genoa", 1.8, "כל שעה", "Intercity / Regionale"],
  ["Verona", "Udine", 2.6, "כל שעה (החלפה)", "Frecciarossa / Regionale"],
  ["Milan", "Udine", 3.4, "כל 1–2 שעות", "Frecciarossa / Regionale"],
  ["Rome", "Lecce", 5.5, "~4 ביום", "Frecciarossa"],
  ["Naples", "Lecce", 4.5, "~3 ביום (אוטובוס/רכבת)", "Frecciarossa / FlixBus"],
  // 2026/27 newcomers
  ["London", "Coventry", 1.1, "3 בשעה", "Avanti West Coast"],
  ["Birmingham", "Coventry", 0.35, "4+ בשעה", "West Midlands / Avanti"],
  ["London", "Ipswich", 1.15, "3 בשעה", "Greater Anglia"],
  ["London", "Hull", 2.75, "~14 ביום (ישיר) / כל שעה עם החלפה", "Hull Trains / LNER"],
  ["Leeds", "Hull", 1.0, "2 בשעה", "Northern / TPE"],
  ["Manchester", "Hull", 1.9, "כל שעה", "TransPennine Express"],
  ["Madrid", "Málaga", 2.7, "1–2 בשעה", "AVE / Avlo / Iryo"],
  ["Seville", "Málaga", 1.95, "~8 ביום", "Avant / Media Distancia"],
  ["Madrid", "A Coruña", 3.4, "~5 ביום", "AVE / Alvia"],
  ["Vigo", "A Coruña", 1.3, "כל שעה", "Renfe Avant / MD"],
  ["Madrid", "Santander", 4.4, "~4 ביום", "Alvia"],
  ["Bilbao", "Santander", 1.5, "אוטובוס ALSA כל שעה (מהיר מהרכבת)", "ALSA (אוטובוס)"],
  ["Mannheim", "Sinsheim", 0.6, "2 בשעה", "S-Bahn RheinNeckar"],
  ["Frankfurt", "Sinsheim", 1.3, "כל שעה (החלפה במנהיים/היידלברג)", "ICE + S-Bahn"],
  ["Stuttgart", "Sinsheim", 1.3, "כל שעה", "RE / S-Bahn"],
  ["Dortmund", "Gelsenkirchen", 0.4, "4+ בשעה", "RE / S-Bahn"],
  ["Cologne", "Gelsenkirchen", 0.9, "2–3 בשעה", "RE / ICE"],
  ["Dortmund", "Paderborn", 1.1, "כל שעה", "RE / IC"],
  ["Cologne", "Paderborn", 2.1, "כל שעה", "IC / RE"],
  ["Frankfurt", "Spiesen-Elversberg", 2.3, "כל שעה (החלפה בזארבריקן)", "ICE + RB"],
  ["Strasbourg", "Spiesen-Elversberg", 1.6, "כל 1–2 שעות (החלפה בזארבריקן)", "TER + RB"],
  ["Milan", "Monza", 0.25, "כל 10–15 דק'", "Trenord S-Bahn"],
  ["Rome", "Frosinone", 1.0, "2 בשעה", "Trenitalia Regionale"],
  ["Naples", "Frosinone", 1.4, "כל שעה", "Trenitalia Regionale"],
  ["Milan", "Venice", 2.4, "2 בשעה", "Frecciarossa / Italo"],
  ["Bologna", "Venice", 1.5, "2 בשעה", "Frecciarossa / Italo"],
  ["Verona", "Venice", 1.2, "2 בשעה", "Frecciarossa / Regionale"],
  ["Paris", "Troyes", 1.5, "כל שעה", "TER Grand Est"],
  ["Paris", "Le Mans", 0.95, "כל שעה", "TGV"],
  ["Rennes", "Le Mans", 0.9, "כל שעה", "TGV / TER"],
  ["Paris", "Brest", 3.6, "~8 ביום", "TGV INOUI / Ouigo"],
  ["Rennes", "Brest", 1.4, "כל שעה", "TGV / TER"],
];

const IDX = new Map();
for (const [a, b, hours, freq, op] of CORRIDORS) {
  IDX.set(`${a}|${b}`, { hours, freq, op });
  IDX.set(`${b}|${a}`, { hours, freq, op });
}
export const corridor = (a, b) => IDX.get(`${a}|${b}`);

// Cities reachable only by air/sea for this product's purposes.
export const ISLANDS = new Set(["Palma", "Cagliari"]);

// Neighbours per city, for one-change connections (A → hub → B).
const ADJ = new Map();
for (const [a, b] of CORRIDORS) {
  if (!ADJ.has(a)) ADJ.set(a, new Set()); if (!ADJ.has(b)) ADJ.set(b, new Set());
  ADJ.get(a).add(b); ADJ.get(b).add(a);
}
export function viaHub(a, b) {
  let best = null;
  for (const hub of ADJ.get(a) || []) {
    const c2 = IDX.get(`${hub}|${b}`);
    if (!c2 || hub === b) continue;
    const c1 = IDX.get(`${a}|${hub}`);
    const hours = c1.hours + c2.hours + 0.5; // change time
    if (!best || hours < best.hours) best = { hub, hours, c1, c2 };
  }
  return best;
}
