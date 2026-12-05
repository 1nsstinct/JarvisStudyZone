// Skabeloner til den skriftlige del: 10 opgaver, hvor man skal vise alle mellemregninger.
//
// En skabelon får terningen `r` og returnerer { spm, svar, loesning } eller null, hvis tallene ikke duer.
// `spm` og `svar` er tekst med LaTeX mellem $...$, og `loesning` er en liste af trin i samme format.
// Opgavetyperne er lavet efter de tidligere eksamenssæt, men tallene og opgaverne er nye.

import { R, terning, gcd, par, sum, broek, foran, pot, kompl } from "./generator.js";

// ---------- Hjælpefunktioner ----------

const kol = v => R`\begin{pmatrix}${v.join(R`\\`)}\end{pmatrix}`;
const minus = (a, b) => a.map((x, i) => x - b[i]);
const kryds = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]].map(v => v + 0);
const prik = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const dec = v => String(Math.round(v * 1e4) / 1e4);
const D = t => R`\displaystyle ${t}`;
/** Kommandoen \sin, \cos osv. I String.raw kan man ikke skrive en backslash lige før ${...}. */
const B = navn => `\\${navn}`;

/** Krydsproduktet skrevet ud led for led. */
const krydsTekst = (u, v) => kol([[1, 2], [2, 0], [0, 1]].map(([i, j]) => `${par(u[i])}\\cdot ${par(v[j])} - ${par(u[j])}\\cdot ${par(v[i])}`));
const laengdeTekst = n => R`\sqrt{${n.map(v => `${par(v)}^2`).join(" + ")}} = \sqrt{${prik(n, n)}}`;

/** n = u^2 * m, hvor m ikke har flere kvadrater. */
function udtraek(n) {
  let u = 1;
  for (let k = 2; k * k <= n; k++) while (n % (k * k) === 0) { n /= k * k; u *= k; }
  return [u, n];
}

/** Kvadratroden af p/q så reduceret som muligt, fx 5√2/3. */
function rodBroek(p, q = 1) {
  const g = gcd(p, q);
  p /= g; q /= g;
  const [u, m] = udtraek(p * q), h = gcd(u, q), a = u / h, b = q / h;
  if (m === 1) return broek(a, b);
  const t = `${a === 1 ? "" : a}\\sqrt{${m}}`;
  return b === 1 ? t : R`\frac{${t}}{${b}}`;
}

/** Sum af brøkled: bsum([1, 2, "x"], [-3, 4, "x^2"]) giver 1/2 x - 3/4 x^2. */
function bsum(...led) {
  let s = "";
  for (const [n, d, v] of led) {
    if (!n) continue;
    const t = v ? foran(Math.abs(n), d, v) : broek(Math.abs(n), d);
    s += s ? (n < 0 ? " - " : " + ") + t : (n < 0 ? "-" : "") + t;
  }
  return s || "0";
}

/** Det komplekse tal (X + Yi)/N på formen a + bi. */
function kBroek(X, Y, N) {
  const re = X ? broek(X, N) : "";
  if (!Y) return re || "0";
  const k = broek(Math.abs(Y), N), im = k === "1" ? "i" : `${k}i`;
  return `${re}${re ? (Y < 0 ? " - " : " + ") : Y < 0 ? "-" : ""}${im}`;
}

/** Trinnene i en division (P + Qi)/(c + di) med den konjugerede. */
function divisionTrin(P, Q, c, d) {
  const X = P * c + Q * d, Y = Q * c - P * d, N = c * c + d * d;
  return {
    X, Y, N,
    trin: [
      R`Forlæng brøken med den konjugerede af nævneren, $${kompl(c, -d)}$.`,
      R`Nævneren: $(${kompl(c, d)})(${kompl(c, -d)}) = ${c * c} + ${d * d} = ${N}$.`,
      R`Tælleren: $(${kompl(P, Q)})(${kompl(c, -d)}) = ${sum([P * c, ""], [-P * d, "i"], [Q * c, "i"], [-Q * d, "i^2"])} = ${kompl(X, Y)}$, da $i^2 = -1$.`,
    ],
  };
}

/** Gauss-elimination uden brøker. Returnerer trinnene og den øvre trekantsmatrix, eller null hvis tallene bliver for store. */
function gauss(M0) {
  const M = M0.map(rk => [...rk]), trin = [];
  for (let c = 0; c < 2; c++) {
    let p = c;
    while (p < 3 && M[p][c] === 0) p++;
    if (p === 3) return null;
    const ops = [];
    if (p !== c) {
      [M[p], M[c]] = [M[c], M[p]];
      ops.push(R`R_{${c + 1}} \leftrightarrow R_{${p + 1}}`);
    }
    for (let i = c + 1; i < 3; i++) {
      if (!M[i][c]) continue;
      const a = M[c][c], b = M[i][c], g = gcd(a, b), k1 = a / g, k2 = b / g;
      let rk = M[i].map((v, j) => k1 * v - k2 * M[c][j]);
      const h = rk.reduce((x, v) => gcd(x, v), 0);
      if (h > 1) rk = rk.map(v => v / h);
      M[i] = rk.map(v => v + 0);
      const op = sum([k1, `R_{${i + 1}}`], [-k2, `R_{${c + 1}}`]);
      ops.push(R`R_{${i + 1}} \to ${h > 1 ? R`\tfrac{1}{${h}}(${op})` : op}`);
    }
    if (ops.length) trin.push([ops, M.map(rk => [...rk])]);
  }
  if (!M[2][2] || M.flat().some(v => Math.abs(v) > 40)) return null;
  return { M, trin };
}
const totalMatrix = M => R`\left(\begin{array}{rrr|r}${M.map(rk => rk.join(" & ")).join(R` \\ `)}\end{array}\right)`;

// ---------- Opgaverne ----------

