// Static reference data: leagues, competitions, clubs (stadium coordinates), destinations.
// Club list = the real 2026/27 top-flight line-ups. In production it is mirrored in the Supabase `teams` table.

export const COUNTRIES = {
  ENG: { name: "אנגליה", flag: "🏴", tz: 0, rail: "National Rail", trainKmh: 105, trainEurPerKm: 0.22, zone: "בלונדון יש אגרת גודש ו-ULEZ – רכב במרכז העיר לא מומלץ." },
  ESP: { name: "ספרד", flag: "🇪🇸", tz: 1, rail: "Renfe AVE / Ouigo / Iryo", trainKmh: 165, trainEurPerKm: 0.11, zone: "במדריד וברצלונה יש אזורי פליטה נמוכה (ZBE) – בדוק תווית רכב השכרה." },
  GER: { name: "גרמניה", flag: "🇩🇪", tz: 1, rail: "DB ICE", trainKmh: 125, trainEurPerKm: 0.16, zone: "רוב הערים הגדולות הן Umweltzone – רכבי השכרה בדרך כלל מצוידים בתווית." },
  ITA: { name: "איטליה", flag: "🇮🇹", tz: 1, rail: "Trenitalia Frecciarossa / Italo", trainKmh: 150, trainEurPerKm: 0.12, zone: "זהירות מ-ZTL – אזורי תנועה מוגבלת במרכזי ערים, קנסות אוטומטיים במצלמות." },
  FRA: { name: "צרפת", flag: "🇫🇷", tz: 1, rail: "SNCF TGV / Ouigo", trainKmh: 170, trainEurPerKm: 0.12, zone: "בפריז, ליון ומרסיי נדרשת מדבקת Crit'Air לרכב." },
};

export const COMPETITIONS = {
  PL:  { name: "פרמייר ליג", short: "PL", country: "ENG", type: "league", color: "#7c3aed", lagDays: 42 },
  LL:  { name: "לה ליגה", short: "LaLiga", country: "ESP", type: "league", color: "#e11d48", lagDays: 21 },
  BL:  { name: "בונדסליגה", short: "BL", country: "GER", type: "league", color: "#dc2626", lagDays: 35 },
  SA:  { name: "סרייה A", short: "Serie A", country: "ITA", type: "league", color: "#2563eb", lagDays: 30 },
  L1:  { name: "ליג 1", short: "L1", country: "FRA", type: "league", color: "#0d9488", lagDays: 28 },
  FAC: { name: "גביע האנגלי", short: "FA Cup", country: "ENG", type: "cup", color: "#a855f7" },
  CDR: { name: "גביע המלך", short: "Copa", country: "ESP", type: "cup", color: "#f43f5e" },
  DFB: { name: "גביע גרמניה", short: "DFB", country: "GER", type: "cup", color: "#ef4444" },
  CI:  { name: "גביע איטליה", short: "Coppa", country: "ITA", type: "cup", color: "#3b82f6" },
  CDF: { name: "גביע צרפת", short: "CdF", country: "FRA", type: "cup", color: "#14b8a6" },
  UCL: { name: "ליגת האלופות", short: "UCL", country: null, type: "europe", color: "#1e3a8a" },
  UEL: { name: "הליגה האירופית", short: "UEL", country: null, type: "europe", color: "#ea580c" },
  UECL:{ name: "הקונפרנס ליג", short: "UECL", country: null, type: "europe", color: "#16a34a" },
};

export const COMP_GROUPS = [
  { label: "ליגות", ids: ["PL", "LL", "BL", "SA", "L1"] },
  { label: "גביעים מקומיים", ids: ["FAC", "CDR", "DFB", "CI", "CDF"] },
  { label: "מפעלים אירופיים", ids: ["UCL", "UEL", "UECL"] },
];

