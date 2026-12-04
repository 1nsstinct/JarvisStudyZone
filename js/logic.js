// Programmets logik uden brugerflade. Funktionerne testes i tests.html.

import { FUNKTIONER } from "./graf.js";

export const NOEGLE = "bamat1.fremskridt";

/** Finder fejl i spørgsmålsbanken. Returnerer en liste af fejltekster (tom = alt er i orden). */
export function validateQuestions(liste) {
  if (!Array.isArray(liste)) return ["questions.json skal indeholde en liste"];
  const fejl = [];
  const set = new Set();
  liste.forEach((q, nr) => {
    const navn = q?.id || `spørgsmål nr. ${nr + 1}`;
    for (const felt of ["id", "emne", "spoergsmaal", "forklaring"]) {
      if (typeof q?.[felt] !== "string" || !q[felt].trim()) fejl.push(`${navn}: "${felt}" mangler`);
    }
    if (set.has(q?.id)) fejl.push(`${navn}: id bruges flere gange`);
    set.add(q?.id);
    const m = q?.muligheder;
    if (!Array.isArray(m) || m.length < 4 || m.length > 6) {
      fejl.push(`${navn}: der skal være 4-6 svarmuligheder`);
    } else {
      if (!m.every(s => typeof s === "string" && s.trim())) fejl.push(`${navn}: en svarmulighed er tom`);
      if (new Set(m).size !== m.length) fejl.push(`${navn}: to svarmuligheder er ens`);
      if (!Number.isInteger(q.korrekt) || q.korrekt < 0 || q.korrekt >= m.length) {
        fejl.push(`${navn}: "korrekt" peger ikke på en svarmulighed`);
      }
    }
    if (![1, 2, 3].includes(q?.svaerhed)) fejl.push(`${navn}: "svaerhed" skal være 1, 2 eller 3`);
    if (q?.graf && !(FUNKTIONER[q.graf.funktion] && [q.graf.x, q.graf.y].every(i => Array.isArray(i) && i[0] < i[1]))) {
      fejl.push(`${navn}: "graf" skal have en kendt funktion og intervallerne x og y`);
    }
    if (q?.trekant && !(q.trekant.a > 0 && q.trekant.c > q.trekant.a)) fejl.push(`${navn}: "trekant" skal have 0 < a < c`);
  });
  return fejl;
}

/** Henter spørgsmålene og filtrerer efter emne. Uden emner returneres alle. */
export async function loadQuestions(emner = null, url = "questions.json") {
  const svar = await fetch(url, { cache: "no-cache" });
  if (!svar.ok) throw new Error(`Kunne ikke hente ${url} (${svar.status})`);
  const liste = await svar.json();
  const fejl = validateQuestions(liste);
  if (fejl.length) throw new Error(`Fejl i ${url}: ${fejl.join("; ")}`);
  return filterQuestions(liste, emner);
}

export function filterQuestions(liste, emner) {
  return emner ? liste.filter(q => emner.includes(q.emne)) : liste;
}

/** Blander en kopi af listen (Fisher-Yates). */
export function shuffle(liste) {
  const kopi = [...liste];
  for (let i = kopi.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kopi[i], kopi[j]] = [kopi[j], kopi[i]];
  }
  return kopi;
}

/** Trækker `antal` spørgsmål jævnt fordelt over emnerne (eller et andet felt), i tilfældig rækkefølge. */
export function drawQuestions(liste, antal, felt = "emne") {
  const maal = Math.min(antal, liste.length);
  const bunker = shuffle([...new Set(liste.map(q => q[felt]))]).map(v => shuffle(liste.filter(q => q[felt] === v)));
  const valgt = [];
  for (let runde = 0; valgt.length < maal; runde++) {
    for (const bunke of bunker) {
      if (bunke[runde] && valgt.length < maal) valgt.push(bunke[runde]);
    }
  }
  return shuffle(valgt);
}

/** Opgavetyperne i prøvesættet fra itslearning, én linje pr. opgave (30 i alt). */
export const EKSAMENSSAET = [
  "graf: ret linje", "graf: svingning", "faktoriser", "matrixelement", "ligninger", "krydsprodukt",
  "afledet: kæderegel", "afledet: produktregel", "kompleks division", "kompleks polær",
  "kompleks produkt, polær", "potensregler", "ubestemt integral", "bestemt integral",
  "grænseværdi: indsæt", "grænseværdi: uendelig", "integral af 1/x", "graf: parabel",
  "grænseværdi: 0/0", "trekant", "matrixprodukt", "logaritmeregler", "kompleks produkt", "længde",
  "simpel differentialligning", "generel løsning", "kompleks sum", "logaritmeregler",
  "grænseværdi: indsæt", "afledet: kæderegel",
];

/** Eksamen: samme fordeling af opgavetyper som prøvesættet. Er der valgt færre emner, fyldes op med resten. */
export function drawExam(liste, antal) {
  const rest = shuffle(liste);
  const valgt = shuffle(EKSAMENSSAET).flatMap(type => {
    const i = rest.findIndex(q => q.type === type);
    return i < 0 ? [] : rest.splice(i, 1);
  });
  return shuffle([...valgt, ...rest].slice(0, antal));
}

export function uniqueTopics(liste) {
  return [...new Set(liste.map(q => q.emne))];
}

/** En opgave i en quiz. `orden` er den blandede rækkefølge, `svar` er altid det oprindelige indeks. */
export function makeItem(q) {
  return { id: q.id, orden: shuffle(q.muligheder.map((_, i) => i)), svar: null };
}

/** `svar` er indekset i questions.json, så blandingen ikke påvirker resultatet. */
export function checkAnswer(q, svar) {
  return svar === q.korrekt;
}

/** besvarelser: [{ q, svar }]. Ubesvarede (null) tæller som forkerte. Svageste emne står først. */
export function calculateResult(besvarelser) {
  const emner = {};
  let rigtige = 0;
  for (const { q, svar } of besvarelser) {
    const e = (emner[q.emne] ??= { rigtige: 0, antal: 0 });
    e.antal++;
    if (checkAnswer(q, svar)) { e.rigtige++; rigtige++; }
  }
  const prEmne = Object.entries(emner)
    .map(([emne, t]) => ({ emne, ...t, procent: percent(t.rigtige, t.antal) }))
    .sort((a, b) => a.rigtige / a.antal - b.rigtige / b.antal || a.emne.localeCompare(b.emne, "da"));
  return { rigtige, antal: besvarelser.length, procent: percent(rigtige, besvarelser.length), prEmne };
}

export function percent(del, hel) {
  return hel ? Math.round((100 * del) / hel) : 0;
}

/** Fremskridt: `senest` er seneste svar pr. spørgsmål (true/false), `historik` er afsluttede forsøg. */
export function loadProgress(lager = localStorage) {
  try {
    const p = JSON.parse(lager.getItem(NOEGLE));
    if (p && typeof p.senest === "object" && p.senest && Array.isArray(p.historik)) return p;
  } catch { /* ødelagte eller utilgængelige data: begynd forfra */ }
  return { senest: {}, historik: [] };
}

/** Returnerer false, hvis browseren ikke tillader at gemme. Kun de seneste 100 forsøg beholdes. */
export function saveProgress(fremskridt, lager = localStorage) {
  try {
    lager.setItem(NOEGLE, JSON.stringify({ ...fremskridt, historik: fremskridt.historik.slice(-100) }));
    return true;
  } catch {
    return false;
  }
}

export function formatTime(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