/** De 10 pladser i et sæt: emnet og de opgavetyper, der kan komme på pladsen. */
export const SAET = [
  ["Ligningssystemer", ["ligningssystem"]],
  ["Vektorgeometri", ["vektor: areal", "vektor: afstand til plan", "vektor: afstand til linje"]],
  ["Linearisering", ["linearisering: polynomium", "linearisering: brøk"]],
  ["Komplekse tal", ["kompleks: division", "kompleks: kvadrat", "kompleks: polær nævner"]],
  ["Logaritmer og vækst", ["logaritmer: regneregler", "logaritmer: grundtal", "vækstmodel: 2-tal", "vækstmodel: e"]],
  ["Differentiering", ["afledet: eksponential og trig", "afledet: potens og ln", "afledet: kvotient"]],
  ["Bestemt integral", ["bestemt: polynomium", "bestemt: substitution", "bestemt: x e^(x^2)", "bestemt: arctan"]],
  ["Ubestemt integral", ["ubestemt: substitution, trig", "ubestemt: substitution, e", "ubestemt: partiel, e", "ubestemt: partiel, trig"]],
  ["Grænseværdier", ["grænse: sin", "grænse: faktoriser", "grænse: L'Hôpital"]],
  ["Differentialligninger", ["dl: separabel", "dl: separabel, y^2", "dl: begyndelsesværdi", "dl: lineær", "dl: 2. orden"]],
];