// 2026/27 top-flight line-ups (verified against the official fixture lists).
// tier: 1 = global giant, 2 = established, 3 = smaller club.
// europe: filled at load time from the real UEFA fixture feeds (see fixtures.js).
// [id, name (EN), name (HE), league, city, stadium, lat, lng, tier, capacity(k), europe]
const RAW = [
  // England
  ["ars","Arsenal","ארסנל","PL","London","Emirates Stadium",51.5549,-0.1084,1,60,null],
  ["che","Chelsea","צ'לסי","PL","London","Stamford Bridge",51.4817,-0.1910,1,40,null],
  ["tot","Tottenham","טוטנהאם","PL","London","Tottenham Hotspur Stadium",51.6043,-0.0664,1,62,null],

  ["cry","Crystal Palace","קריסטל פאלאס","PL","London","Selhurst Park",51.3983,-0.0855,2,25,null],
  ["ful","Fulham","פולהאם","PL","London","Craven Cottage",51.4749,-0.2217,3,29,null],
  ["bre","Brentford","ברנטפורד","PL","London","Gtech Community Stadium",51.4908,-0.2886,3,17,null],
  ["mci","Manchester City","מנצ'סטר סיטי","PL","Manchester","Etihad Stadium",53.4831,-2.2004,1,53,null],
  ["mun","Manchester United","מנצ'סטר יונייטד","PL","Manchester","Old Trafford",53.4631,-2.2913,1,74,null],
  ["liv","Liverpool","ליברפול","PL","Liverpool","Anfield",53.4308,-2.9608,1,61,null],
  ["eve","Everton","אברטון","PL","Liverpool","Hill Dickinson Stadium",53.4247,-3.0035,2,52,null],
  ["avl","Aston Villa","אסטון וילה","PL","Birmingham","Villa Park",52.5092,-1.8848,2,42,null],
  ["new","Newcastle","ניוקאסל","PL","Newcastle","St James' Park",54.9756,-1.6217,1,52,null],
  ["bha","Brighton","ברייטון","PL","Brighton","Amex Stadium",50.8616,-0.0837,2,31,null],
  ["nfo","Nottingham Forest","נוטינגהאם פורסט","PL","Nottingham","City Ground",52.9400,-1.1328,2,30,null],
  ["bou","Bournemouth","בורנמות'","PL","Bournemouth","Vitality Stadium",50.7352,-1.8383,3,11,null],
  ["lee","Leeds United","לידס","PL","Leeds","Elland Road",53.7778,-1.5722,2,37,null],
  ["sun","Sunderland","סנדרלנד","PL","Sunderland","Stadium of Light",54.9146,-1.3884,2,49,null],
  ["cov","Coventry City","קובנטרי","PL","Coventry","Coventry Building Society Arena",52.4481,-1.4956,3,32,null],
  ["ips","Ipswich Town","איפסוויץ'","PL","Ipswich","Portman Road",52.0545,1.1447,3,30,null],
  ["hul","Hull City","האל סיטי","PL","Hull","MKM Stadium",53.7462,-0.3678,3,25,null],
  // Spain
  ["rma","Real Madrid","ריאל מדריד","LL","Madrid","Santiago Bernabéu",40.4531,-3.6883,1,83,null],
  ["atm","Atlético Madrid","אתלטיקו מדריד","LL","Madrid","Riyadh Air Metropolitano",40.4362,-3.5995,1,70,null],
  ["ray","Rayo Vallecano","ראיו וייקאנו","LL","Madrid","Estadio de Vallecas",40.3919,-3.6588,3,14,null],
  ["get","Getafe","חטאפה","LL","Madrid","Coliseum",40.3257,-3.7148,3,16,null],
  ["bar","Barcelona","ברצלונה","LL","Barcelona","Spotify Camp Nou",41.3809,2.1228,1,99,null],
  ["esp","Espanyol","אספניול","LL","Barcelona","RCDE Stadium",41.3479,2.0755,3,40,null],
  ["sev","Sevilla","סביליה","LL","Seville","Ramón Sánchez-Pizjuán",37.3840,-5.9705,2,43,null],
  ["bet","Real Betis","בטיס","LL","Seville","Benito Villamarín",37.3565,-5.9817,2,60,null],
  ["val","Valencia","ולנסיה","LL","Valencia","Mestalla",39.4746,-0.3583,2,49,null],
  ["vil","Villarreal","ויאריאל","LL","Villarreal","Estadio de la Cerámica",39.9441,-0.1035,2,23,null],
  ["ath","Athletic Club","אתלטיק בילבאו","LL","Bilbao","San Mamés",43.2642,-2.9494,2,53,null],
  ["rso","Real Sociedad","ריאל סוסיאדד","LL","San Sebastián","Reale Arena",43.3014,-1.9736,2,40,null],
  ["cel","Celta Vigo","סלטה ויגו","LL","Vigo","Balaídos",42.2118,-8.7397,3,25,null],
  ["osa","Osasuna","אוסאסונה","LL","Pamplona","El Sadar",42.7966,-1.6370,3,23,null],
  ["ala","Alavés","אלאבס","LL","Vitoria-Gasteiz","Mendizorroza",42.8372,-2.6880,3,20,null],
  ["elc","Elche","אלצ'ה","LL","Elche","Martínez Valero",38.2670,-0.6631,3,31,null],
  ["lev","Levante","לבאנטה","LL","Valencia","Ciutat de València",39.4949,-0.3644,3,26,null],
  ["mal","Málaga","מלאגה","LL","Málaga","La Rosaleda",36.7340,-4.4266,3,30,null],
  ["dep","Deportivo La Coruña","דפורטיבו לה קורוניה","LL","A Coruña","Abanca-Riazor",43.3686,-8.4173,2,32,null],
  ["rac","Racing Santander","רסינג סנטנדר","LL","Santander","El Sardinero",43.4763,-3.7932,3,22,null],
  // Germany
  ["fcb","Bayern Munich","באיירן מינכן","BL","Munich","Allianz Arena",48.2188,11.6247,1,75,null],
  ["bvb","Borussia Dortmund","דורטמונד","BL","Dortmund","Signal Iduna Park",51.4926,7.4519,1,81,null],
  ["b04","Bayer Leverkusen","לברקוזן","BL","Leverkusen","BayArena",51.0383,7.0022,2,30,null],
  ["koe","1. FC Köln","קלן","BL","Cologne","RheinEnergieStadion",50.9335,6.8752,2,50,null],
  ["bmg","Borussia M'gladbach","גלדבאך","BL","Mönchengladbach","Borussia-Park",51.1746,6.3855,2,54,null],
  ["sge","Eintracht Frankfurt","פרנקפורט","BL","Frankfurt","Deutsche Bank Park",50.0686,8.6455,2,58,null],
  ["vfb","VfB Stuttgart","שטוטגרט","BL","Stuttgart","MHPArena",48.7922,9.2320,2,60,null],
  ["rbl","RB Leipzig","לייפציג","BL","Leipzig","Red Bull Arena",51.3458,12.3483,2,47,null],
  ["svw","Werder Bremen","ורדר ברמן","BL","Bremen","Weserstadion",53.0665,8.8376,2,42,null],
  ["hsv","Hamburger SV","המבורג","BL","Hamburg","Volksparkstadion",53.5872,9.8986,2,57,null],
  ["fcu","Union Berlin","אוניון ברלין","BL","Berlin","An der Alten Försterei",52.4573,13.5681,3,22,null],
  ["scf","SC Freiburg","פרייבורג","BL","Freiburg","Europa-Park Stadion",48.0216,7.8297,3,34,null],
  ["m05","Mainz 05","מיינץ","BL","Mainz","MEWA Arena",49.9839,8.2244,3,33,null],
  ["fca","FC Augsburg","אאוגסבורג","BL","Augsburg","WWK Arena",48.3232,10.8862,3,30,null],
  ["tsg","TSG Hoffenheim","הופנהיים","BL","Sinsheim","PreZero Arena",49.2381,8.8876,3,30,null],
  ["s04","Schalke 04","שאלקה","BL","Gelsenkirchen","Veltins-Arena",51.5546,7.0676,2,62,null],
  ["scp","SC Paderborn","פדרבורן","BL","Paderborn","Home Deluxe Arena",51.7310,8.7113,3,15,null],
  ["sve","SV Elversberg","אלברסברג","BL","Spiesen-Elversberg","Ursapharm-Arena",49.3186,7.1283,3,10,null],
  // Italy
  ["int","Inter","אינטר","SA","Milan","San Siro",45.4781,9.1240,1,75,null],
  ["mil","AC Milan","מילאן","SA","Milan","San Siro",45.4781,9.1240,1,75,null],
  ["juv","Juventus","יובנטוס","SA","Turin","Allianz Stadium",45.1096,7.6413,1,41,null],
  ["tor","Torino","טורינו","SA","Turin","Stadio Olimpico Grande Torino",45.0418,7.6500,3,28,null],
  ["rom","Roma","רומא","SA","Rome","Stadio Olimpico",41.9339,12.4547,1,70,null],
  ["laz","Lazio","לאציו","SA","Rome","Stadio Olimpico",41.9339,12.4547,2,70,null],
  ["nap","Napoli","נאפולי","SA","Naples","Stadio Diego Armando Maradona",40.8279,14.1931,1,54,null],
  ["ata","Atalanta","אטאלנטה","SA","Bergamo","Gewiss Stadium",45.7090,9.6808,2,25,null],
  ["fio","Fiorentina","פיורנטינה","SA","Florence","Stadio Artemio Franchi",43.7808,11.2823,2,43,null],
  ["bol","Bologna","בולוניה","SA","Bologna","Stadio Renato Dall'Ara",44.4925,11.3098,2,36,null],
  ["com","Como","קומו","SA","Como","Stadio Giuseppe Sinigaglia",45.8138,9.0722,3,13,null],
  ["gen","Genoa","ג'נואה","SA","Genoa","Stadio Luigi Ferraris",44.4165,8.9525,3,36,null],
  ["par","Parma","פארמה","SA","Parma","Stadio Ennio Tardini",44.7948,10.3385,3,22,null],
  ["udi","Udinese","אודינזה","SA","Udine","Bluenergy Stadium",46.0817,13.2000,3,25,null],
  ["cag","Cagliari","קליארי","SA","Cagliari","Unipol Domus",39.2001,9.1376,3,16,null],
  ["lec","Lecce","לצ'ה","SA","Lecce","Via del Mare",40.3653,18.2087,3,31,null],
  ["sas","Sassuolo","ססואולו","SA","Reggio Emilia","Mapei Stadium",44.7150,10.6494,3,21,null],
  ["mon","Monza","מונצה","SA","Monza","U-Power Stadium",45.5829,9.3083,3,17,null],
  ["fro","Frosinone","פרוזינונה","SA","Frosinone","Stadio Benito Stirpe",41.6340,13.3225,3,16,null],
  ["ven","Venezia","ונציה","SA","Venice","Stadio Pier Luigi Penzo",45.4277,12.3639,3,11,null],
  // France
  ["psg","Paris Saint-Germain","פריז סן ז'רמן","L1","Paris","Parc des Princes",48.8414,2.2530,1,48,null],
  ["pfc","Paris FC","פריז FC","L1","Paris","Stade Jean-Bouin",48.8433,2.2526,3,20,null],
  ["om","Marseille","מארסיי","L1","Marseille","Orange Vélodrome",43.2698,5.3959,1,67,null],
  ["ol","Lyon","ליון","L1","Lyon","Groupama Stadium",45.7653,4.9822,2,59,null],
  ["asm","Monaco","מונאקו","L1","Monaco","Stade Louis II",43.7276,7.4155,2,18,null],
  ["ogcn","Nice","ניס","L1","Nice","Allianz Riviera",43.7050,7.1926,2,36,null],
  ["losc","Lille","ליל","L1","Lille","Stade Pierre-Mauroy",50.6119,3.1305,2,50,null],
  ["rcl","Lens","לאנס","L1","Lens","Stade Bollaert-Delelis",50.4328,2.8150,2,38,null],
  ["srfc","Rennes","רן","L1","Rennes","Roazhon Park",48.1075,-1.7128,2,29,null],
  ["rcsa","Strasbourg","שטרסבורג","L1","Strasbourg","Stade de la Meinau",48.5602,7.7553,2,26,null],
  ["tfc","Toulouse","טולוז","L1","Toulouse","Stadium de Toulouse",43.5833,1.4342,3,33,null],
  ["aux","Auxerre","אוקזר","L1","Auxerre","Stade de l'Abbé-Deschamps",47.7867,3.5885,3,18,null],
  ["sco","Angers","אנז'ה","L1","Angers","Stade Raymond-Kopa",47.4605,-0.5310,3,18,null],
  ["hac","Le Havre","לה האבר","L1","Le Havre","Stade Océane",49.4988,0.1696,3,25,null],
  ["fcl","Lorient","לוריין","L1","Lorient","Stade du Moustoir",47.7489,-3.3692,3,18,null],
  ["sb29","Brest","ברסט","L1","Brest","Stade Francis-Le Blé",48.4029,-4.4617,3,15,null],
  ["estac","Troyes","טרואה","L1","Troyes","Stade de l'Aube",48.3077,4.0987,3,21,null],
  ["lmfc","Le Mans","לה מאן","L1","Le Mans","MMArena",47.9586,0.2241,3,25,null],
];

