// Programmets logik uden brugerflade. Funktionerne testes i tests.html.

import { FUNKTIONER } from "./graf.js";
import { EMNER, lavOpgaver } from "./generator.js";

export const NOEGLE = "bamat1.fremskridt";

/** Finder fejl i en liste af opgaver. Returnerer en liste af fejltekster (tom = alt er i orden). Bruges i tests.html. */
export function validateQuestions(liste) {
  if (!Array.isArray(liste)) return ["Opgaverne skal være en liste"];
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
    const t = q?.trekant;
    if (t && !(t.v ? t.a > 0 && t.c > 0 && t.v > 0 && t.v < 90 : t.a > 0 && t.c > t.a)) fejl.push(`${navn}: "trekant" skal have 0 < a < c, eller a, c > 0 og en vinkel v mellem 0 og 90`);
  });
  return fejl;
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

/** Vælger `antal` opgavetyper, jævnt fordelt over emnerne og derefter over typerne i hvert emne. */
export function drawTypes(emner, antal) {
  if (!emner.length) return [];
  const bunker = shuffle(emner).map(e => shuffle(EMNER[e]));
  return shuffle(Array.from({ length: antal }, (_, i) => {
    const bunke = bunker[i % bunker.length];
    return bunke[Math.floor(i / bunker.length) % bunke.length];
  }));
}

/** Laver `antal` opgaver med nye tal i de valgte emner. */
export function loadQuestions(emner, antal) {
  return lavOpgaver(drawTypes(emner, antal));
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

/** Eksamen: samme fordeling af opgavetyper som prøvesættet. Er kun nogle emner valgt, fyldes op med flere opgaver fra dem. */
export function loadExam(emner) {
  const typer = EKSAMENSSAET.filter(t => emner.some(e => EMNER[e].includes(t)));
  return lavOpgaver(shuffle([...typer, ...drawTypes(emner, EKSAMENSSAET.length - typer.length)]));
}

/** En opgave i en quiz. `orden` er den blandede rækkefølge, `svar` er altid det oprindelige indeks. */
export function makeItem(q) {
  return { id: q.id, orden: shuffle(q.muligheder.map((_, i) => i)), svar: null };
}

/** `svar` er indekset i opgavens `muligheder`, så blandingen ikke påvirker resultatet. */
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

/** Antal svar, der huskes i hvert emne. */
export const HUSK = 10;

/** Tilføjer et svar til emnets seneste svar. */
export function recordAnswer(fremskridt, emne, rigtigt) {
  fremskridt.senest[emne] = [...(fremskridt.senest[emne] ?? []), rigtigt].slice(-HUSK);
}

/** Fremskridt: `senest` er de seneste svar i hvert emne (true/false), `historik` er afsluttede forsøg. */
export function loadProgress(lager = localStorage) {
  try {
    const p = JSON.parse(lager.getItem(NOEGLE));
    if (p && typeof p.senest === "object" && p.senest && Array.isArray(p.historik)) {
      // Ældre versioner gemte et enkelt svar pr. spørgsmål. De springes over, men historikken beholdes.
      return { ...p, senest: Object.fromEntries(Object.entries(p.senest).filter(([, s]) => Array.isArray(s))) };
    }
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