export const SKRIFTLIGE = {
  "ligningssystem"(r) {
    const A = [0, 1, 2].map(() => [0, 1, 2].map(() => r.tal(-2, 3)));
    const nul = r.tal(1, 3);
    for (let k = 0; k < nul; k++) A[r.tal(0, 2)][r.tal(0, 2)] = 0;
    const det = A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
    if (!det || A.some(rk => rk.filter(Boolean).length < 2)) return null; // hver ligning skal have mindst to ubekendte
    const s = [r.ej0(-3, 3), r.tal(-3, 3), r.ej0(-3, 3)], [x, y, z] = s;
    const M = A.map(rk => [...rk, prik(rk, s)]), g = gauss(M);
    if (!g) return null;
    const V = ["x", "y", "z"], lign = rk => `${sum(...rk.slice(0, 3).map((k, i) => [k, V[i]]))} &= ${rk[3]}`;
    const T = g.M;
    return {
      spm: R`Løs ligningssystemet ved hjælp af Gauss-elimination: $${D(R`\begin{aligned}${M.map(lign).join(R`\\`)}\end{aligned}`)}$`,
      svar: `$x = ${x}$, $y = ${y}$ og $z = ${z}$.`,
      loesning: [
        R`Skriv totalmatricen op: $${D(totalMatrix(M))}$`,
        ...g.trin.map(([ops, m]) => R`$${ops.join(R`,\quad `)}$ giver $${D(totalMatrix(m))}$`),
        R`Nederste række giver $${sum([T[2][2], "z"])} = ${T[2][3]}$, så $z = ${z}$.`,
        R`Indsæt i række 2: $${sum([T[1][1], "y"], [T[1][2] * z, ""])} = ${T[1][3]}$, så $y = ${y}$.`,
        R`Indsæt i række 1: $${sum([T[0][0], "x"], [T[0][1] * y + T[0][2] * z, ""])} = ${T[0][3]}$, så $x = ${x}$.`,
        R`Kontrol: indsæt $(${x}, ${y}, ${z})$ i de oprindelige ligninger.`,
      ],
    };
  },

  "vektor: areal"(r) {
    const p = () => [0, 1, 2].map(() => r.tal(0, 4));
    const a = p(), b = p(), c = p(), u = minus(b, a), v = minus(c, a), n = kryds(u, v), N = prik(n, n);
    if (!N || N > 300) return null;
    return {
      spm: R`Bestem arealet af trekanten udspændt af punkterne $\vec{a} = ${kol(a)}$, $\vec{b} = ${kol(b)}$ og $\vec{c} = ${kol(c)}$.`,
      svar: `$A = ${rodBroek(N, 4)}$`,
      loesning: [
        R`Arealet er halvdelen af længden af krydsproduktet: $A = \frac{1}{2}\left|\overrightarrow{AB}\times\overrightarrow{AC}\right|$.`,
        R`$\overrightarrow{AB} = \vec{b} - \vec{a} = ${kol(u)}$ og $\overrightarrow{AC} = \vec{c} - \vec{a} = ${kol(v)}$.`,
        R`$\overrightarrow{AB}\times\overrightarrow{AC} = ${krydsTekst(u, v)} = ${kol(n)}$`,
        R`Længden er $${laengdeTekst(n)}$.`,
        R`$A = \frac{1}{2}\sqrt{${N}} = ${rodBroek(N, 4)}$`,
      ],
    };
  },

  "vektor: afstand til plan"(r) {
    const p = () => [0, 1, 2].map(() => r.tal(0, 3));
    const a = p(), b = p(), c = p(), d = p(), u = minus(b, a), v = minus(c, a), n = kryds(u, v), N = prik(n, n), w = minus(d, a), k = prik(n, w);
    if (!N || !k || N > 200) return null;
    return {
      spm: R`Et plan går gennem punkterne $\vec{a} = ${kol(a)}$, $\vec{b} = ${kol(b)}$ og $\vec{c} = ${kol(c)}$. Bestem afstanden fra planet til punktet $\vec{d} = ${kol(d)}$.`,
      svar: `$${rodBroek(k * k, N)}$`,
      loesning: [
        R`En normalvektor til planet er $\vec{n} = \overrightarrow{AB}\times\overrightarrow{AC}$, og afstanden er $\dfrac{|\vec{n}\cdot(\vec{d} - \vec{a})|}{|\vec{n}|}$.`,
        R`$\overrightarrow{AB} = ${kol(u)}$ og $\overrightarrow{AC} = ${kol(v)}$, så $\vec{n} = ${krydsTekst(u, v)} = ${kol(n)}$.`,
        R`$\vec{d} - \vec{a} = ${kol(w)}$ og $\vec{n}\cdot(\vec{d} - \vec{a}) = ${n.map((x, i) => `${par(x)}\\cdot ${par(w[i])}`).join(" + ")} = ${k}$.`,
        R`$|\vec{n}| = ${laengdeTekst(n)}$.`,
        R`Afstanden er $\dfrac{${Math.abs(k)}}{\sqrt{${N}}} = ${rodBroek(k * k, N)}$.`,
      ],
    };
  },

  "vektor: afstand til linje"(r) {
    const P = [0, 1, 2].map(() => r.tal(0, 3)), v = [0, 1, 2].map(() => r.tal(-2, 2)), Q = [0, 1, 2].map(() => r.tal(0, 4));
    const w = minus(Q, P), c = kryds(v, w), C = prik(c, c), V = prik(v, v);
    if (!C || !V) return null;
    return {
      spm: R`Linjen $L$ går gennem punktet $${kol(P)}$ og har retningsvektoren $\vec{r} = ${kol(v)}$. Bestem den mindste afstand fra $L$ til punktet $Q = ${kol(Q)}$.`,
      svar: `$${rodBroek(C, V)}$`,
      loesning: [
        R`Afstanden fra et punkt til en linje er $\dfrac{|\vec{r}\times\overrightarrow{PQ}|}{|\vec{r}|}$, hvor $P$ er et punkt på linjen.`,
        R`$\overrightarrow{PQ} = ${kol(w)}$, så $\vec{r}\times\overrightarrow{PQ} = ${krydsTekst(v, w)} = ${kol(c)}$.`,
        R`$|\vec{r}\times\overrightarrow{PQ}| = ${laengdeTekst(c)}$ og $|\vec{r}| = ${laengdeTekst(v)}$.`,
        R`Afstanden er $\dfrac{\sqrt{${C}}}{\sqrt{${V}}} = ${rodBroek(C, V)}$.`,
      ],
    };
  },

  "linearisering: polynomium"(r) {
    const grad = r.vaelg([2, 3]), x0 = r.tal(1, grad === 3 ? 2 : 3), h = r.vaelg([0.1, -0.1, 0.05, 0.02, -0.05, 0.2]);
    const k = [r.tal(-4, 4), r.tal(-4, 4), r.ej0(-3, 3), ...(grad === 3 ? [r.vaelg([1, 2, -1])] : [])];
    if (grad === 2 && Math.abs(k[2]) > 2) k[2] = Math.sign(k[2]);
    const skriv = k => sum(...k.map((c, e) => [c, pot("x", e)]).reverse());
    const dk = k.slice(1).map((c, e) => c * (e + 1));
    const f = x => k.reduce((s, c, e) => s + c * x ** e, 0), df = x => dk.reduce((s, c, e) => s + c * x ** e, 0);
    return linearisering(skriv(k), skriv(dk), x0, h, f(x0), df(x0));
  },

  "linearisering: brøk"(r) {
    const x0 = r.tal(1, 2), a = r.tal(1, 3), k = x0 === 1 ? r.tal(1, 6) : r.vaelg([4, 8]), h = r.vaelg([0.1, -0.1, 0.05, 0.02]);
    return linearisering(R`${sum([a, "x^2"])} + \frac{${k}}{x}`, R`${sum([2 * a, "x"])} - \frac{${k}}{x^2}`, x0, h, a * x0 * x0 + k / x0, 2 * a * x0 - k / x0 ** 2);
  },

  "kompleks: division"(r) {
    const P = r.ej0(-6, 6), Q = r.ej0(-6, 6), c = r.tal(1, 3), d = r.ej0(-3, 3);
    if (P * d === Q * c) return null;
    const t = divisionTrin(P, Q, c, d), svar = kBroek(t.X, t.Y, t.N);
    return {
      spm: R`Omskriv $z = \dfrac{${kompl(P, Q)}}{${kompl(c, d)}}$ til kartesisk form.`,
      svar: `$z = ${svar}$`,
      loesning: [...t.trin, R`Derfor er $z = \dfrac{${kompl(t.X, t.Y)}}{${t.N}} = ${svar}$.`],
    };
  },

  "kompleks: kvadrat"(r) {
    const x = r.ej0(-3, 3), y = r.ej0(-3, 3), c = r.tal(1, 2), d = r.ej0(-2, 2);
    const P = x * c - y * d, Q = x * d + y * c, t = divisionTrin(P, Q, c, d);
    if (!P || !Q) return null;
    return {
      spm: R`Bestem værdien af $w = \left(\dfrac{${kompl(P, Q)}}{${kompl(c, d)}}\right)^2$ på formen $a + bi$.`,
      svar: `$w = ${kompl(x * x - y * y, 2 * x * y)}$`,
      loesning: [
        "Udregn først brøken inde i parentesen.",
        ...t.trin,
        R`Brøken er $\dfrac{${kompl(t.X, t.Y)}}{${t.N}} = ${kompl(x, y)}$.`,
        R`Kvadrér: $(${kompl(x, y)})^2 = ${x * x} ${2 * x * y < 0 ? "-" : "+"} ${Math.abs(2 * x * y)}i + ${par(y)}^2 i^2 = ${kompl(x * x - y * y, 2 * x * y)}$.`,
      ],
    };
  },

  "kompleks: polær nævner"(r) {
    const [tekst, c, d, vinkel] = r.vaelg([
      [R`\sqrt{2}\,e^{i\pi/4}`, 1, 1, R`\frac{\pi}{4}`], [R`\sqrt{2}\,e^{-i\pi/4}`, 1, -1, R`-\frac{\pi}{4}`],
      [R`2e^{i\pi/2}`, 0, 2, R`\frac{\pi}{2}`], [R`2\sqrt{2}\,e^{i3\pi/4}`, -2, 2, R`\frac{3\pi}{4}`],
    ]);
    const x = r.ej0(-3, 3), y = r.ej0(-3, 3), P = x * c - y * d, Q = x * d + y * c;
    if (!P || !Q) return null;
    const t = divisionTrin(P, Q, c, d);
    return {
      spm: R`Omskriv $z = \dfrac{${kompl(P, Q)}}{${tekst}}$ til kartesisk (rektangulær) form.`,
      svar: `$z = ${kompl(x, y)}$`,
      loesning: [
        R`Skriv nævneren på kartesisk form med $re^{i\theta} = r(\cos\theta + i\sin\theta)$. Her er $\theta = ${vinkel}$, så nævneren er $${kompl(c, d)}$.`,
        ...t.trin,
        R`Derfor er $z = \dfrac{${kompl(t.X, t.Y)}}{${t.N}} = ${kompl(x, y)}$.`,
      ],
    };
  },

  "logaritmer: regneregler"(r) {
    const b = r.vaelg([2, 3]), e = r.tal(1, 2), m = r.vaelg([3, 5, 7].filter(x => x !== b)), k = r.tal(1, 3), j = r.vaelg([2, 3]), i = r.tal(1, j - 1);
    const log = (g, x) => R`\log_{${g}}(${x})`, A = broek((e + k) * j + i, j);
    return {
      spm: R`Reducer udtrykket $A = ${log(b, b ** e * m)} - ${log(b, m)} + ${k === 1 ? "" : k}${log(b, b)} + ${log(b ** j, b ** i)}$.`,
      svar: `$A = ${A}$`,
      loesning: [
        R`En differens af logaritmer er logaritmen til en brøk: $${log(b, b ** e * m)} - ${log(b, m)} = ${log(b, R`\frac{${b ** e * m}}{${m}}`)} = ${log(b, b ** e)} = ${e}$.`,
        R`$\log_{${b}}(${b}) = 1$, så $${k === 1 ? "" : k}${log(b, b)} = ${k}$.`,
        R`Skift grundtal: $${log(b ** j, b ** i)} = \dfrac{${log(b, b ** i)}}{${log(b, b ** j)}} = \dfrac{${i}}{${j}}$.`,
        R`$A = ${e} + ${k} + \frac{${i}}{${j}} = ${A}$.`,
      ],
    };
  },

  "logaritmer: grundtal"(r) {
    const b = r.vaelg([2, 2, 3]), k = b === 3 ? 2 : r.vaelg([2, 3]), s = b === 3 || k === 3 ? 1 : r.tal(1, 2), m = r.vaelg([2, 3, 5, 7, 11].filter(x => x !== b));
    const log = (g, x) => R`\log_{${g}}(${x})`, svar = foran(k - 1, k, log(b, m));
    return {
      spm: R`Reducer udtrykket så meget som muligt: $A = ${log(b, b ** s * m)} - ${log(b ** k, b ** (s * k) * m)}$.`,
      svar: `$A = ${svar}$`,
      loesning: [
        R`Skift grundtal til $${b}$: $${log(b ** k, "y")} = \dfrac{${log(b, "y")}}{${log(b, b ** k)}} = \dfrac{${log(b, "y")}}{${k}}$.`,
        R`$${log(b, b ** s * m)} = ${log(b, b ** s)} + ${log(b, m)} = ${s} + ${log(b, m)}$.`,
        R`$${log(b, b ** (s * k) * m)} = ${s * k} + ${log(b, m)}$, så $${log(b ** k, b ** (s * k) * m)} = \dfrac{${s * k} + ${log(b, m)}}{${k}} = ${s} + ${foran(1, k, log(b, m))}$.`,
        R`$A = ${s} + ${log(b, m)} - ${s} - ${foran(1, k, log(b, m))} = ${svar}$.`,
      ],
    };
  },

  "vækstmodel: 2-tal"(r) {
    const a = r.tal(1, 3), b = r.tal(1, 3), c = r.tal(1, 5), f0 = a + c, f1 = a * 2 ** b + c;
    return {
      spm: R`Bestem parametrene $a$ og $b$ i modellen $f(x) = a\cdot 2^{b\cdot x} + ${c}$ ud fra $f(0) = ${f0}$ og $f(1) = ${f1}$.`,
      svar: `$a = ${a}$ og $b = ${b}$.`,
      loesning: [
        R`$f(0) = a\cdot 2^0 + ${c} = a + ${c} = ${f0}$, så $a = ${a}$.`,
        R`$f(1) = ${a === 1 ? "" : R`${a}\cdot `}2^{b} + ${c} = ${f1}$, så $${a === 1 ? "" : R`${a}\cdot `}2^b = ${f1 - c}$${a === 1 ? "" : ` og $2^b = ${2 ** b}$`}.`,
        R`$2^b = ${2 ** b} = 2^{${b}}$, så $b = ${b}$. Man kan også tage $\log_2$ på begge sider.`,
      ],
    };
  },

  "vækstmodel: e"(r) {
    const [tael, naev] = r.vaelg([[2, 1], [3, 1], [1, 2]]), x1 = r.tal(1, 4), y0 = naev === 2 ? 2 * r.tal(1, 4) : r.tal(1, 4), y1 = y0 * tael / naev;
    const ln = naev === 2 ? R`-\ln(2)` : R`\ln(${tael})`, b = x1 === 1 ? ln : naev === 2 ? R`-\frac{\ln(2)}{${x1}}` : R`\frac{\ln(${tael})}{${x1}}`;
    return {
      spm: R`Bestem parametrene $a$ og $b$, så funktionen $y = a\cdot e^{bx}$ går gennem punkterne $(0, ${y0})$ og $(${x1}, ${y1})$.`,
      svar: `$a = ${y0}$ og $b = ${b}$.`,
      loesning: [
        R`Indsæt $(0, ${y0})$: $${y0} = a\cdot e^{0} = a$, så $a = ${y0}$.`,
        R`Indsæt $(${x1}, ${y1})$: $${y1} = ${y0}\cdot e^{${x1 === 1 ? "" : x1}b}$, så $e^{${x1 === 1 ? "" : x1}b} = \frac{${y1}}{${y0}} = ${broek(tael, naev)}$.`,
        R`Tag $\ln$ på begge sider: $${x1 === 1 ? "" : x1}b = ${naev === 2 ? R`\ln\left(\frac{1}{2}\right) = ` : ""}${ln}$${x1 === 1 ? "" : `, så $b = ${b}$`}.`,
      ],
    };
  },

  "afledet: eksponential og trig"(r) {
    const a = r.vaelg([-3, -2, -1, 1, 2, 3]), f = r.vaelg(["sin", "cos"]), g = f === "sin" ? "cos" : "sin", s = f === "sin" ? 1 : -1;
    const kvadrat = r.tal(0, 2) === 0, b = kvadrat ? 1 : r.tal(1, 4), arg = kvadrat ? "x^2" : sum([b, "x"]);
    const E = `e^{${sum([a, "x"])}}`, ind = kvadrat ? "2x" : `${b}`;
    const svar = sum([a, `${E}\\${f}(${arg})`], [s * (kvadrat ? 2 : b), `${kvadrat ? "x" : ""}${E}\\${g}(${arg})`]);
    return {
      spm: R`Bestem den afledte af $f(x) = ${E}${B(f)}(${arg})$.`,
      svar: `$f'(x) = ${svar}$`,
      loesning: [
        R`Produktreglen: $(u\cdot v)' = u'\cdot v + u\cdot v'$ med $u = ${E}$ og $v = ${B(f)}(${arg})$.`,
        R`Kædereglen giver $u' = ${sum([a, E])}$ og $v' = ${s < 0 ? "-" : ""}${B(g)}(${arg})\cdot ${ind}$.`,
        R`$f'(x) = ${sum([a, E])}\cdot${B(f)}(${arg}) + ${E}\cdot ${s < 0 ? R`\left(-${ind}${B(g)}(${arg})\right)` : R`${ind}${B(g)}(${arg})`} = ${svar}$`,
      ],
    };
  },

  "afledet: potens og ln"(r) {
    if (r.tal(0, 1)) { // x^n e^(mx)
      const n = r.tal(2, 4), m = r.vaelg([-2, -1, 1, 2, 3]), E = `e^{${sum([m, "x"])}}`, xn = pot("x", n);
      const svar = sum([n, pot("x", n - 1) + E], [m, xn + E]);
      return {
        spm: R`Bestem den afledte af $f(x) = ${xn}${E}$.`,
        svar: `$f'(x) = ${svar}$`,
        loesning: [
          R`Produktreglen: $(u\cdot v)' = u'\cdot v + u\cdot v'$ med $u = ${xn}$ og $v = ${E}$.`,
          R`$u' = ${n}${pot("x", n - 1)}$, og kædereglen giver $v' = ${sum([m, E])}$.`,
          R`$f'(x) = ${n}${pot("x", n - 1)}\cdot ${E} + ${xn}\cdot ${m < 0 ? `(${sum([m, E])})` : sum([m, E])} = ${svar}$`,
        ],
      };
    }
    const n = r.tal(2, 4), m = r.tal(1, 3), ln =m === 1 ? R`\ln(x)` : R`\ln(${m}x)`, x1 = pot("x", n - 1);
    const svar = `${n}${x1}${ln} + ${x1}`;
    return {
      spm: R`Bestem den afledte af $f(x) = ${pot("x", n)}${ln}$.`,
      svar: `$f'(x) = ${svar}$`,
      loesning: [
        R`Produktreglen: $(u\cdot v)' = u'\cdot v + u\cdot v'$ med $u = ${pot("x", n)}$ og $v = ${ln}$.`,
        R`$u' = ${n}${x1}$ og $v' = ${m === 1 ? R`\frac{1}{x}` : R`\frac{1}{${m}x}\cdot ${m} = \frac{1}{x}`}$.`,
        R`$f'(x) = ${n}${x1}${ln} + ${pot("x", n)}\cdot\frac{1}{x} = ${svar}$`,
      ],
    };
  },

  "afledet: kvotient"(r) {
    const a = r.tal(1, 3), b = r.ej0(-4, 4), c = r.tal(1, 4), t = sum([a, "x"], [b, ""]), n = `x^2 + ${c}`;
    const svar = R`\dfrac{${sum([-a, "x^2"], [-2 * b, "x"], [a * c, ""])}}{(${n})^2}`;
    return {
      spm: R`Bestem den afledte af $f(x) = \dfrac{${t}}{${n}}$.`,
      svar: `$f'(x) = ${svar}$`,
      loesning: [
        R`Kvotientreglen: $\left(\dfrac{u}{v}\right)' = \dfrac{u'\cdot v - u\cdot v'}{v^2}$ med $u = ${t}$ og $v = ${n}$.`,
        R`$u' = ${a}$ og $v' = 2x$.`,
        R`Tælleren: $${a === 1 ? "" : a}(${n}) - (${t})\cdot 2x = ${sum([a, "x^2"], [a * c, ""])} - (${sum([2 * a, "x^2"], [2 * b, "x"])}) = ${sum([-a, "x^2"], [-2 * b, "x"], [a * c, ""])}$.`,
        R`$f'(x) = ${svar}$`,
      ],
    };
  },

  "bestemt: polynomium"(r) {
    const b = r.tal(1, 3), p = r.tal(1, 3), q = r.ej0(-4, 4), c = r.tal(0, 3);
    const f = sum([p, "x^2"], [q, "x"], [c, ""]), F = bsum([p, 3, "x^3"], [q, 2, "x^2"], [c, 1, "x"]);
    const v = broek(2 * p * b ** 3 + 3 * q * b * b + 6 * c * b, 6);
    return {
      spm: R`Beregn $B = ${D(R`\int_0^{${b}} (${f})\,dx`)}$.`,
      svar: `$B = ${v}$`,
      loesning: [
        R`Find en stamfunktion led for led med $\int x^n\,dx = \frac{1}{n+1}x^{n+1}$: $F(x) = ${F}$.`,
        R`$B = F(${b}) - F(0) = ${bsum([p * b ** 3, 3, ""], [q * b * b, 2, ""], [c * b, 1, ""])} - 0 = ${v}$.`,
      ],
    };
  },

  "bestemt: substitution"(r) {
    const n = r.tal(1, 3), b = n === 3 ? 1 : r.tal(1, 2), c = r.tal(1, 2), k = r.vaelg([1, 1, 2, 3]), o = b * b + c;
    const v = broek(k * (o ** (n + 1) - c ** (n + 1)), 2 * (n + 1)), h = foran(k, 2, "");
    const pot1 = (v, e) => (e === 1 ? v : `${v}^{${e}}`);
    return {
      spm: R`Bestem værdien af det bestemte integral $B = ${D(R`\int_0^{${b}} ${k === 1 ? "" : k}x\cdot ${pot1(R`\left(x^2 + ${c}\right)`, n)}\,dx`)}$.`,
      svar: `$B = ${v}$`,
      loesning: [
        R`Substituér $u = x^2 + ${c}$. Så er $du = 2x\,dx$, altså $${k === 1 ? "" : k}x\,dx = ${foran(k, 2, "du")}$.`,
        R`Grænserne: $x = 0$ giver $u = ${c}$, og $x = ${b}$ giver $u = ${o}$.`,
        R`$B = ${D(R`${h}\int_{${c}}^{${o}} ${pot1("u", n)}\,du = ${h}\left[\frac{u^{${n + 1}}}{${n + 1}}\right]_{${c}}^{${o}} = \frac{${k === 1 ? "" : k}(${o ** (n + 1)} - ${c ** (n + 1)})}{${2 * (n + 1)}}`)} = ${v}$.`,
      ],
    };
  },

  "bestemt: x e^(x^2)"(r) {
    const a = r.tal(0, 1), b = Math.min(2, a + r.tal(1, 2)), k = r.vaelg([1, 2]), c = r.tal(1, 4), d = k === 1 ? 2 : 1;
    const e = n => (n === 0 ? "1" : n === 1 ? "e" : `e^{${n}}`);
    const E = k === 1 ? "e^{x^2}" : "e^{x^2/2}", f = R`${c === 1 ? "" : c}x\cdot ${E}`;
    const ex = n => (k === 1 ? e(n * n) : n * n % 2 ? e(`${n * n}/2`) : e(n * n / 2));
    const svar = `${foran(c, d, ex(b))} - ${a ? foran(c, d, ex(a)) : broek(c, d)}`;
    return {
      spm: R`Bestem værdien af $B = ${D(R`\int_{${a}}^{${b}} ${f}\,dx`)}$.`,
      svar: `$B = ${svar}$`,
      loesning: [
        R`Substituér $u = ${k === 1 ? "x^2" : "x^2/2"}$. Så er $du = ${k === 1 ? "2x" : "x"}\,dx$${k === 1 ? R`, altså $x\,dx = \frac{1}{2}du$` : ""}.`,
        R`En stamfunktion er derfor $F(x) = ${foran(c, d, E)}$. Kontrol: $F'(x) = ${f}$.`,
        R`$B = F(${b}) - F(${a}) = ${svar}$${a === 0 ? R`, da $e^0 = 1$` : ""}.`,
      ],
    };
  },

  "bestemt: arctan"(r) {
    const [a, at, rest] = r.vaelg([["0", "0", R`\frac{\pi}{2}`], ["1", R`\frac{\pi}{4}`, R`\frac{\pi}{4}`], [R`\sqrt{3}`, R`\frac{\pi}{3}`, R`\frac{\pi}{6}`]]);
    const d = { 0: 2, 1: 4 }[a] ?? 6, k = r.tal(1, 4), g = gcd(k, d);
    const svar = d / g === 1 ? `${k / g}${R`\pi`}` : R`\frac{${k / g === 1 ? "" : k / g}\pi}{${d / g}}`;
    return {
      spm: R`Bestem værdien af integralet $A = ${D(R`\int_{${a}}^{\infty} \frac{${k}}{1 + x^2}\,dx`)}$.`,
      svar: `$A = ${svar}$`,
      loesning: [
        R`En stamfunktion er $${k === 1 ? "" : k}\arctan(x)$.`,
        R`$\arctan(x) \to \frac{\pi}{2}$ for $x\to\infty$, og $\arctan(${a}) = ${at}$.`,
        R`$A = ${k === 1 ? "" : k}\left(\frac{\pi}{2} - ${at}\right) = ${k === 1 ? "" : R`${k}\cdot `}${rest}${k === 1 ? "" : ` = ${svar}`}$.`,
      ],
    };
  },

  "ubestemt: substitution, trig"(r) {
    const n = r.tal(2, 4), f = r.vaelg(["sin", "cos"]), g = f === "sin" ? "cos" : "sin", s = f === "sin" ? -1 : 1, c = r.vaelg([1, 1, n]);
    const u = pot("x", n), svar = `${foran(s * c, n, R`${B(g)}(${u})`)} + k`;
    return {
      spm: R`Bestem $A = ${D(R`\int ${c === 1 ? "" : c}${pot("x", n - 1)}${B(f)}(${u})\,dx`)}$.`,
      svar: `$A = ${svar}$`,
      loesning: [
        R`Substituér $u = ${u}$. Så er $du = ${n}${pot("x", n - 1)}\,dx$, altså $${pot("x", n - 1)}\,dx = \frac{1}{${n}}du$.`,
        R`$A = ${D(R`${foran(c, n, "")}\int ${B(f)}(u)\,du = ${foran(s * c, n, R`${B(g)}(u)`)} + k`)}$.`,
        R`Indsæt $u = ${u}$: $A = ${svar}$.`,
      ],
    };
  },

  "ubestemt: substitution, e"(r) {
    const n = r.vaelg([2, 2, 3]), a = r.vaelg([-2, -1, 1, 2, 3]), c = r.vaelg([1, 1, 2, 3]);
    const xn = pot("x", n), x1 = pot("x", n - 1), E = `e^{${sum([a, xn])}}`, d = n * a, svar = `${foran(c, d, E)} + k`;
    return {
      spm: R`Bestem $A = ${D(R`\int ${c === 1 ? "" : c}${x1}\cdot ${E}\,dx`)}$.`,
      svar: `$A = ${svar}$`,
      loesning: [
        R`Substituér $u = ${sum([a, xn])}$. Så er $du = ${sum([d, x1])}\,dx$, altså $${x1}\,dx = ${broek(1, d)}\,du$.`,
        R`$A = ${D(R`${foran(c, d, "")}\int e^u\,du = ${foran(c, d, "e^u")} + k = ${svar}`)}$`,
      ],
    };
  },

  "ubestemt: partiel, e"(r) {
    const m = r.vaelg([-2, -1, 1, 2, 3]), p = r.tal(-2, 2), E = `e^{${sum([m, "x"])}}`, X = p ? `(${sum([1, "x"], [p, ""])})` : "x";
    const svar = R`\left(${bsum([Math.sign(m), Math.abs(m), "x"], [p * m - 1, m * m, ""])}\right)${E} + k`;
    return {
      spm: R`Bestem $A = ${D(R`\int ${X}\cdot ${E}\,dx`)}$.`,
      svar: `$A = ${svar}$`,
      loesning: [
        R`Partiel integration: $\int f\cdot g'\,dx = f\cdot g - \int f'\cdot g\,dx$ med $f = ${X}$ og $g' = ${E}$.`,
        R`$f' = 1$ og $g = ${foran(1, m, E)}$.`,
        R`$A = ${foran(1, m, X + E)} - ${D(R`\int ${foran(1, m, E)}\,dx`)} = ${foran(1, m, X + E)} - ${foran(1, m * m, E)} + k = ${svar}$.`,
      ],
    };
  },

  "ubestemt: partiel, trig"(r) {
    const m = r.tal(1, 3), p = r.tal(-2, 2), f = r.vaelg(["sin", "cos"]), mx = sum([m, "x"]), X = p ? `(${sum([1, "x"], [p, ""])})` : "x";
    // (x + p) cos(mx) -> (x + p) sin(mx)/m + cos(mx)/m^2,  (x + p) sin(mx) -> -(x + p) cos(mx)/m + sin(mx)/m^2
    const [g, s] = f === "cos" ? ["sin", 1] : ["cos", -1], G = `${B(g)}(${mx})`;
    const svar = `${foran(s, m, X + G)} + ${foran(1, m * m, `${B(f)}(${mx})`)} + k`;
    return {
      spm: R`Bestem $A = ${D(R`\int ${X}${B(f)}(${mx})\,dx`)}$.`,
      svar: `$A = ${svar}$`,
      loesning: [
        R`Partiel integration: $\int f\cdot g'\,dx = f\cdot g - \int f'\cdot g\,dx$ med $f = ${X}$ og $g' = ${B(f)}(${mx})$.`,
        R`$f' = 1$ og $g = ${foran(s, m, G)}$.`,
        R`$A = ${foran(s, m, X + G)} - ${D(R`\int ${foran(s, m, G)}\,dx`)} = ${svar}$.`,
      ],
    };
  },

  "grænse: sin"(r) {
    const k = r.tal(2, 6), m = r.tal(1, 3), mx = sum([m, "x"]), svar = broek(k, m);
    return {
      spm: R`Bestem $L = ${D(R`\lim_{x\to 0}\frac{\sin(${k}x)}{${mx}}`)}$.`,
      svar: `$L = ${svar}$`,
      loesning: [
        R`Indsættelse giver $\frac{0}{0}$, så brug L'Hôpitals regel og differentiér tæller og nævner hver for sig.`,
        R`$L = ${D(R`\lim_{x\to 0}\frac{${k}\cos(${k}x)}{${m}}`)} = \frac{${k}\cdot 1}{${m}} = ${svar}$.`,
        R`Alternativt: $\frac{\sin(${k}x)}{${mx}} = \frac{${k}}{${m}}\cdot\frac{\sin(${k}x)}{${k}x}$, og $\frac{\sin(u)}{u}\to 1$ for $u\to 0$.`,
      ],
    };
  },

  "grænse: faktoriser"(r) {
    const c = r.tal(1, 5), q = r.ej0(-4, 4), s = r.ej0(-4, 4);
    if (q === s || q === c || s === c) return null;
    const T = sum([1, "x^2"], [-(c + q), "x"], [c * q, ""]), N = sum([1, "x^2"], [-(c + s), "x"], [c * s, ""]);
    const fk = k => `(${sum([1, "x"], [-k, ""])})`, svar = broek(c - q, c - s);
    return {
      spm: R`Bestem værdien af $A = ${D(R`\lim_{x\to ${c}}\frac{${T}}{${N}}`)}$.`,
      svar: `$A = ${svar}$`,
      loesning: [
        R`Indsættelse af $x = ${c}$ giver $\frac{0}{0}$, så $x = ${c}$ er rod i både tæller og nævner.`,
        R`Faktorisér: $${D(R`\frac{${T}}{${N}} = \frac{${fk(c)}${fk(q)}}{${fk(c)}${fk(s)}} = \frac{${sum([1, "x"], [-q, ""])}}{${sum([1, "x"], [-s, ""])}}`)}$ for $x \neq ${c}$.`,
        R`Indsæt nu $x = ${c}$: $A = \frac{${c - q}}{${c - s}} = ${svar}$.`,
      ],
    };
  },

  "grænse: L'Hôpital"(r) {
    const k = r.tal(1, 4), kx = sum([k, "x"]), type = r.vaelg(["exp/sin", "cos", "exp2"]);
    const H = R`Indsættelse giver $\frac{0}{0}$, så brug L'Hôpitals regel.`;
    if (type === "exp/sin") {
      const m = r.tal(1, 3), mx = sum([m, "x"]), svar = broek(k, m);
      return {
        spm: R`Bestem $L = ${D(R`\lim_{x\to 0}\frac{e^{${kx}} - 1}{\sin(${mx})}`)}$.`,
        svar: `$L = ${svar}$`,
        loesning: [H, R`$L = ${D(R`\lim_{x\to 0}\frac{${sum([k, `e^{${kx}}`])}}{${sum([m, R`\cos(${mx})`])}}`)} = ${svar}$.`],
      };
    }
    const svar = broek(k * k, 2);
    if (type === "cos") return {
      spm: R`Bestem $L = ${D(R`\lim_{x\to 0}\frac{1 - \cos(${kx})}{x^2}`)}$.`,
      svar: `$L = ${svar}$`,
      loesning: [
        H, R`$L = ${D(R`\lim_{x\to 0}\frac{${sum([k, R`\sin(${kx})`])}}{2x}`)}$, som igen giver $\frac{0}{0}$.`,
        R`Brug reglen igen: $L = ${D(R`\lim_{x\to 0}\frac{${sum([k * k, R`\cos(${kx})`])}}{2}`)} = ${svar}$.`,
      ],
    };
    return {
      spm: R`Bestem $L = ${D(R`\lim_{x\to 0}\frac{e^{${kx}} - 1 - ${kx}}{x^2}`)}$.`,
      svar: `$L = ${svar}$`,
      loesning: [
        H, R`$L = ${D(R`\lim_{x\to 0}\frac{${sum([k, `e^{${kx}}`])} - ${k}}{2x}`)}$, som igen giver $\frac{0}{0}$.`,
        R`Brug reglen igen: $L = ${D(R`\lim_{x\to 0}\frac{${sum([k * k, `e^{${kx}}`])}}{2}`)} = ${svar}$.`,
      ],
    };
  },

  "dl: separabel"(r) {
    const a = r.ej0(-3, 3), b = r.ej0(-4, 4), h = sum([a, ""], [b, "x"]), F = bsum([a, 1, "x"], [b, 2, "x^2"]);
    return {
      spm: R`Løs differentialligningen $${D(R`\frac{dy}{dx} = y\cdot(${h})`)}$.`,
      svar: `$y = Ce^{${F}}$`,
      loesning: [
        R`Ligningen er separabel. Del med $y$: $${D(R`\frac{1}{y}\,dy = (${h})\,dx`)}$.`,
        R`Integrér begge sider: $\ln|y| = ${F} + k$.`,
        R`Tag eksponentialfunktionen: $y = \pm e^{k}e^{${F}} = Ce^{${F}}$.`,
      ],
    };
  },

  "dl: separabel, y^2"(r) {
    const a = r.ej0(-3, 3), b = r.ej0(-4, 4), h = sum([a, ""], [b, "x"]), F = bsum([a, 1, "x"], [b, 2, "x^2"]), G = bsum([-a, 1, "x"], [-b, 2, "x^2"]);
    return {
      spm: R`Bestem den generelle løsning til differentialligningen $${D(R`\frac{dy}{dx} = y^2\cdot(${h})`)}$.`,
      svar: `$y = ${D(R`\frac{1}{${G} - k}`)}$`,
      loesning: [
        R`Ligningen er separabel. Del med $y^2$: $${D(R`\frac{1}{y^2}\,dy = (${h})\,dx`)}$.`,
        R`Integrér begge sider: $-\frac{1}{y} = ${F} + k$.`,
        R`Isolér $y$: $y = ${D(R`\frac{-1}{${F} + k} = \frac{1}{${G} - k}`)}$.`,
      ],
    };
  },

  "dl: begyndelsesværdi"(r) {
    const n = r.tal(1, 3), y0 = r.tal(1, 4), x0 = r.tal(0, 1), led = foran(2, n + 1, pot("x", n + 1));
    const C = broek(y0 * y0 * (n + 1) - 2 * x0, n + 1);
    if (C === "0") return null; // y = √(x²) er en dårlig opgave
    const svar = R`\sqrt{${led} + ${C}}`;
    return {
      spm: R`Find løsningen til begyndelsesværdiproblemet $${D(R`\frac{dy}{dx} = \frac{1}{y}\cdot ${pot("x", n)}`)}$, $y(${x0}) = ${y0}$.`,
      svar: `$y = ${svar}$`,
      loesning: [
        R`Ligningen er separabel: $y\,dy = ${pot("x", n)}\,dx$.`,
        R`Integrér begge sider: $\frac{1}{2}y^2 = ${foran(1, n + 1, pot("x", n + 1))} + k$, altså $y^2 = ${led} + 2k$.`,
        R`Indsæt $y(${x0}) = ${y0}$: $${y0 * y0} = ${x0 ? broek(2, n + 1) : "0"} + 2k$, så $2k = ${C}$.`,
        R`Da $y(${x0}) > 0$, er $y = ${svar}$.`,
      ],
    };
  },
  "dl: lineær"(r) {
    const a = r.tal(1, 4), b = r.ej0(-6, 6), E = `e^{${sum([a, "x"])}}`, svar = `${broek(b, a)} + Ce^{${sum([-a, "x"])}}`;
    return {
      spm: R`Find den generelle løsning til differentialligningen $${D(R`\frac{dy}{dx} + ${a === 1 ? "" : a}y = ${b}`)}$.`,
      svar: `$y = ${svar}$`,
      loesning: [
        R`Gang med den integrerende faktor $${E}$: $(y\cdot ${E})' = ${sum([b, E])}$.`,
        R`Integrér: $y\cdot ${E} = ${foran(b, a, E)} + C$.`,
        R`Del med $${E}$: $y = ${svar}$. Kontrol: $y' + ${a === 1 ? "" : a}y = ${b}$.`,
      ],
    };
  },

  "dl: 2. orden"(r) {
    const r1 = -r.tal(1, 5), r2 = -r.tal(1, 5);
    if (r1 <= r2) return null;
    const A = r.ej0(-3, 3), B = r.ej0(-3, 3), p = -(r1 + r2), q = r1 * r2, y0 = A + B, y1 = r1 * A + r2 * B;
    const e1 = `e^{${sum([r1, "t"])}}`, e2 = `e^{${sum([r2, "t"])}}`;
    const gen = R`A\cdot ${e1} + B\cdot ${e2}`, svar = sum([A, e1], [B, e2]);
    return {
      spm: R`Find den løsning til $y'' + ${p}y' + ${q}y = 0$, som opfylder $y(0) = ${y0}$ og $y'(0) = ${y1}$.`,
      svar: `$y = ${svar}$`,
      loesning: [
        R`Den karakteristiske ligning er $\lambda^2 + ${p}\lambda + ${q} = 0$ med rødderne $\lambda = \frac{-${p} \pm\sqrt{${p * p} - ${4 * q}}}{2}$, altså $${r1}$ og $${r2}$.`,
        R`Den generelle løsning er $y = ${gen}$, og $y' = ${sum([r1, `A\\cdot ${e1}`], [r2, `B\\cdot ${e2}`])}$.`,
        R`$y(0) = A + B = ${y0}$ og $y'(0) = ${sum([r1, "A"], [r2, "B"])} = ${y1}$.`,
        R`Gang den første med $${-r2}$ og læg til: $${sum([r1 - r2, "A"])} = ${y1 - r2 * y0}$, så $A = ${A}$ og $B = ${B}$.`,
      ],
    };
  },
};