export const TEAMS = RAW.map(([id, en, he, league, city, stadium, lat, lng, tier, cap, europe]) => ({
  id, en, he, league, country: COMPETITIONS[league].country, city, stadium, lat, lng, tier, capacity: cap, europe,
}));
export const TEAM = Object.fromEntries(TEAMS.map(t => [t.id, t]));

// Derbies / marquee pairings get an attractiveness bonus.
export const DERBIES = [
  ["ars","tot"],["ars","che"],["che","tot"],["mci","mun"],["liv","eve"],["liv","mun"],["new","sun"],
  ["rma","atm"],["rma","bar"],["bar","esp"],["sev","bet"],["ath","rso"],
  ["fcb","bvb"],["koe","bmg"],["b04","koe"],["hsv","svw"],
  ["int","mil"],["juv","tor"],["rom","laz"],["juv","int"],["mil","juv"],
  ["psg","om"],["losc","rcl"],["om","ol"],["ogcn","asm"],
].map(p => p.sort().join("-"));

export const CITY_HE = {
  London: "לונדון", Manchester: "מנצ'סטר", Liverpool: "ליברפול", Birmingham: "ברמינגהאם", Newcastle: "ניוקאסל", Brighton: "ברייטון",
  Nottingham: "נוטינגהאם", Bournemouth: "בורנמות'", Leeds: "לידס", Sunderland: "סנדרלנד", Wolverhampton: "וולברהמפטון", Burnley: "ברנלי",
  "Vitoria-Gasteiz": "ויטוריה", Elche: "אלצ'ה", Augsburg: "אאוגסבורג",
  Coventry: "קובנטרי", Ipswich: "איפסוויץ'", Hull: "האל", "Málaga": "מלאגה", "A Coruña": "לה קורוניה", Santander: "סנטנדר",
  Sinsheim: "זינסהיים", Gelsenkirchen: "גלזנקירכן", Paderborn: "פדרבורן", "Spiesen-Elversberg": "אלברסברג (סארלנד)",
  Monza: "מונצה", Frosinone: "פרוזינונה", Venice: "ונציה", Brest: "ברסט", Troyes: "טרואה", "Le Mans": "לה מאן",
  Udine: "אודינה", Cagliari: "קליארי", Lecce: "לצ'ה", "Reggio Emilia": "רג'יו אמיליה", Cremona: "קרמונה", Verona: "ורונה", Pisa: "פיזה",
  Auxerre: "אוקזר", Angers: "אנז'ה", "Le Havre": "לה האבר", Lorient: "לוריין", Metz: "מץ",
  Madrid: "מדריד", Barcelona: "ברצלונה", Girona: "ג'ירונה", Seville: "סביליה", Valencia: "ולנסיה", Villarreal: "ויאריאל", Bilbao: "בילבאו",
  "San Sebastián": "סן סבסטיאן", Vigo: "ויגו", Pamplona: "פמפלונה",
  Munich: "מינכן", Dortmund: "דורטמונד", Leverkusen: "לברקוזן", Cologne: "קלן", "Mönchengladbach": "מנשנגלדבאך", Frankfurt: "פרנקפורט",
  Stuttgart: "שטוטגרט", Leipzig: "לייפציג", Bremen: "ברמן", Hamburg: "המבורג", Berlin: "ברלין", Freiburg: "פרייבורג", Mainz: "מיינץ", Wolfsburg: "וולפסבורג",
  Milan: "מילאנו", Turin: "טורינו", Rome: "רומא", Naples: "נאפולי", Bergamo: "ברגמו", Florence: "פירנצה", Bologna: "בולוניה", Como: "קומו", Genoa: "גנואה", Parma: "פארמה",
  Paris: "פריז", Marseille: "מרסיי", Lyon: "ליון", Monaco: "מונאקו", Nice: "ניס", Lille: "ליל", Lens: "לאנס", Rennes: "רן", Strasbourg: "שטרסבורג", Toulouse: "טולוז", Nantes: "נאנט",
};