/** Fælles for de to lineariseringsopgaver. */
function linearisering(f, df, x0, h, f0, f1) {
  const x1 = Math.round((x0 + h) * 100) / 100, L = f0 + f1 * h;
  if (!Number.isInteger(f0) || !Number.isInteger(f1) || f1 === 0) return null;
  const Lx = `${f0} ${f1 < 0 ? "-" : "+"} ${Math.abs(f1)}(x - ${x0})`;
  return {
    spm: R`Benyt en linearisering af $f(x) = ${f}$ omkring $x = ${x0}$ til at estimere værdien af $f(${dec(x1)})$.`,
    svar: `$f(${dec(x1)}) \\approx ${dec(L)}$`,
    loesning: [
      R`Lineariseringen omkring $x_0 = ${x0}$ er $L(x) = f(x_0) + f'(x_0)(x - x_0)$.`,
      R`$f(${x0}) = ${f0}$.`,
      R`$f'(x) = ${df}$, så $f'(${x0}) = ${f1}$.`,
      R`$L(x) = ${Lx}$.`,
      R`$f(${dec(x1)}) \approx L(${dec(x1)}) = ${f0} ${f1 < 0 ? "-" : "+"} ${Math.abs(f1)}\cdot ${par(dec(h))} = ${dec(L)}$.`,
    ],
  };
}