// Destinations = arrival base city (where the trip starts/ends, typically the airport city).
export const DESTINATIONS = [
  { id: "london", he: "לונדון", country: "ENG", lat: 51.5074, lng: -0.1278 },
  { id: "manchester", he: "מנצ'סטר", country: "ENG", lat: 53.4808, lng: -2.2426 },
  { id: "liverpool", he: "ליברפול", country: "ENG", lat: 53.4084, lng: -2.9916 },
  { id: "newcastle", he: "ניוקאסל", country: "ENG", lat: 54.9783, lng: -1.6178 },
  { id: "madrid", he: "מדריד", country: "ESP", lat: 40.4168, lng: -3.7038 },
  { id: "barcelona", he: "ברצלונה", country: "ESP", lat: 41.3874, lng: 2.1686 },
  { id: "seville", he: "סביליה", country: "ESP", lat: 37.3891, lng: -5.9845 },
  { id: "valencia", he: "ולנסיה", country: "ESP", lat: 39.4699, lng: -0.3763 },
  { id: "bilbao", he: "בילבאו", country: "ESP", lat: 43.2630, lng: -2.9350 },
  { id: "munich", he: "מינכן", country: "GER", lat: 48.1351, lng: 11.5820 },
  { id: "cologne", he: "קלן / דיסלדורף (ריין-רוהר)", country: "GER", lat: 51.0, lng: 6.95 },
  { id: "frankfurt", he: "פרנקפורט", country: "GER", lat: 50.1109, lng: 8.6821 },
  { id: "berlin", he: "ברלין", country: "GER", lat: 52.5200, lng: 13.4050 },
  { id: "hamburg", he: "המבורג", country: "GER", lat: 53.5511, lng: 9.9937 },
  { id: "milan", he: "מילאנו", country: "ITA", lat: 45.4642, lng: 9.1900 },
  { id: "turin", he: "טורינו", country: "ITA", lat: 45.0703, lng: 7.6869 },
  { id: "rome", he: "רומא", country: "ITA", lat: 41.9028, lng: 12.4964 },
  { id: "naples", he: "נאפולי", country: "ITA", lat: 40.8518, lng: 14.2681 },
  { id: "bologna", he: "בולוניה / פירנצה", country: "ITA", lat: 44.10, lng: 11.30 },
  { id: "paris", he: "פריז", country: "FRA", lat: 48.8566, lng: 2.3522 },
  { id: "lyon", he: "ליון", country: "FRA", lat: 45.7640, lng: 4.8357 },
  { id: "nice", he: "ניס / הריביירה", country: "FRA", lat: 43.7102, lng: 7.2620 },
  { id: "lille", he: "ליל", country: "FRA", lat: 50.6292, lng: 3.0573 },
];
export const DEST = Object.fromEntries(DESTINATIONS.map(d => [d.id, d]));

// ---------- Matching names from the fixture feeds to club ids ----------
export const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const ALIASES = {
  ars: ["Arsenal"], che: ["Chelsea"], tot: ["Spurs", "Tottenham Hotspur"], cry: ["Crystal Palace"], ful: ["Fulham"], bre: ["Brentford"],
  mci: ["Man City"], mun: ["Man Utd"], liv: ["Liverpool"], eve: ["Everton"], avl: ["Aston Villa"], new: ["Newcastle"],
  bha: ["Brighton"], nfo: ["Nott'm Forest"], bou: ["Bournemouth"], lee: ["Leeds"], sun: ["Sunderland"], cov: ["Coventry"], ips: ["Ipswich"], hul: ["Hull"],
  rma: ["Real Madrid"], atm: ["Atlético de Madrid", "Atleti"], ray: ["Rayo Vallecano"], get: ["Getafe CF", "Getafe"], bar: ["FC Barcelona", "Barcelona"],
  esp: ["RCD Espanyol de Barcelona"], sev: ["Sevilla FC"], bet: ["Real Betis"], val: ["Valencia CF"], vil: ["Villarreal CF", "Villarreal"],
  ath: ["Athletic Club"], rso: ["Real Sociedad"], cel: ["Celta"], osa: ["CA Osasuna"], ala: ["Deportivo Alavés"], elc: ["Elche CF"],
  lev: ["Levante UD"], mal: ["Málaga CF"], dep: ["RC Deportivo"], rac: ["R. Racing Club"],
  fcb: ["FC Bayern München", "Bayern München"], bvb: ["Borussia Dortmund", "B. Dortmund"], b04: ["Bayer 04 Leverkusen", "Leverkusen"],
  koe: ["1. FC Köln"], bmg: ["Borussia Mönchengladbach"], sge: ["Eintracht Frankfurt"], vfb: ["VfB Stuttgart", "Stuttgart"], rbl: ["RB Leipzig", "Leipzig"],
  svw: ["SV Werder Bremen"], hsv: ["Hamburger SV"], fcu: ["1. FC Union Berlin"], scf: ["Sport-Club Freiburg", "Freiburg"], m05: ["1. FSV Mainz 05"],
  fca: ["FC Augsburg"], tsg: ["TSG Hoffenheim", "Hoffenheim"], s04: ["FC Schalke 04"], scp: ["SC Paderborn 07"], sve: ["SV Elversberg"],
  int: ["Internazionale", "Inter"], mil: ["Milan"], juv: ["Juventus"], tor: ["Torino"], rom: ["Roma"], laz: ["Lazio"], nap: ["Napoli"],
  ata: ["Atalanta"], fio: ["Fiorentina"], bol: ["Bologna"], com: ["Como"], gen: ["Genoa"], par: ["Parma"], udi: ["Udinese"], cag: ["Cagliari"],
  lec: ["Lecce"], sas: ["Sassuolo"], mon: ["Monza"], fro: ["Frosinone"], ven: ["Venezia"],
  psg: ["Paris Saint-Germain", "Paris"], pfc: ["Paris FC"], om: ["Olympique de Marseille", "Marseille"], ol: ["Olympique Lyonnais", "Lyon"],
  asm: ["AS Monaco", "Monaco"], ogcn: ["OGC Nice"], losc: ["LOSC Lille", "Lille"], rcl: ["RC Lens", "Lens"], srfc: ["Stade Rennais FC", "Rennes"],
  rcsa: ["RC Strasbourg Alsace"], tfc: ["Toulouse FC"], aux: ["AJ Auxerre"], sco: ["Angers SCO"], hac: ["Havre Athletic Club"], fcl: ["FC Lorient"],
  sb29: ["Stade Brestois 29"], estac: ["ESTAC Troyes"], lmfc: ["Le Mans FC"],
};
export const NAME_TO_ID = {};
for (const t of TEAMS) NAME_TO_ID[norm(t.en)] = t.id;
for (const [id, names] of Object.entries(ALIASES)) for (const n of names) NAME_TO_ID[norm(n)] = id;