// ---------- Fra frø til opgave ----------

const EMNE = Object.fromEntries(SAET.flatMap(([emne, typer]) => typer.map(t => [t, emne])));

/** Laver en skriftlig opgave af typen. Samme frø giver samme opgave, og id'et er fx "ligningssystem~123". */
export function lavSkriftlig(type, froe) {
  const r = terning(froe);
  for (let forsoeg = 0; forsoeg < 500; forsoeg++) {
    const o = SKRIFTLIGE[type](r);
    if (o) return { id: `${type}~${froe}`, type, emne: EMNE[type], ...o };
  }
  throw new Error(`Skabelonen "${type}" kunne ikke lave en opgave med frø ${froe}`);
}

/** Genskaber en opgave ud fra id'et, eller undefined. */
export function findSkriftlig(id) {
  const [type, froe] = String(id).split("~");
  return Object.hasOwn(SKRIFTLIGE, type) && froe ? lavSkriftlig(type, Number(froe)) : undefined;
}

/** Et nyt sæt med én opgave pr. plads. Returnerer id'erne. */
export function lavSaet(tilfaeldig = Math.random) {
  return SAET.map(([, typer]) => {
    const type = typer[Math.floor(tilfaeldig() * typer.length)];
    return lavSkriftlig(type, Math.floor(tilfaeldig() * 1e9)).id;
  });
}