// Opponents from outside the five leagues (UEFA nights): shown by name, never a match venue.
export function guestTeam(name) {
  const id = "x_" + norm(name);
  if (!TEAM[id]) TEAM[id] = { id, en: name, he: name, league: null, country: "EXT", city: "", stadium: "", tier: 2, guest: true };
  return id;
}
Object.assign(NAME_TO_ID, Object.fromEntries([
  ["Newcastle United", "new"], ["Brighton & Hove Albion", "bha"], ["FC Bayern Munich", "fcb"], ["Inter Milan", "int"], ["Tottenham Hotspur", "tot"],
  ["Wolverhampton Wanderers", null], ["Bologna FC 1909", "bol"], ["Atletico Madrid", "atm"], ["Athletic Bilbao", "ath"], ["Real Betis Balompie", "bet"],
  ["Borussia Monchengladbach", "bmg"], ["Paris Saint-Germain FC", "psg"], ["Olympique de Marseille", "om"], ["SSC Napoli", "nap"], ["ACF Fiorentina", "fio"],
].filter(([, id]) => id).map(([n, id]) => [norm(n), id])));

// ---------- Rounds whose dates are fixed but whose ties are not drawn yet (official 2026/27 calendars) ----------
// legs: [from, to] ISO dates. venue: known final venues (used to show travel time from the user's base).
const V = {
  wembley: { name: "Wembley Stadium", key: "London", city: "לונדון", lat: 51.5560, lng: -0.2796, country: "ENG" },
  berlin: { name: "Olympiastadion", key: "Berlin", city: "ברלין", lat: 52.5147, lng: 13.2395, country: "GER" },
  rome: { name: "Stadio Olimpico", key: "Rome", city: "רומא", lat: 41.9339, lng: 12.4547, country: "ITA" },
  sdf: { name: "Stade de France", key: "Paris", city: "סן-דני (פריז)", lat: 48.9245, lng: 2.3602, country: "FRA" },
  madrid: { name: "Riyadh Air Metropolitano", key: "Madrid", city: "מדריד", lat: 40.4362, lng: -3.5995, country: "ESP" },
  frankfurt: { name: "Waldstadion (Deutsche Bank Park)", key: "Frankfurt", city: "פרנקפורט", lat: 50.0686, lng: 8.6455, country: "GER" },
  istanbul: { name: "Beşiktaş Stadium", city: "איסטנבול", lat: null, lng: null, country: null },
};
const ucl = [["Knockout play-offs", [["2027-02-16", "2027-02-17"], ["2027-02-23", "2027-02-24"]], "29.1"], ["Round of 16", [["2027-03-09", "2027-03-10"], ["2027-03-16", "2027-03-17"]], "26.2"],
  ["Quarter-finals", [["2027-04-06", "2027-04-07"], ["2027-04-13", "2027-04-14"]], "מרץ"], ["Semi-finals", [["2027-04-27", "2027-04-28"], ["2027-05-04", "2027-05-05"]], "מרץ"]];
const thu = (pairs) => pairs.map(([r, a, b, draw]) => [r, [[a, a], [b, b]], draw]);
const uel = thu([["Knockout play-offs", "2027-02-18", "2027-02-25", "29.1"], ["Round of 16", "2027-03-11", "2027-03-18", "26.2"], ["Quarter-finals", "2027-04-08", "2027-04-15", "מרץ"], ["Semi-finals", "2027-04-29", "2027-05-06", "מרץ"]]);
const one = (r, a, b = a, venue = null) => [r, [[a, b]], null, venue];
export const STAGES = [
  ...ucl.map(([r, legs, draw]) => ({ comp: "UCL", round: r, legs, draw })), { comp: "UCL", round: "Final", legs: [["2027-06-05", "2027-06-05"]], venue: V.madrid },
  ...uel.map(([r, legs, draw]) => ({ comp: "UEL", round: r, legs, draw })), { comp: "UEL", round: "Final", legs: [["2027-05-26", "2027-05-26"]], venue: V.frankfurt },
  ...thu([["Knockout play-offs", "2027-02-18", "2027-02-25", "15.1"], ["Round of 16", "2027-03-11", "2027-03-18", "26.2"], ["Quarter-finals", "2027-04-08", "2027-04-15", "מרץ"], ["Semi-finals", "2027-04-29", "2027-05-06", "מרץ"]]).map(([r, legs, draw]) => ({ comp: "UECL", round: r, legs, draw })),
  { comp: "UECL", round: "Final", legs: [["2027-06-02", "2027-06-02"]], venue: V.istanbul },
  ...[one("Third round", "2027-01-08", "2027-01-11"), one("Fourth round", "2027-02-12", "2027-02-15"), one("Fifth round", "2027-03-05", "2027-03-08"), one("Quarter-finals", "2027-04-02", "2027-04-05"),
    one("Semi-finals", "2027-04-24", "2027-04-25", V.wembley), one("Final", "2027-05-22", "2027-05-22", V.wembley)].map(([round, legs, , venue]) => ({ comp: "FAC", round, legs, venue })),
  ...[one("Round of 32", "2026-12-15", "2026-12-17"), one("Round of 16", "2027-01-05", "2027-01-07"), one("Quarter-finals", "2027-01-12", "2027-01-14"),
    ["Semi-finals", [["2027-02-09", "2027-02-11"], ["2027-03-02", "2027-03-04"]]], one("Final", "2027-04-24")].map(([round, legs]) => ({ comp: "CDR", round, legs })),
  ...[["Quarter-finals", [["2027-02-02", "2027-02-03"], ["2027-02-09", "2027-02-10"]]], one("Semi-finals", "2027-04-20", "2027-04-21"), one("Final", "2027-05-29", "2027-05-29", V.berlin)].map(([round, legs, , venue]) => ({ comp: "DFB", round, legs, venue })),
  ...[one("Quarter-finals", "2027-02-03", "2027-02-10"), ["Semi-finals", [["2027-03-02", "2027-03-03"], ["2027-04-20", "2027-04-21"]]], one("Final", "2027-05-19", "2027-05-19", V.rome)].map(([round, legs, , venue]) => ({ comp: "CI", round, legs, venue })),
  ...[one("Round of 64", "2026-12-19", "2026-12-20"), one("Round of 32", "2027-01-09", "2027-01-10"), one("Round of 16", "2027-02-03"), one("Quarter-finals", "2027-03-03"), one("Semi-finals", "2027-04-21"), one("Final", "2027-05-15", "2027-05-15", V.sdf)]
    .map(([round, legs, , venue]) => ({ comp: "CDF", round, legs, venue })),
];
export const ROUND_HE = {
  "Knockout play-offs": "פלייאוף נוקאאוט", "Round of 64": "סיבוב 64", "Round of 32": "סיבוב 32", "Round of 16": "שמינית גמר", "Quarter-finals": "רבע גמר",
  "Semi-finals": "חצי גמר", Final: "גמר", "Third round": "סיבוב 3", "Fourth round": "סיבוב 4", "Fifth round": "סיבוב 5",
};
