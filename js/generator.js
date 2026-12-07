// Alle opgaver laves her ud fra skabeloner med tilfældige tal. Der er én skabelon pr. opgavetype.
//
// En skabelon får terningen `r` og returnerer
//   { spm, svar, forkerte, fyld?, forklaring, graf?, trekant?, svaer? }  eller null, hvis tallene ikke duer.
// Hver svarmulighed er [LaTeX, værdi], eller ord(tekst, værdi) for et svar i ord. Værdien er et tal, en liste af tal eller en funktion af x, og den
// bruges til at sortere forkerte svar fra, som er lig det rigtige. `fyld` bruges kun, hvis der mangler forkerte svar.

const R = String.raw;

// ---------- Terning med frø: samme frø giver altid samme opgave ----------

function terning(froe) {
  let s = froe >>> 0;
  const naeste = () => { // mulberry32
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const tal = (a, b) => a + Math.floor(naeste() * (b - a + 1));
  return {
    tal,
    ej0: (a, b) => { let n; do n = tal(a, b); while (n === 0); return n; },
    vaelg: liste => liste[tal(0, liste.length - 1)],
    bland: liste => {
      const k = [...liste];
      for (let i = k.length - 1; i > 0; i--) { const j = tal(0, i); [k[i], k[j]] = [k[j], k[i]]; }
      return k;
    },
  };
}

// ---------- Tal og udtryk som LaTeX ----------

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** Tal i parentes, hvis det er negativt. */
const par = n => (n < 0 ? `(${n})` : `${n}`);

/** Sum af led: sum([2, "x"], [-1, "y"], [3, ""]) giver 2x - y + 3. */
function sum(...led) {
  let s = "";
  for (const [k, v] of led) {
    if (k === 0) continue;
    const tal = Math.abs(k) === 1 && v ? "" : Math.abs(k);
    s += (s ? (k < 0 ? " - " : " + ") : (k < 0 ? "-" : "")) + tal + v;
  }
  return s || "0";
}

/** Forkortet brøk n/d. */
function broek(n, d = 1) {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d) || 1;
  n /= g; d /= g;
  return d === 1 ? `${n}` : `${n < 0 ? "-" : ""}${R`\frac{${Math.abs(n)}}{${d}}`}`;
}
/** Koefficienten n/d foran et udtryk: 1 udelades. */
function foran(n, d, udtryk) {
  const b = broek(n, d);
  return (b === "1" ? "" : b === "-1" ? "-" : b) + udtryk;
}
/** Kvadratrod af n, hvor kvadrater er sat uden for. */
function rod(n) {
  let u = 1;
  for (let k = 2; k * k <= n; k++) while (n % (k * k) === 0) { n /= k * k; u *= k; }
  return n === 1 ? `${u}` : `${u === 1 ? "" : u}${R`\sqrt{${n}}`}`;
}
const pot = (v, e) => (e === 0 ? "" : e === 1 ? v : `${v}^{${e}}`);
const kompl = (a, b) => sum([a, ""], [b, "i"]);
const vektor = v => sum([v[0], R`\vec{i}`], [v[1], R`\vec{j}`], [v[2] ?? 0, R`\vec{k}`]);
const matrix = M => R`\begin{pmatrix}${M.map(r => r.join("&")).join(R`\\`)}\end{pmatrix}`;
const gange = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, a, k) => s + a * B[k][j], 0)));
/** Vinklen t * pi / 12. */
function vinkel(t) {
  const g = gcd(t, 12), n = t / g, d = 12 / g;
  return (n === 1 ? "" : n === -1 ? "-" : n) + R`\pi` + (d === 1 ? "" : `/${d}`);
}
const polaer = (r, t, rTekst = r) => [
  t === 0 ? `${rTekst}` : `${rTekst}${typeof rTekst === "string" ? R`\,` : ""}e^{${t < 0 ? "-" : ""}i${vinkel(Math.abs(t))}}`,
  [r * Math.cos(t * Math.PI / 12), r * Math.sin(t * Math.PI / 12)],
];
const heltal = n => [`${n}`, n];
const ord = (tekst, vaerdi) => [tekst, vaerdi, true];
const naboer = n => [1, -1, 2, -2, 3].map(d => heltal(n + d));
const broekvaerdi = (n, d) => [broek(n, d), n / d];
const UENDELIG = [R`\infty`, Infinity];
/** x - c som faktor. */
const faktor = c => (c === 0 ? "x" : `(${sum([1, "x"], [-c, ""])})`);
const faktorer = (p, q) => (p === q ? (p === 0 ? "x^2" : `${faktor(p)}^2`) : p && !q ? faktor(q) + faktor(p) : faktor(p) + faktor(q));

// ---------- Skabelonerne ----------

/** Emnerne på forsiden og de skabeloner, der hører til hvert emne. */
export const EMNER = {
  "Algebra og grafer": ["graf: ret linje", "graf: svingning", "graf: parabel", "faktoriser", "omskriv"],
  "Lineær algebra": ["matrixprodukt", "matrixelement", "ligninger"],
  "Vektorer": ["krydsprodukt", "længde", "afstand mellem punkter", "vinkel"],
  "Differentiering": ["afledet: kæderegel", "afledet: produktregel"],
  "Komplekse tal": ["kompleks sum", "kompleks produkt", "kompleks division", "kompleks polær", "kompleks produkt, polær", "kompleks kvadratrod"],
  "Potenser og logaritmer": ["potensregler", "logaritmeregler"],
  "Trigonometri": ["trekant", "trekant: sinus"],
  "Grænseværdier": ["grænseværdi: indsæt", "grænseværdi: 0/0", "grænseværdi: uendelig"],
  "Integration": ["ubestemt integral", "bestemt integral", "integral af 1/x", "uegentligt integral"],
  "Differentialligninger": ["simpel differentialligning", "generel løsning", "dæmpning"],
};

const HVILKEN = "Hvilken funktion er vist her?";

export const SKABELONER = {
  "graf: ret linje"(r) {
    const a = r.vaelg([-3, -2, -1, -0.5, 0.5, 1, 2, 3]), d = r.ej0(-3, 3);
    const lin = (a, d) => [`y = ${Number.isInteger(a) ? sum([a, "x"]) : foran(a * 2, 2, "x")} ${d < 0 ? "-" : "+"} ${Math.abs(d)}`, x => a * x + d];
    return {
      spm: HVILKEN, graf: { funktion: "x", a, d, x: [-4, 6], y: [-4, 5] },
      svar: lin(a, d),
      forkerte: [lin(-a, d), lin(a, -d), lin(Math.abs(a) >= 2 ? a / Math.abs(a) : 2 * a, d), lin(-a, -d)],
      forklaring: R`Linjen skærer $y$-aksen i $${d}$. Når $x$ vokser med $1$, ændres $y$ med $${broek(a * 2, 2)}$, så hældningen er $${broek(a * 2, 2)}$.`,
    };
  },

  "graf: svingning"(r) {
    const f = r.vaelg(["sin", "cos"]), g = f === "sin" ? "cos" : "sin";
    const u = (a, f, b) => [
      `y = ${sum([a, `\\${f}(${b === 0.5 ? R`\frac{1}{2}x` : sum([b, "x"])})`])}`,
      x => a * Math[f](b * x),
    ];
    const stoerrelse = r.vaelg(["amplitude", "periode", "fortegn"]);
    let a = 1, b = 1, forkerte;
    if (stoerrelse === "amplitude") {
      a = r.vaelg([2, 3, 4]) * r.vaelg([1, 1, -1]);
      forkerte = [u(a, g, 1), u(1, f, Math.abs(a)), u(-a, f, 1), u(1, g, Math.abs(a))];
    } else if (stoerrelse === "periode") {
      b = r.vaelg([2, 0.5, 3]);
      forkerte = [u(1, g, b), u(1, f, b === 0.5 ? 2 : 0.5), u(b === 0.5 ? 2 : b, f, 1), u(-1, f, b)];
    } else {
      a = -1;
      forkerte = [u(1, f, 1), u(1, g, 1), u(-1, g, 1)];
    }
    const top = Math.abs(a) + 1;
    const start = f === "sin"
      ? `Grafen går gennem $(0, 0)$ og er ${a > 0 ? "voksende" : "aftagende"} der, så det er ${a > 0 ? "en" : "minus en"} sinus.`
      : `Grafen har ${a > 0 ? "maksimum" : "minimum"} i $x = 0$, så det er ${a > 0 ? "en" : "minus en"} cosinus.`;
    const periode = { 1: R`2\pi`, 2: R`\pi`, 3: R`\frac{2\pi}{3}`, 0.5: R`4\pi` }[b];
    return {
      spm: HVILKEN, graf: { funktion: f, a, b, x: [-1, b === 0.5 ? 13.5 : 7.5], y: [-top, top], pi: true },
      svar: u(a, f, b), forkerte,
      forklaring: R`${start} Den svinger mellem $${-Math.abs(a)}$ og $${Math.abs(a)}$, så amplituden er $${Math.abs(a)}$. Perioden er $${periode}$, så tallet foran $x$ er $${b === 0.5 ? R`\frac{1}{2}` : b}$.`,
    };
  },

  "graf: parabel"(r) {
    const s = r.vaelg([1, -1]), m = s < 0 ? "-" : "";
    const ud = (c, d) => ({
      funktion: "x^2", a: s, c, d,
      x: [Math.min(Math.floor(c) - 4, -1), Math.max(Math.ceil(c) + 4, 1)],
      y: s > 0 ? [Math.min(d - 1, -1), Math.max(d + 5, 2)] : [Math.min(d - 5, -2), Math.max(d + 1, 1)],
    });
    const grene = `Grenene vender ${s > 0 ? "opad, så der er ikke minus foran" : "nedad, så der skal minus foran"}.`;
    if (r.tal(0, 1)) {
      const p = r.tal(-3, 2), q = p + r.tal(1, 4);
      const u = (s, p, q) => [`y = ${s < 0 ? "-" : ""}${faktorer(p, q)}`, x => s * (x - p) * (x - q)];
      return {
        spm: HVILKEN, graf: ud((p + q) / 2, -s * ((q - p) / 2) ** 2),
        svar: u(s, p, q), forkerte: [u(s, -p, -q), u(-s, p, q), u(s, p, -q), u(s, -p, q), u(-s, -p, -q)],
        forklaring: `Nulpunkterne er $${p}$ og $${q}$, så faktorerne er $${faktor(p)}$ og $${faktor(q)}$. ${grene}`,
      };
    }
    const c = r.tal(-3, 3), d = r.tal(-3, 3);
    const u = (s, c, d) => [`y = ${s < 0 ? "-" : ""}${c ? `${faktor(c)}^2` : "x^2"}${d ? (d < 0 ? " - " : " + ") + Math.abs(d) : ""}`, x => s * (x - c) ** 2 + d];
    return {
      spm: HVILKEN, graf: ud(c, d),
      svar: u(s, c, d), forkerte: [u(s, -c, d), u(s, c, -d), u(-s, c, d), u(s, d, c), u(s, -c, -d)],
      forklaring: R`Toppunktet er $(${c}, ${d})$, så parablen er $${m}(x - x_0)^2 + y_0$ med $x_0 = ${c}$ og $y_0 = ${d}$. Læg mærke til fortegnet inde i parentesen. ${grene}`,
    };
  },

  "faktoriser"(r) {
    const p = r.ej0(-5, 5), q = r.ej0(-5, 5);
    const u = (p, q) => [faktorer(-p, -q), x => (x + p) * (x + q)];
    return {
      spm: `Faktoriser udtrykket $${sum([1, "x^2"], [p + q, "x"], [p * q, ""])}$.`,
      svar: u(p, q), forkerte: [u(-p, -q), u(p, -q), u(-p, q)],
      forklaring: `Find to tal med produktet $${p * q}$ og summen $${p + q}$. Det er $${p}$ og $${q}$, så udtrykket er $${u(p, q)[0]}$.`,
    };
  },

  "matrixprodukt"(r) {
    const M = () => [0, 1].map(() => [0, 1].map(() => r.tal(-2, 3)));
    const A = M(), B = M(), C = gange(A, B);
    const u = M => [matrix(M), M.flat()];
    const aendr = (i, j, d) => C.map((rk, a) => rk.map((v, b) => v + (a === i && b === j ? d : 0)));
    return {
      spm: R`Hvad bliver resultatet af matrixmultiplikationen $${matrix(A)}\cdot${matrix(B)}$?`,
      svar: u(C),
      forkerte: [u(gange(B, A)), u(A.map((rk, i) => rk.map((v, j) => v * B[i][j]))), u(aendr(r.tal(0, 1), r.tal(0, 1), r.vaelg([-2, -1, 1, 2])))],
      fyld: [u(aendr(1, 1, 3)), u(aendr(0, 1, -3))],
      forklaring: R`Gang række med søjle. Øverst til venstre: $${A[0][0]}\cdot ${par(B[0][0])} + ${par(A[0][1])}\cdot ${par(B[1][0])} = ${C[0][0]}$. Nederst til højre: $${A[1][0]}\cdot ${par(B[0][1])} + ${par(A[1][1])}\cdot ${par(B[1][1])} = ${C[1][1]}$. Produktet er $${matrix(C)}$.`,
    };
  },

  "matrixelement"(r) {
    const M = (n, m) => Array.from({ length: n }, () => Array.from({ length: m }, () => r.tal(-3, 3)));
    const A = M(2, 3), B = M(3, 2), C = gange(B, A), AB = gange(A, B), i = r.tal(0, 2), j = r.tal(0, 2);
    const [b1, b2] = B[i], [a1, a2] = [A[0][j], A[1][j]], c = C[i][j];
    return {
      svaer: 2,
      spm: R`Matricerne $A$ og $B$ er givet ved $A = ${matrix(A)}$ og $B = ${matrix(B)}$. Lad $C = B\cdot A$. Hvad er værdien af $C_{${i + 1}${j + 1}}$?`,
      svar: heltal(c),
      forkerte: [heltal(C[j][i]), ...(i < 2 && j < 2 ? [heltal(AB[i][j])] : []), heltal(b1 * a1 - b2 * a2), heltal(b1 * a1)],
      fyld: naboer(c),
      forklaring: R`$C_{${i + 1}${j + 1}}$ er række $${i + 1}$ i $B$ gange søjle $${j + 1}$ i $A$: $${b1}\cdot ${par(a1)} + ${par(b2)}\cdot ${par(a2)} = ${c}$. Resten af $C$ behøver du ikke regne.`,
    };
  },

  "ligninger"(r) {
    const [a, c, u] = [r.tal(1, 3), r.tal(1, 3), r.tal(1, 2)], [b, d, v] = [r.ej0(-2, 2), r.ej0(-2, 2), r.ej0(-2, 2)];
    const x = r.ej0(-3, 4), y = r.ej0(-3, 4), D = a * d - b * c;
    if (D === 0 || u * b === v * a || u * d === v * c) return null;
    const e = a * x + b * y, f = c * x + d * y, s = u * x + v * y, udtryk = sum([u, "x"], [v, "y"]);
    // Gang ligningerne, så y går ud
    const g = gcd(b, d) * Math.sign(d), k1 = d / g, k2 = -b / g;
    const gangTekst = [[k1, "den første"], [k2, "den anden"]].filter(([k]) => k !== 1).map(([k, n]) => `${n} ligning med $${k}$`).join(" og ");
    return {
      spm: `Løs først ligningssystemet $${sum([a, "x"], [b, "y"])} = ${e}$ og $${sum([c, "x"], [d, "y"])} = ${f}$. Hvad er værdien af $${udtryk}$?`,
      svar: heltal(s), forkerte: [heltal(u * x - v * y), heltal(u * y + v * x), heltal(-s)], fyld: naboer(s),
      forklaring: `${gangTekst ? `Gang ${gangTekst}, og læg` : "Læg"} ligningerne sammen, så $y$ går ud: $${sum([k1 * a + k2 * c, "x"])} = ${k1 * e + k2 * f}$, altså $x = ${x}$. Indsæt, og få $y = ${y}$. Derfor er $${udtryk} = ${s}$.`,
    };
  },

  "krydsprodukt"(r) {
    const enkelt = r.tal(0, 2);
    const a = [0, 1, 2].map(() => r.tal(-3, 3)), b = [0, 1, 2].map(i => (i === enkelt ? r.ej0(-3, 3) : 0));
    a[r.vaelg([0, 1, 2])] = 0;
    const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]].map(v => v + 0);
    if (a.filter(Boolean).length < 2 || c.every(v => v === 0)) return null;
    const u = v => [vektor(v), v];
    return {
      spm: R`Beregn krydsproduktet $\vec{a}\times\vec{b}$, når $\vec{a} = ${vektor(a)}$ og $\vec{b} = ${vektor(b)}$.`,
      svar: u(c),
      forkerte: [u(c.map(v => -v)), u([c[0], -c[1], c[2]]), u([c[0], c[1], -c[2]]), u(a.map((v, i) => v + b[i]))],
      fyld: [u([c[1], c[0], c[2]]), u([c[0], c[2], c[1]]), u(c.map(Math.abs))],
      forklaring: R`Brug $\vec{i}\times\vec{j} = \vec{k}$, $\vec{j}\times\vec{k} = \vec{i}$ og $\vec{k}\times\vec{i} = \vec{j}$. Byttes der om på rækkefølgen, skifter fortegnet. Resultatet er $${vektor(c)}$. Kontrol: det står vinkelret på både $\vec{a}$ og $\vec{b}$.`,
    };
  },

  "længde"(r) {
    const a = r.ej0(-5, 5), b = r.ej0(-5, 5), n = a * a + b * b, [p, q] = [Math.abs(a), Math.abs(b)];
    const u = n => [rod(n), Math.sqrt(n)];
    const led = k => (Number.isInteger(Math.sqrt(k)) ? `${Math.sqrt(k)}` : rod(k));
    const uforkortet = R`\sqrt{${n}}`;
    return {
      spm: R`Hvad er længden af vektoren $\vec{a} = ${vektor([a, b])}$?`,
      svar: u(n),
      forkerte: [...(p !== q ? [u(Math.abs(a * a - b * b))] : []), heltal(p + q), [p === q ? R`2${led(p)}`.replace(/^2(\d+)$/, (_, k) => 2 * k) : `${led(p)} + ${led(q)}`, Math.sqrt(p) + Math.sqrt(q)], heltal(n)],
      forklaring: R`$|\vec{a}| = \sqrt{${par(a)}^2 + ${par(b)}^2} = ${uforkortet}${rod(n) === uforkortet ? "" : ` = ${rod(n)}`}$. Kvadratet på et negativt tal er positivt.`,
    };
  },

  "afstand mellem punkter"(r) {
    const A = [0, 0, 0].map(() => r.tal(-3, 4)), d = [0, 0, 0].map(() => r.tal(-4, 4));
    if (d.filter(Boolean).length < 2) return null;
    const B = A.map((a, i) => a + d[i]), kv = v => v.reduce((s, x) => s + x * x, 0), n = kv(d);
    const u = n => (Number.isInteger(Math.sqrt(n)) ? heltal(Math.sqrt(n)) : [R`\sqrt{${n}}`, Math.sqrt(n)]);
    const kol = v => matrix(v.map(x => [x]));
    return {
      spm: R`Bestem afstanden mellem punkterne $A = ${kol(A)}$ og $B = ${kol(B)}$.`,
      svar: u(n), forkerte: [u(kv(A.map((a, i) => a + B[i]))), heltal(d.reduce((s, x) => s + Math.abs(x), 0)), u(Math.abs(kv(B) - kv(A))), heltal(n)],
      fyld: [u(n + 1), u(n + 3), u(kv(A) + kv(B))],
      forklaring: R`Afstanden er længden af $\vec{AB} = B - A = ${kol(d)}$: $|AB| = \sqrt{${d.map(x => `${par(x)}^2`).join(" + ")}} = \sqrt{${n}}${Number.isInteger(Math.sqrt(n)) ? ` = ${Math.sqrt(n)}` : ""}$. Husk at trække koordinaterne fra hinanden, ikke lægge dem sammen.`,
    };
  },

  "afledet: kæderegel"(r) {
    const m = r.vaelg([-4, -3, -2, 2, 3, 4, 5]), k = r.tal(1, 5), n = r.ej0(-4, 5), spm = f => `Hvad er den afledte af $f(x) = ${f}$?`;
    const type = r.vaelg(["exp", "expsum", "trig", "potens", "ln", "gauss"]);
    if (type === "exp") {
      const u = (c, v, e = m) => [`${sum([c, `${v}e^{${sum([e, "x"])}}`])}`, x => c * (v ? x : 1) * Math.exp(e * x)];
      return { spm: spm(u(k, "")[0]), svar: u(k * m, ""), forkerte: [u(k, ""), u(m, "", k), u(k * m, "x"), u(-k * m, "")], fyld: [u(m, "")],
        forklaring: R`Kædereglen: gang med den afledte af eksponenten, som er $${m}$. Det giver $${k}\cdot ${par(m)}\,e^{${sum([m, "x"])}} = ${u(k * m, "")[0]}$.` };
    }
    if (type === "expsum") {
      const e = `e^{${r.tal(0, 1) ? sum([m, "x"], [n, ""]) : sum([n, ""], [m, "x"])}}`, g = x => Math.exp(m * x + n);
      const u = (c, v = "") => [sum([c, v + e]), x => c * (v ? x : 1) * g(x)];
      return { spm: spm(e), svar: u(m), forkerte: [u(1), u(1, "x"), u(m, "x"), u(m + n)].filter(([t]) => t !== "0"), fyld: [u(-m)],
        forklaring: `Den afledte af eksponenten er $${m}$, og eksponenten selv ændres ikke. Derfor er $f'(x) = ${u(m)[0]}$.` };
    }
    if (type === "trig") {
      const f = r.vaelg(["sin", "cos"]), g = f === "sin" ? "cos" : "sin", s = f === "sin" ? 1 : -1, w = Math.abs(m);
      const u = (c, f) => [sum([c, `\\${f}(${w}x)`]), x => c * Math[f](w * x)];
      return { spm: spm(u(k, f)[0]), svar: u(s * k * w, g), forkerte: [u(-s * k * w, g), u(s * k, g), u(k * w, f), u(s * w, g)],
        forklaring: `Den afledte af ${f === "sin" ? "sinus er cosinus" : "cosinus er minus sinus"}. Gang med den afledte af $${w}x$, som er $${w}$: $f'(x) = ${u(s * k * w, g)[0]}$.` };
    }
    if (type === "potens") {
      const p = r.tal(2, 5), i = sum([m, "x"], [n, ""]), g = x => m * x + n;
      const u = (c, e, v = "") => [sum([c, `${v}${e === 1 ? `(${i})` : `(${i})^{${e}}`}`]), x => c * (v ? x : 1) * g(x) ** e];
      return { spm: spm(u(1, p)[0]), svar: u(p * m, p - 1), forkerte: [u(p, p - 1), u(p * m, p - 1, "x"), u(m, p), u(p * m, p)],
        forklaring: `Den ydre funktion giver $${u(p, p - 1)[0]}$. Gang med den afledte af $${i}$, som er $${m}$: $f'(x) = ${u(p * m, p - 1)[0]}$.` };
    }
    if (type === "ln") {
      const a = r.tal(1, 6), q = `x^2 + ${a}`, N = x => x * x + a;
      return { spm: spm(R`\ln(${q})`), svar: [R`\dfrac{2x}{${q}}`, x => 2 * x / N(x)],
        forkerte: [[R`\dfrac{1}{${q}}`, x => 1 / N(x)], [R`\dfrac{1}{2x}`, x => 1 / (2 * x)], [R`\dfrac{x}{${q}}`, x => x / N(x)], [R`2x\ln(${q})`, x => 2 * x * Math.log(N(x))]],
        forklaring: R`Den ydre funktion giver $\dfrac{1}{${q}}$. Gang med den afledte af $${q}$, som er $2x$.` };
    }
    const c = r.vaelg([-3, -2, -1, 1, 2, 3]), e = `e^{${sum([c, "x^2"])}}`, G = x => Math.exp(c * x * x);
    return { spm: spm(e), svar: [sum([2 * c, `x${e}`]), x => 2 * c * x * G(x)],
      forkerte: [[e, G], [sum([2 * c, e]), x => 2 * c * G(x)], [sum([c, `x^2${e}`]), x => c * x * x * G(x)], [sum([-2 * c, `x${e}`]), x => -2 * c * x * G(x)]],
      forklaring: `Den afledte af eksponenten $${sum([c, "x^2"])}$ er $${sum([2 * c, "x"])}$. Gang den på $${e}$.` };
  },

  "afledet: produktregel"(r) {
    const n = r.tal(1, 3), m = r.vaelg([1, 1, 2, 3]), mx = sum([m, "x"]);
    const [g, dg, dm, G, DG] = r.vaelg([
      [`e^{${mx}}`, `e^{${mx}}`, m, x => Math.exp(m * x), x => Math.exp(m * x)],
      [R`\sin(${mx})`, R`\cos(${mx})`, m, x => Math.sin(m * x), x => Math.cos(m * x)],
      [R`\cos(${mx})`, R`\sin(${mx})`, -m, x => Math.cos(m * x), x => Math.sin(m * x)],
      [R`\ln(x)`, "", 1, Math.log, x => 1 / x],
    ]);
    const ln = !dg, k = [n, (n === 1 ? "" : pot("x", n - 1)) + g];
    // x^n * g'(x), hvor g' = dm * dg
    const andet = c => [c, ln ? pot("x", n - 1) : pot("x", n) + dg];
    const K = x => n * x ** (n - 1) * G(x), A = x => x ** n * DG(x);
    const dgTekst = ln ? R`\frac{1}{x}` : sum([dm, dg]), xTekst = n === 1 ? "1" : sum([n, pot("x", n - 1)]);
    return {
      spm: `Hvad er den afledte af $f(x) = ${pot("x", n)}${g}$?`,
      svar: [sum(k, andet(dm)), x => K(x) + dm * A(x)],
      forkerte: [
        [sum(k, andet(-dm)), x => K(x) - dm * A(x)],
        [ln ? sum([n, pot("x", n - 2)]).replace(/^1?x\^\{-1\}$/, R`\frac{1}{x}`) : sum([n * dm, pot("x", n - 1) + dg]), x => n * x ** (n - 1) * dm * DG(x)],
        [ln ? `${xTekst} + ${dgTekst}` : sum([n, n === 1 ? "" : pot("x", n - 1)], [dm, dg]), x => n * x ** (n - 1) + dm * DG(x)],
        ...(Math.abs(dm) > 1 ? [[sum(k, andet(Math.sign(dm))), x => K(x) + Math.sign(dm) * A(x)]] : []),
      ],
      forklaring: R`Produktreglen: aflede den første og behold den anden, plus behold den første og aflede den anden. Her er $(${pot("x", n)})' = ${xTekst}$ og $\left(${g}\right)' = ${dgTekst}$, så $f'(x) = ${sum(k, andet(dm))}$.`,
    };
  },

  "kompleks sum"(r) {
    const [a, b, c, d] = [0, 0, 0, 0].map(() => r.ej0(-5, 5)), u = (a, b) => [kompl(a, b), [a, b]];
    return {
      spm: `Givet de to komplekse tal $z_1 = ${kompl(a, b)}$ og $z_2 = ${kompl(c, d)}$. Hvad er $z_1 + z_2$?`,
      svar: u(a + c, b + d), forkerte: [u(a + c, b - d), u(a - c, b + d), u(a - c, b - d), u(a * c - b * d, a * d + b * c), u(a + b, c + d)],
      forklaring: `Læg realdelene sammen og imaginærdelene sammen: $${a} + ${par(c)} = ${a + c}$ og $${b} + ${par(d)} = ${b + d}$. Summen er $${kompl(a + c, b + d)}$.`,
    };
  },

  "kompleks produkt"(r) {
    const [a, b, c, d] = [0, 0, 0, 0].map(() => r.ej0(-4, 4)), u = (a, b) => [kompl(a, b), [a, b]];
    const x = a * c - b * d, y = a * d + b * c;
    return {
      spm: `Hvad bliver produktet $z = (${kompl(a, b)})(${kompl(c, d)})$?`,
      svar: u(x, y), forkerte: [u(a * c + b * d, y), u(x, a * d - b * c), u(a * c + b * d, a * d - b * c), u(a * c, b * d)],
      forklaring: `Gang alle led med hinanden: $${sum([a * c, ""], [a * d, "i"], [b * c, "i"], [b * d, "i^2"])}$. Da $i^2 = -1$, bliver det $${kompl(x, y)}$.`,
    };
  },

  "kompleks division"(r) {
    const c = r.tal(1, 4), d = r.ej0(-3, 3), N = c * c + d * d, u = (a, b) => [kompl(a, b), [a, b]];
    let x, y;
    if (r.tal(0, 1)) { const k = r.tal(1, 3), g = gcd(c, d); x = k * c / g; y = -k * d / g; } // reel tæller
    else { x = r.ej0(-4, 4); y = r.ej0(-4, 4); }
    const p = x * c - y * d, q = x * d + y * c; // tælleren
    if (Math.abs(p) > 20 || Math.abs(q) > 20) return null;
    const fp = (p * c - q * d) / N, fq = (p * d + q * c) / N; // glemt at konjugere
    return {
      spm: R`Skriv $z = \dfrac{${kompl(p, q)}}{${kompl(c, d)}}$ på formen $a + bi$.`,
      svar: u(x, y),
      forkerte: [u(x, -y), u(x * N, y * N), u(-x, y), ...(Number.isInteger(fp) && Number.isInteger(fq) ? [u(fp, fq)] : [])],
      fyld: [u(x * N, -y * N), u(y, x)],
      forklaring: R`Forlæng med den konjugerede $${kompl(c, -d)}$. Nævneren bliver $${c * c} + ${d * d} = ${N}$, og tælleren bliver $${q ? `(${kompl(p, q)})` : p}(${kompl(c, -d)}) = ${kompl(x * N, y * N)}$. Division med $${N}$ giver $${kompl(x, y)}$.`,
    };
  },

  "kompleks polær"(r) {
    const k = r.tal(1, 5), sx = r.vaelg([1, -1]), sy = r.vaelg([1, -1]);
    const type = r.vaelg(["akse", "diagonal", "30", "60"]);
    const W3 = R`\sqrt{3}`, i3 = c => `${c === 1 ? "" : c}${W3}`, led = (n, t) => (n < 0 ? "-" : "") + t;
    let z, R0, rT, t, hvor; // t er vinklen i enheder af pi/12
    if (type === "akse") {
      t = r.vaelg([6, 12, -6]); R0 = k + 1; rT = R0;
      z = t === 12 ? `-${R0}` : `${t < 0 ? "-" : ""}${R0}i`;
      hvor = `Tallet ligger på den ${t === 12 ? "negative reelle" : t > 0 ? "positive imaginære" : "negative imaginære"} akse i afstanden $${R0}$ fra $0$.`;
    } else {
      const ref = { diagonal: 3, 30: 2, 60: 4 }[type];
      t = sy * (sx > 0 ? ref : 12 - ref);
      const c = type === "diagonal" ? k : Math.min(k, 3), e = c === 1 ? "" : c;
      if (type === "diagonal") { R0 = c * Math.SQRT2; rT = `${e}${R`\sqrt{2}`}`; z = kompl(sx * c, sy * c); }
      else {
        R0 = 2 * c; rT = R0;
        z = type === "30" ? `${led(sx, i3(c))} ${sy < 0 ? "-" : "+"} ${e}i` : `${sx * c} ${sy < 0 ? "-" : "+"} ${i3(c)}${R`\,i`}`;
      }
      const kvadrant = sx > 0 ? (sy > 0 ? 1 : 4) : sy > 0 ? 2 : 3;
      hvor = R`Afstanden til $0$ er $r = ${rT}$. Vinklen til den reelle akse er $${vinkel(ref)}$, og tallet ligger i ${kvadrant}. kvadrant.`;
    }
    const u = (t, f = 1, tekst = rT) => polaer(R0 * f, t, tekst);
    const andre = [2, 3, 4, 6, 8, 9, 10, 12].map(v => u(v * r.vaelg([1, -1])));
    return {
      svaer: type === "akse" ? 1 : 2,
      spm: R`Skriv $z = ${z}$ på formen $re^{i\theta}$.`,
      svar: u(t), forkerte: [u(-t), u(t > 0 ? 12 - t : -12 - t), u(t > 0 ? t - 12 : t + 12)], fyld: andre,
      forklaring: R`${hvor} Derfor er $\theta = ${vinkel(t)}$ og $z = ${u(t)[0]}$.`,
    };
  },

  "kompleks kvadratrod"(r) {
    // Svarene er par: [re1, im1, re2, im2].
    const og = (a, b) => R`w = ${a} \text{ og } w = ${b}`;
    if (r.tal(0, 1)) {
      // w^2 = ±c·i, som i eksamenssættet: rødderne er ±√m(1 ± i), hvor c = 2m.
      const m = r.vaelg([1, 2, 3, 4, 5, 8]), c = 2 * m, s = r.vaelg([1, -1]), t = Math.sqrt(m);
      const T = rod(m), Ti = T === "1" ? "i" : `${T}${T.includes("sqrt") ? R`\,` : ""}i`;
      const z = (x, y) => `${x < 0 ? "-" : ""}${T} ${y < 0 ? "-" : "+"} ${Ti}`;
      const C = rod(c), Ci = `${C}${C.includes("sqrt") ? R`\,` : ""}i`;
      return {
        svaer: 2,
        spm: `Bestem samtlige løsninger til ligningen $w^2 = ${s < 0 ? "-" : ""}${c}i$.`,
        svar: [og(z(1, s), z(-1, -s)), [t, s * t, -t, -s * t]],
        forkerte: [
          [og(z(1, s), z(1, -s)), [t, s * t, t, -s * t]],
          [og(C, `-${C}`), [Math.sqrt(c), 0, -Math.sqrt(c), 0]],
          [og(Ci, `-${Ci}`), [0, Math.sqrt(c), 0, -Math.sqrt(c)]],
          [og(z(1, -s), z(-1, s)), [t, -s * t, -t, s * t]],
        ],
        forklaring: R`På polær form er $${s < 0 ? "-" : ""}${c}i = ${c}e^{${s < 0 ? "-" : ""}i\pi/2}$. Rødderne har modulus $${C}$ og vinklerne $${s < 0 ? "-" : ""}\pi/4$ og $${s < 0 ? R`3\pi/4` : R`-3\pi/4`}$. Da $${C}\cdot\frac{\sqrt{2}}{2} = ${T}$, er $w = ${z(1, s)}$ og $w = ${z(-1, -s)}$. Tjek: $(${z(1, s)})^2 = ${m} ${s < 0 ? "-" : "+"} ${c}i - ${m} = ${s < 0 ? "-" : ""}${c}i$.`,
      };
    }
    // w^2 = (p + qi)^2 med hele tal.
    const p = r.tal(1, 3), q = r.ej0(-3, 3), a = p * p - q * q, b = 2 * p * q;
    const w = (x, y) => kompl(x, y), par2 = (x, y) => [og(w(x, y), w(-x, -y)), [x, y, -x, -y]];
    return {
      svaer: 2,
      spm: `Bestem samtlige løsninger til ligningen $w^2 = ${kompl(a, b)}$.`,
      svar: par2(p, q),
      forkerte: [[og(w(p, q), w(p, -q)), [p, q, p, -q]], par2(p, -q), par2(q, p)],
      fyld: [par2(-q, p), par2(2 * p, 2 * q), [og(w(p, q), w(-p, q)), [p, q, -p, q]]],
      forklaring: R`Sæt $w = x + yi$. Så er $w^2 = x^2 - y^2 + 2xyi$, og der skal gælde $x^2 - y^2 = ${a}$ og $2xy = ${b}$. Det passer med $x = ${p}$ og $y = ${q}$: $(${w(p, q)})^2 = ${p * p} ${b < 0 ? "-" : "+"} ${Math.abs(b)}i ${q * q === 0 ? "" : `- ${q * q}`} = ${kompl(a, b)}$. Den anden løsning er $-(${w(p, q)}) = ${w(-p, -q)}$.`,
    };
  },

  "kompleks produkt, polær"(r) {
    const [a, b] = [r.tal(2, 5), r.tal(2, 5)], [s, t] = [0, 0].map(() => r.vaelg([2, 3, 4, 6, 8, 9]));
    if (s + t > 12) return null;
    // Vinklerne ganget i stedet for lagt sammen: (s/12)(t/12) pi
    const g = gcd(s * t, 144), n = s * t / g, d = 144 / g, forkert = `${n === 1 ? "" : n}${R`\pi`}${d === 1 ? "" : `/${d}`}`;
    const v = (c, w) => [c * Math.cos(w), c * Math.sin(w)], w1 = (s + t) * Math.PI / 12, w2 = s * t * Math.PI / 144;
    const u = (c, rigtig) => [`${c}e^{i${rigtig ? vinkel(s + t) : forkert}}`, v(c, rigtig ? w1 : w2)];
    return {
      spm: R`Skriv $z = \left(${a}e^{i${vinkel(s)}}\right)\cdot\left(${b}e^{i${vinkel(t)}}\right)$ på formen $re^{i\theta}$.`,
      svar: u(a * b, true), forkerte: [u(a + b, true), u(a * b, false), u(a + b, false)],
      forklaring: R`Gang længderne, og læg vinklerne sammen: $${a}\cdot ${b} = ${a * b}$ og $${vinkel(s)} + ${vinkel(t)} = ${vinkel(s + t)}$.`,
    };
  },

  "potensregler"(r) {
    const [p, q, s, t] = [0, 0, 0, 0].map(() => r.ej0(-3, 4)), m = r.vaelg([1, 1, 2, 3]);
    const ab = (x, y) => pot("a", x) + pot("b", y) || "1", u = (x, y) => [ab(x, y), [x, y]];
    const [P, Q] = [p * m, q * m], x = P - s, y = Q - t;
    return {
      spm: R`Reducer udtrykket $\dfrac{${m === 1 ? ab(p, q) : `(${ab(p, q)})^{${m}}`}}{${ab(s, t)}}$.`,
      svar: u(x, y),
      forkerte: [u(P + s, Q + t), u(x, Q + t), u(P + s, y), ...(m > 1 ? [u(p + m - s, q + m - t)] : [])], fyld: [u(-x, -y), u(x + 1, y)],
      forklaring: `${m > 1 ? `Tælleren er $${ab(P, Q)}$, da eksponenterne ganges med $${m}$. ` : ""}Træk eksponenterne fra hinanden: $${P} - ${par(s)} = ${x}$ for $a$ og $${Q} - ${par(t)} = ${y}$ for $b$.`,
    };
  },

  "logaritmeregler"(r) {
    const b = r.vaelg([2, 3, 5, 10, "e"]), m = r.vaelg([2, 3, 5, 7].filter(p => p !== b)), n = r.tal(2, 3);
    const grund = b === "e" ? Math.E : b, L = x => Math.log(x) / Math.log(grund);
    const log = x => (b === "e" ? R`\ln(${x})` : R`\log_{${b}}(${x})`);
    const gentag = (x, n) => Array(n).fill(x).join(R`\cdot `), spm = i => `Skriv $${log(i)}$ på en simplere måde.`;
    const plus = (k, x) => [`${k} + ${log(x)}`, k + L(x)], minus = (k, x) => [`${k} - ${log(x)}`, k - L(x)], gg = (k, x) => [`${k}${log(x)}`, k * L(x)];
    const type = r.vaelg(["produkt", "potens", "brøk"]);
    if (type === "potens") return {
      spm: spm(gentag(m, n)), svar: gg(n, m), forkerte: [heltal(n), gg(m, n), [log(m), L(m)], [log(m * n), L(m * n)]],
      forklaring: R`$${gentag(m, n)} = ${m}^{${n}}$, og eksponenten kan sættes foran: $${log(`${m}^{${n}}`)} = ${gg(n, m)[0]}$.`,
    };
    const produkt = type === "produkt", [op, fejl] = produkt ? [plus, minus] : [minus, plus];
    return {
      spm: produkt ? spm(`${gentag(b, n)}${R`\cdot `}${m}`) : R`Skriv $${b === "e" ? R`\ln` : R`\log_{${b}}`}\left(\frac{${b === "e" ? `e^{${n}}` : b ** n}}{${m}}\right)$ på en simplere måde.`,
      svar: op(n, m), forkerte: [fejl(n, m), gg(n, m), op(m, n)], fyld: [op(n + 1, m)],
      forklaring: R`${produkt ? "Et produkt deles op i en sum" : "En brøk deles op i en differens"}: $${log(`${b}^{${n}}`)} ${produkt ? "+" : "-"} ${log(m)} = ${op(n, m)[0]}$.`,
    };
  },

  "trekant"(r) {
    let a, c;
    if (r.tal(0, 1)) {
      const t = r.vaelg([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17]]), k = t[2] === 5 ? r.tal(1, 3) : 1;
      a = t[0] * k; c = t[2] * k;
    } else { a = r.tal(1, 6); c = a + r.tal(1, 4); }
    // Svarmulighederne vises som uforkortet √n, så svaret ikke kan genkendes på formen A√B.
    const n = c * c - a * a, h = Math.sqrt(n), hel = Number.isInteger(h);
    const u = n => (Number.isInteger(Math.sqrt(n)) ? heltal(Math.sqrt(n)) : [R`\sqrt{${n}}`, Math.sqrt(n)]);
    const hTekst = hel ? `${h}` : rod(n) === R`\sqrt{${n}}` ? R`\sqrt{${n}}` : R`\sqrt{${n}} = ${rod(n)}`;
    return {
      spm: "Bestem højden $h$ i denne trekant.", trekant: { a, c },
      svar: u(n), forkerte: [heltal(c - a), u(a * a + c * c), ...(hel ? [heltal(h + r.vaelg([1, 2])), heltal(h - 1)] : [heltal(n), u(n + 2)])],
      fyld: [heltal(a + c), heltal(c)],
      forklaring: R`Pythagoras: $h^2 = c^2 - a^2 = ${c * c} - ${a * a} = ${n}$, så $h = ${hTekst}$. Hypotenusen $c$ er den længste side, så der skal trækkes fra.`,
    };
  },
  "trekant: sinus"(r) {
    const v = r.vaelg([20, 25, 30, 35, 40, 50, 55, 60, 65, 70]), c = r.tal(3, 9), a = r.tal(3, 9), rad = v * Math.PI / 180;
    if (a === c || c * Math.cos(rad) > a - 1) return null; // Højden skal ramme grundlinjen.
    const u = (k, f, F) => [R`${k}\cdot ${F}(${v}^\circ)`, k * f(rad)], S = R`\sin`, C = R`\cos`, T = R`\tan`;
    return {
      spm: "Bestem højden $h$ i trekanten nedenfor.", trekant: { a, c, v },
      svar: u(c, Math.sin, S), forkerte: [u(a, Math.sin, S), u(c, Math.cos, C), u(a, Math.cos, C)],
      fyld: [u(c, Math.tan, T), u(a, Math.tan, T)],
      forklaring: R`Højden deler trekanten, så der opstår en retvinklet trekant med hypotenusen $c = ${c}$ og vinklen $\theta = ${v}^\circ$. Højden er den modstående katete, så $\sin\theta = \frac{h}{c}$ og $h = ${c}\cdot\sin(${v}^\circ)$. Grundlinjen $a$ skal ikke bruges.`,
    };
  },

  "grænseværdi: indsæt"(r) {
    const c = r.tal(-4, 5), type = r.vaelg(["produkt", "nul", "nul", "konjugat", "broek"]);
    const spm = (c, f) => R`Bestem værdien af $\displaystyle\lim_{x\to ${c}}${f}$.`;
    const ikke = R`Det er ikke $\frac{0}{0}$, så man må hverken forkorte eller bruge L’Hôpital.`;
    if (type === "produkt") {
      const p = r.ej0(-5, 5), q = r.ej0(-5, 5), s = (c + p) * (c + q);
      if (p === q) return null;
      return { spm: spm(c, R`\left(${faktorer(-p, -q)}\right)`), svar: heltal(s),
        forkerte: [heltal(-s), heltal(2 * c + p + q), heltal((c - p) * (c - q)), heltal(c * c + p * q)], fyld: naboer(s),
        forklaring: R`Indsæt $x = ${c}$: $(${c} ${p < 0 ? "-" : "+"} ${Math.abs(p)})(${c} ${q < 0 ? "-" : "+"} ${Math.abs(q)}) = ${c + p}\cdot ${par(c + q)} = ${s}$.` };
    }
    if (c === 0 && type !== "broek") return null;
    if (type === "nul") { // ligner en 0/0-opgave, men nævneren bliver ikke 0
      const k = r.tal(1, 3), m = r.vaelg([c * c, c * c, r.tal(1, 6)]);
      return { svaer: 2, spm: spm(c, R`\frac{${sum([k, "x"], [-k * c, ""])}}{x^2 + ${m}}`), svar: heltal(0),
        forkerte: [broekvaerdi(k, 2 * c), broekvaerdi(-k, 2 * c), UENDELIG, broekvaerdi(k, c * c + m)], fyld: [heltal(1)],
        forklaring: R`Indsæt $x = ${c}$: tælleren bliver $0$, og nævneren bliver $${c * c} + ${m} = ${c * c + m}$, så grænseværdien er $0$. ${ikke}` };
    }
    if (type === "konjugat") return { svaer: 2, spm: spm(c, R`\frac{x^2 - ${c * c}}{${sum([1, "x"], [c, ""])}}`), svar: heltal(0),
      forkerte: [heltal(2 * c), heltal(-2 * c), heltal(c), UENDELIG],
      forklaring: R`Indsæt $x = ${c}$: tælleren bliver $0$, og nævneren bliver $${2 * c}$, så grænseværdien er $0$. ${ikke}` };
    const m = r.ej0(-5, 8), n = r.ej0(-5, 5), T = c * c + m, N = c + n;
    if (N === 0 || T === 0 || T % N) return null;
    return { spm: spm(c, R`\frac{${sum([1, "x^2"], [m, ""])}}{${sum([1, "x"], [n, ""])}}`), svar: heltal(T / N),
      forkerte: [heltal(2 * c), heltal(-T / N), UENDELIG, broekvaerdi(m, n)], fyld: naboer(T / N),
      forklaring: R`Indsæt $x = ${c}$: $\frac{${T}}{${N}} = ${T / N}$. Nævneren er ikke $0$, så man er færdig. L’Hôpital må kun bruges ved $\frac{0}{0}$ og $\frac{\infty}{\infty}$.` };
  },

  "grænseværdi: 0/0"(r) {
    const c = r.ej0(-5, 5), type = r.vaelg(["lin", "kvadrat", "trinom"]), f = faktor(c);
    const spm = (t, n) => R`Bestem værdien af $\displaystyle\lim_{x\to ${c}}\frac{${t}}{${n}}$.`, NN = R`Indsættelse giver $\frac{0}{0}$. Faktoriser: `;
    const x2 = `x^2 - ${c * c}`, xc = sum([1, "x"], [-c, ""]), xp = sum([1, "x"], [c, ""]);
    if (type === "lin") {
      const k = r.tal(1, 6);
      return { spm: spm(sum([k, "x"], [-k * c, ""]), x2), svar: broekvaerdi(k, 2 * c),
        forkerte: [heltal(0), broekvaerdi(-k, 2 * c), broekvaerdi(k, c), UENDELIG], fyld: [broekvaerdi(2 * c, k)],
        forklaring: R`${NN}$\frac{${k === 1 ? xc : k + f}}{${f}(${xp})} = \frac{${k}}{${xp}}$, som går mod $${broek(k, 2 * c)}$.` };
    }
    if (type === "kvadrat") {
      const k = r.vaelg([1, 1, 2, 3]);
      return { spm: spm(x2, sum([k, "x"], [-k * c, ""])), svar: broekvaerdi(2 * c, k),
        forkerte: [heltal(0), heltal(c), broekvaerdi(-2 * c, k), UENDELIG],
        forklaring: R`${NN}$\frac{${f}(${xp})}{${k === 1 ? xc : k + f}} = ${k === 1 ? xp : R`\frac{${xp}}{${k}}`}$, som går mod $${broek(2 * c, k)}$.` };
    }
    const q = r.ej0(-5, 5);
    if (q === c || q === -c) return null;
    return { spm: spm(sum([1, "x^2"], [-c - q, "x"], [c * q, ""]), xc), svar: heltal(c - q),
      forkerte: [heltal(0), heltal(c + q), heltal(q - c), UENDELIG],
      forklaring: R`${NN}$\frac{${f}${faktor(q)}}{${xc}} = ${sum([1, "x"], [-q, ""])}$, som går mod $${c - q}$.` };
  },

  "grænseværdi: uendelig"(r) {
    const type = r.vaelg(["samme", "samme", "samme", "lav", "hoej"]), n = r.tal(1, 3);
    const gT = type === "lav" ? n : type === "hoej" ? n + 1 : n, gN = type === "lav" ? n + 1 : n;
    const pol = (g, k) => [[k, g], ...(g > 1 ? [[r.ej0(-5, 5), g - 1]] : []), [r.ej0(-7, 7), 0]];
    const a = type === "hoej" ? r.tal(1, 6) : r.ej0(-6, 8), b = r.tal(1, 4), T = pol(gT, a), N = pol(gN, b);
    const skriv = p => sum(...p.map(([k, e]) => [k, pot("x", e)])), K = p => p[p.length - 1][0];
    const top = R`\frac{${sum([a, pot("x", gT)])}}{${sum([b, pot("x", gN)])}}`;
    return {
      spm: R`Bestem værdien af $\displaystyle\lim_{x\to\infty}\frac{${skriv(r.bland(T))}}{${skriv(r.bland(N))}}$.`,
      svar: type === "samme" ? broekvaerdi(a, b) : type === "lav" ? heltal(0) : UENDELIG,
      forkerte: [broekvaerdi(a, b), broekvaerdi(K(T), K(N)), heltal(0), UENDELIG], fyld: [broekvaerdi(-a, b), broekvaerdi(b, a)],
      forklaring: R`Kun de højeste potenser tæller, uanset rækkefølgen af leddene: $${top}$. ` + (
        type === "samme" ? R`Tæller og nævner har samme grad, så grænseværdien er $${broek(a, b)}$.`
        : type === "lav" ? "Nævneren har højest grad, så grænseværdien er $0$."
        : R`Tælleren har højest grad, og fortegnet er positivt, så brøken går mod $\infty$.`),
    };
  },

  "ubestemt integral"(r) {
    const spm = f => R`Hvad er det ubestemte integral $\displaystyle\int ${f}\,dx$?`, C = ([t, v]) => [`${t} + C`, v];
    const ud = o => ({ svaer: 2, ...o, svar: C(o.svar), forkerte: o.forkerte.map(C) });
    const type = r.vaelg(["trig", "exp", "xtrig", "xexp", "potens", "ln"]);
    const trig = f => ({ sin: ["cos", -1], cos: ["sin", 1] })[f];
    if (type === "trig" || type === "xtrig") { // sin(mx) eller x sin(mx^2)
      const f = r.vaelg(["sin", "cos"]), [g, s] = trig(f), x2 = type === "xtrig", m = r.tal(x2 ? 1 : 2, x2 ? 3 : 6), d = x2 ? 2 * m : m;
      const i = sum([m, x2 ? "x^2" : "x"]), I = x => m * (x2 ? x * x : x);
      const u = (n, d, v = "") => [foran(n, d, `${v}\\${g}(${i})`), x => n / d * (v ? x : 1) * Math[g](I(x))];
      return ud({ svaer: x2 ? 2 : 1, spm: spm(`${x2 ? "x" : ""}\\${f}(${i})`), svar: u(s, d),
        forkerte: [u(-s, d), u(s * d, 1), u(s, 1), ...(x2 ? [u(s, d, "x")] : [])],
        forklaring: R`Sæt $u = ${i}$, så $${x2 ? R`x\,dx` : "dx"} = \frac{1}{${d}}du$. ${f === "sin" ? "Stamfunktionen til sinus er minus cosinus" : "Stamfunktionen til cosinus er sinus"}, så resultatet er $${u(s, d)[0]} + C$.` });
    }
    if (type === "exp") {
      const m = r.vaelg([-5, -4, -3, -2, 2, 3, 4, 5]), n = r.tal(-3, 3), i = sum([m, "x"], [n, ""]), E = x => Math.exp(m * x + n);
      const u = (n, d, v = "") => [foran(n, d, `${v}e^{${i}}`), x => n / d * (v ? x : 1) * E(x)];
      return ud({ svaer: 1, spm: spm(`e^{${i}}`), svar: u(1, m), forkerte: [u(m, 1), u(1, 1), u(-1, m), u(1, m, "x")],
        forklaring: R`Sæt $u = ${i}$, så $dx = ${broek(1, m)}\,du$. Kontrol: når $${u(1, m)[0]}$ afledes, ganges der med $${m}$, og det giver $e^{${i}}$.` });
    }
    if (type === "xexp") {
      const n = r.tal(2, 4), e = `e^{${pot("x", n)}}`, x1 = pot("x", n - 1), E = x => Math.exp(x ** n);
      return ud({ spm: spm(x1 + e), svar: [foran(1, n, e), x => E(x) / n],
        forkerte: [[e, E], [foran(n, 1, e), x => n * E(x)], [foran(1, n, pot("x", n) + e), x => x ** n * E(x) / n]],
        forklaring: R`Sæt $u = ${pot("x", n)}$, så $${x1}\,dx = \frac{1}{${n}}du$. Kontrol: $\frac{1}{${n}}${e}\cdot ${n}${x1} = ${x1}${e}$.` });
    }
    const k = r.tal(1, 6), i = `x^2 + ${k}`, I = x => x * x + k;
    if (type === "ln") return ud({ spm: spm(R`\frac{2x}{${i}}`), svar: [R`\ln(${i})`, x => Math.log(I(x))],
      forkerte: [[R`\frac{1}{${i}}`, x => 1 / I(x)], [R`2\ln(${i})`, x => 2 * Math.log(I(x))], [R`x^2\ln(${i})`, x => x * x * Math.log(I(x))]],
      forklaring: R`Sæt $u = ${i}$, så $2x\,dx = du$. Så er integralet $\int\frac{1}{u}\,du = \ln(u)$.` });
    const n = r.tal(2, 4), u = (a, d, e, v = "") => [foran(a, d, `${v}(${i})${e === 1 ? "" : `^{${e}}`}`), x => a / d * (v ? x * x : 1) * I(x) ** e];
    return ud({ spm: spm(`2x(${i})^{${n}}`), svar: u(1, n + 1, n + 1), forkerte: [u(1, 1, n + 1), u(1, n + 1, n + 1, "x^2"), u(n, 1, n - 1)],
      forklaring: R`Sæt $u = ${i}$, så $2x\,dx = du$. Så er integralet $\int u^{${n}}\,du = \frac{1}{${n + 1}}u^{${n + 1}}$.` });
  },

  "bestemt integral"(r) {
    const a = r.vaelg([0, 0, 0, 1, -1]), b = a + r.tal(1, 2), kv = r.tal(0, 2) === 0, p = r.tal(kv ? 0 : -3, 3), q = r.ej0(-3, 3);
    const e = kv ? 2 : 1, d = e + 1; // f = p + q x^e,  F = p x + q/(e+1) x^(e+1). Der regnes i brøker med nævner d.
    const F = x => p * x * d + q * x ** d, f = x => p + q * x ** e, v = F(b) - F(a);
    if (b === 0) return null;
    const led = [[p, ""], [q, pot("x", e)]], i = sum(...r.bland(led)), stam = `${p ? sum([p, "x"]) : ""}`;
    const qdel = foran(q, d, pot("x", d));
    const S = !stam ? qdel : qdel.startsWith("-") ? `${stam} - ${qdel.slice(1)}` : `${stam} + ${qdel}`;
    return {
      spm: R`Hvad er værdien af $\displaystyle\int_{${a}}^{${b}} ${p ? `(${i})` : i}\,dx$?`,
      svar: broekvaerdi(v, d),
      forkerte: [heltal(f(b) - f(a)), heltal(f(b)), broekvaerdi(-v, d), ...(a ? [broekvaerdi(F(b) + F(a), d)] : [heltal(p * b + q * b ** d)])],
      fyld: [broekvaerdi(v + d, d), broekvaerdi(v - d, d), broekvaerdi(v + 2 * d, d)],
      forklaring: R`Stamfunktionen er $${S}$. Indsæt grænserne: $${broek(F(b), d)} - ${F(a) < 0 ? R`\left(${broek(F(a), d)}\right)` : broek(F(a), d)} = ${broek(v, d)}$.`,
    };
  },

  "integral af 1/x"(r) {
    const a = r.vaelg([1, 1, 2, 3]), b = a + r.tal(1, 4), k = r.vaelg([1, 1, 2, 3]), g = gcd(a, b);
    const u = (k, n, d = 1) => {
      const h = gcd(n, d);
      return [sum([k, d / h === 1 ? R`\ln(${n / h})` : R`\ln\left(\frac{${n / h}}{${d / h}}\right)`]), k * Math.log(n / d)];
    };
    const f1 = k === 1 ? "" : k;
    return {
      spm: R`Bestem værdien af $\displaystyle\int_{${a}}^{${b}} \frac{${k}}{x}\,dx$.`,
      svar: u(k, b, a),
      forkerte: [u(-k, b, a), u(k, b - a), u(k, b * a), ...(k > 1 ? [u(1, b, a)] : []), ...(a > 1 ? [u(k, b)] : [])],
      fyld: [u(k, b + 1), broekvaerdi(k * (b - a), a * b)],
      forklaring: R`Stamfunktionen er $${f1}\ln(x)$, så integralet er $${f1}\ln(${b}) - ${f1}\ln(${a}) = ${u(k, b, a)[0]}$. ` +
        (a === 1 ? R`Husk, at $\ln(1) = 0$.` : R`Husk, at $\ln(${b}) - \ln(${a}) = \ln\left(\frac{${b}}{${a}}\right)$.`),
    };
  },

  "simpel differentialligning"(r) {
    const k = r.ej0(-5, 5), y0 = r.ej0(-4, 5), type = r.vaelg(["konstant", "x", "y"]), y = ([t, v]) => [`y = ${t}`, v];
    const spm = h => R`Hvad er løsningen til $\dfrac{dy}{dx} = ${h}$ med begyndelsesbetingelsen $y(0) = ${y0}$?`;
    if (type === "y") {
      const u = (c, k, d = 0) => y([sum([c, `e^{${sum([k, "x"])}}`], [d, ""]), x => c * Math.exp(k * x) + d]);
      return { spm: spm(sum([k, "y"])), svar: u(y0, k), forkerte: [u(y0, -k), u(1, k, y0), u(k, y0), u(1, k)], fyld: [u(-y0, k)],
        forklaring: `Ligningen $y' = ky$ har løsningen $y = Ae^{kx}$. Her er $k = ${k}$, og begyndelsesbetingelsen giver $A = ${y0}$.` };
    }
    if (type === "x") {
      const c = 2 * k, u = (a, e, d) => y([sum([a, pot("x", e)], [d, ""]), x => a * x ** e + d]);
      return { spm: spm(sum([c, "x"])), svar: u(k, 2, y0), forkerte: [u(c, 2, y0), u(k, 2, 0), u(c, 1, y0), u(k, 2, -y0)],
        forklaring: `Integrer begge sider: $y = ${sum([k, "x^2"])} + C$. Begyndelsesbetingelsen giver $C = ${y0}$.` };
    }
    const u = (a, d) => y([sum([a, "x"], [d, ""]), x => a * x + d]);
    return { spm: spm(k), svar: u(k, y0), forkerte: [u(y0, k), u(0, k), u(k, 0), u(0, y0), u(-k, y0)],
      forklaring: `Integrer begge sider: $y = ${sum([k, "x"])} + C$. Begyndelsesbetingelsen giver $C = ${y0}$.` };
  },

  "generel løsning"(r) {
    const [n, d] = r.vaelg([[r.ej0(-9, 9), 1], [r.ej0(-9, 9), 1], [r.vaelg([-1, 1]), r.tal(2, 5)]]), k = n / d;
    const ex = s => (d === 1 ? sum([s * n, "x"]) : `${s * n < 0 ? "-" : ""}x/${d}`);
    const u = (s, B) => [`y = Ae^{${ex(s)}}${B ? " + B" : ""}`, x => 1.1 * Math.exp(s * k * x) + (B ? 0.6 : 0)];
    return {
      spm: R`Hvad er den generelle løsning til $\dfrac{dy}{dx} = ${foran(n, d, "y")}$?`,
      svar: u(1), forkerte: [u(-1), u(1, true), u(-1, true)],
      forklaring: `Ligningen $y' = ky$ har løsningen $y = Ae^{kx}$, så her er den $${u(1)[0]}$. Der må ikke lægges en ekstra konstant til, for så passer højresiden ikke.`,
    };
  },

  // De sidste fire er ikke med i prøvesættet, men har været brugt ved tidligere eksamener.

  "omskriv"(r) {
    const a = r.tal(1, 5), k = r.tal(2, 6), s = r.vaelg([1, -1]);
    const xp = sum([1, "x"], [s * a, ""]), xm = sum([1, "x"], [-s * a, ""]), kv = `x^2 - ${a * a}`;
    const spm = f => R`Hvad kan funktionen $f(x) = ${f}$ omskrives til?`, u = (t, f) => [t, f];
    const P = x => x + s * a, M = x => x - s * a, ikke = R`Det gælder for $x \neq \pm ${a}$.`;
    const kvadrat = `3. kvadratsætning: $${kv} = (${xp})(${xm})$`;
    const type = r.vaelg(["kvadrat", "kvadrat", "deling", "trinom"]);
    if (type === "kvadrat") { // k(x+a)^2 / (x^2 - a^2)
      return {
        svaer: 2, spm: spm(R`\dfrac{${k}(${xp})^2}{${kv}}`),
        svar: u(R`\dfrac{${k}(${xp})}{${xm}}`, x => k * P(x) / M(x)),
        forkerte: [u(R`\dfrac{${k}(${xm})}{${xp}}`, x => k * M(x) / P(x)), u(R`\dfrac{${xp}}{${xm}}`, x => P(x) / M(x)), u(`${k}`, () => k),
          u(R`\dfrac{${k}(${xp})^2}{${xm}}`, x => k * P(x) ** 2 / M(x)), u(`${k}(${xp})`, x => k * P(x))],
        forklaring: R`Faktoriser nævneren med ${kvadrat}. Så går én faktor $(${xp})$ ud: $\dfrac{${k}(${xp})(${xp})}{(${xp})(${xm})} = \dfrac{${k}(${xp})}{${xm}}$. ${ikke}`,
      };
    }
    if (type === "deling") { // (x^2 - a^2) / (k(x - a))
      return {
        spm: spm(R`\dfrac{${kv}}{${k}(${xm})}`),
        svar: u(R`\dfrac{${xp}}{${k}}`, x => P(x) / k),
        forkerte: [u(R`\dfrac{${xm}}{${k}}`, x => M(x) / k), u(xp, P), u(R`\dfrac{x}{${k}}`, x => x / k), u(`${k}(${xp})`, x => k * P(x))],
        forklaring: R`Faktoriser tælleren med ${kvadrat}. Så går $(${xm})$ ud, og tilbage står $\dfrac{${xp}}{${k}}$. ${ikke}`,
      };
    }
    const b = r.ej0(-5, 5); // (x + a)(x + b) / (x + a), skrevet ud i tælleren
    if (b === s * a || b === -s * a) return null;
    const xb = sum([1, "x"], [b, ""]), xmb = sum([1, "x"], [-b, ""]);
    return {
      spm: spm(R`\dfrac{${sum([1, "x^2"], [s * a + b, "x"], [s * a * b, ""])}}{${xp}}`),
      svar: u(xb, x => x + b),
      forkerte: [u(xmb, x => x - b), u(xm, M), u(sum([1, "x"], [s * a + b, ""]), x => x + s * a + b), u(sum([1, "x"], [s * a * b, ""]), x => x + s * a * b)],
      forklaring: R`Faktoriser tælleren: to tal med produktet $${s * a * b}$ og summen $${s * a + b}$ er $${s * a}$ og $${b}$, så tælleren er $(${xp})(${xb})$. Så går $(${xp})$ ud, og tilbage står $${xb}$. Det gælder for $x \neq ${-s * a}$.`,
    };
  },

  "vinkel"(r) {
    const u = t => [vinkel(t), [Math.cos(t * Math.PI / 12), Math.sin(t * Math.PI / 12)]], k = r.tal(1, 4);
    if (r.tal(0, 1)) { // vektorens egen vinkel
      const ref = r.vaelg([2, 3, 4]), sx = r.vaelg([1, -1]), sy = r.vaelg([1, -1]), t = sy * (sx > 0 ? ref : 12 - ref);
      const W = R`\sqrt{3}`, [x, y] = { 2: [W, ""], 3: ["", ""], 4: ["", W] }[ref];
      const tanv = { 2: R`\frac{1}{\sqrt{3}}`, 3: "1", 4: W }[ref], kvadrant = sx > 0 ? (sy > 0 ? 1 : 4) : sy > 0 ? 2 : 3;
      return {
        svaer: 2,
        spm: R`Hvilken vinkel danner vektoren $\vec{a} = ${sum([sx * k, x + R`\vec{i}`], [sy * k, y + R`\vec{j}`])}$ med den positive $x$-akse? Vinklen regnes positiv mod uret.`,
        svar: u(t), forkerte: [u(-t), u(t > 0 ? 12 - t : -12 - t), u(t > 0 ? t - 12 : t + 12)],
        fyld: [2, 3, 4].filter(v => v !== ref).map(v => u(sy * (sx > 0 ? v : 12 - v))),
        forklaring: R`Uden fortegn er $\tan(v) = ${tanv}$, så vinklen til $x$-aksen er $${vinkel(ref)}$. Vektoren peger ind i ${kvadrant}. kvadrant, så vinklen er $${vinkel(t)}$.`,
      };
    }
    let a, b, t;
    if (r.tal(0, 1)) { // i planen: drej a, så vinklen bliver 45, 90 eller 135 grader
      const [x, y] = [r.tal(-3, 3), r.tal(-3, 3)], s = r.vaelg([1, -1]);
      if (!x && !y) return null;
      t = r.vaelg([3, 6, 9]);
      const [c, d] = { 3: [1, s], 6: [0, s], 9: [-1, s] }[t];
      a = [x, y, 0]; b = [c * x - d * y, d * x + c * y, 0];
    } else { // i rummet: to vektorer med én fælles koordinat giver 60 eller 120 grader
      const s = [0, 0, 0, 0].map(() => r.vaelg([1, -1])), akser = r.bland([0, 1, 2]), m = r.tal(1, 3), n = r.tal(1, 3);
      a = [0, 0, 0]; b = [0, 0, 0];
      a[akser[0]] = s[0] * m; a[akser[1]] = s[1] * m; b[akser[0]] = s[2] * n; b[akser[2]] = s[3] * n;
      t = s[0] === s[2] ? 4 : 8;
    }
    b = b.map(v => v + 0);
    const prik = a.reduce((s, v, i) => s + v * b[i], 0), kv = v => v.reduce((s, x) => s + x * x, 0);
    const cos = { 3: R`\frac{\sqrt{2}}{2}`, 4: R`\frac{1}{2}`, 6: "0", 8: R`-\frac{1}{2}`, 9: R`-\frac{\sqrt{2}}{2}` }[t];
    return {
      svaer: 2,
      spm: R`Hvad er vinklen mellem vektorerne $\vec{a} = ${vektor(a)}$ og $\vec{b} = ${vektor(b)}$?`,
      svar: u(t), forkerte: t === 6 ? [u(3), u(4), u(9), u(12)] : [u(12 - t), u(6), u(t === 3 || t === 9 ? 4 : 3), u(t === 3 || t === 9 ? 8 : 9)],
      fyld: [u(2)],
      forklaring: R`$\vec{a}\cdot\vec{b} = ${prik}$, $|\vec{a}| = ${rod(kv(a))}$ og $|\vec{b}| = ${rod(kv(b))}$. Derfor er $\cos(v) = \frac{\vec{a}\cdot\vec{b}}{|\vec{a}||\vec{b}|} = ${cos}$, så $v = ${vinkel(t)}$.` +
        (t === 6 ? " Når prikproduktet er $0$, står vektorerne altid vinkelret på hinanden." : ""),
    };
  },

  "uegentligt integral"(r) {
    const DIV = ord("Integralet er divergent", Infinity), k = r.tal(1, 6), type = r.vaelg(["potens", "potens", "exp", "rod", "divergent"]);
    const spm = (a, b, f) => R`Bestem værdien af $\displaystyle\int_{${a}}^{${b}} ${f}\,dx$.`, INF = R`\infty`;
    if (type === "potens") { // k / x^n fra a til uendelig
      const a = r.tal(1, 4), n = r.tal(2, 4), N = (n - 1) * a ** (n - 1);
      if (N > 32) return null;
      const h = gcd(k, n - 1), F = R`-\frac{${k / h}}{${sum([(n - 1) / h, pot("x", n - 1)])}}`;
      return { svaer: 2, spm: spm(a, INF, R`\frac{${k}}{x^{${n}}}`), svar: broekvaerdi(k, N),
        forkerte: [DIV, broekvaerdi(-k, N), broekvaerdi(k, a ** n), broekvaerdi(k * (n - 1), a ** (n - 1)), broekvaerdi(k, (n + 1) * a ** (n + 1))], fyld: [heltal(0), heltal(k + 1)],
        forklaring: R`Stamfunktionen er $${F}$, som går mod $0$ for $x\to\infty$. Integralet er derfor $0 - \left(-${broek(k, N)}\right) = ${broek(k, N)}$.` };
    }
    if (type === "exp") { // k e^(-mx) fra 0 til uendelig
      const m = r.tal(1, 5), e = `e^{${sum([-m, "x"])}}`;
      return { svaer: 2, spm: spm(0, INF, sum([k, e])), svar: broekvaerdi(k, m),
        forkerte: [DIV, broekvaerdi(-k, m), heltal(k * m), heltal(0)], fyld: [heltal(k), heltal(k + m)],
        forklaring: R`Stamfunktionen er $${foran(-k, m, e)}$, som går mod $0$ for $x\to\infty$ og er $${broek(-k, m)}$ i $x = 0$. Integralet er $0 - \left(${broek(-k, m)}\right) = ${broek(k, m)}$.` };
    }
    if (type === "rod") { // k / sqrt(x) fra 0 til b
      const q = r.tal(1, 4), b = q * q;
      return { svaer: 2, spm: spm(0, b, R`\frac{${k}}{\sqrt{x}}`), svar: heltal(2 * k * q),
        forkerte: [DIV, heltal(k * q), broekvaerdi(k, q), broekvaerdi(k, 2 * q)], fyld: naboer(2 * k * q),
        forklaring: R`Funktionen går mod $\infty$ for $x\to 0$, men stamfunktionen $${2 * k}\sqrt{x}$ går mod $0$. Integralet er $${2 * k}\sqrt{${b}} - 0 = ${2 * k * q}$.` };
    }
    const a = r.tal(1, 5), rodform = r.tal(0, 1);
    return { svaer: 2, spm: spm(a, INF, rodform ? R`\frac{${k}}{\sqrt{x}}` : R`\frac{${k}}{x}`), svar: DIV,
      forkerte: [heltal(0), heltal(k), broekvaerdi(k, a), rodform ? [rod(4 * k * k * a), 2 * k * Math.sqrt(a)] : [sum([k, R`\ln(${a + 1})`]), k * Math.log(a + 1)]],
      fyld: [heltal(1), heltal(k + 1)],
      forklaring: R`Stamfunktionen er $${rodform ? R`${2 * k}\sqrt{x}` : sum([k, R`\ln(x)`])}$, som går mod $\infty$ for $x\to\infty$. Integralet er derfor divergent. Husk, at $\int_1^{\infty}\frac{1}{x^p}\,dx$ kun er konvergent for $p > 1$.` };
  },

  "dæmpning"(r) {
    const slags = ["Overdæmpet", "Kritisk dæmpet", "Underdæmpet", "Ikke dæmpet"].map((t, i) => ord(t, i));
    const nr = r.tal(0, 3), m = r.tal(1, 2);
    let a = m, b, c;
    if (nr === 0) { const p = r.tal(1, 4), q = p + r.tal(1, 3); b = m * (p + q); c = m * p * q; }
    else if (nr === 1) { const p = r.tal(1, 5); b = 2 * m * p; c = m * p * p; }
    else if (nr === 2) { b = r.tal(1, 5); c = r.tal(1, 12); if (b * b >= 4 * a * c) return null; }
    else { b = 0; c = r.tal(1, 16); }
    const D = b * b - 4 * a * c;
    return {
      spm: `Et svingende system er beskrevet ved $${sum([a, "x''"], [b, "x'"], [c, "x"])} = 0$. Hvordan er systemet dæmpet?`,
      svar: slags[nr], forkerte: slags.filter((_, i) => i !== nr),
      forklaring: nr === 3
        ? "Der er ikke noget led med $x'$, så der er ingen dæmpning. Systemet svinger videre med samme amplitude."
        : R`Regn diskriminanten: $D = ${b}^2 - 4\cdot ${a}\cdot ${c} = ${D}$. ` + [
          "$D > 0$ giver to reelle rødder, så systemet er overdæmpet og svinger ikke.",
          "$D = 0$ giver én dobbeltrod, så systemet er kritisk dæmpet.",
          "$D < 0$ giver komplekse rødder, så systemet svinger med aftagende amplitude. Det er underdæmpet."][nr],
    };
  },
};

// ---------- Fra frø til færdig opgave ----------

const PROEVER = [0.37, 0.83, 1.29];
const vaerdier = v => (typeof v === "function" ? PROEVER.map(v) : [v].flat());
const ens = (a, b) => a.length === b.length && a.every((x, i) => x === b[i] || Math.abs(x - b[i]) < 1e-9 * (1 + Math.abs(x)));

/** Laver en opgave af den givne type. Samme frø giver altid samme opgave, og id'et er fx "krydsprodukt~48213". */
export function lavOpgave(type, froe) {
  const r = terning(froe);
  for (let forsoeg = 0; forsoeg < 500; forsoeg++) {
    const o = SKABELONER[type](r);
    if (!o) continue;
    const valgt = [o.svar];
    for (const m of [...r.bland(o.forkerte), ...r.bland(o.fyld ?? [])]) {
      const v = vaerdier(m[1]);
      if (valgt.length < 4 && !valgt.some(([t, w]) => t === m[0] || ens(vaerdier(w), v))) valgt.push(m);
    }
    if (valgt.length < 4) continue;
    return {
      id: `${type}~${froe}`, type, emne: Object.keys(EMNER).find(e => EMNER[e].includes(type)), svaerhed: o.svaer ?? 1,
      ...(o.graf && { graf: o.graf }), ...(o.trekant && { trekant: o.trekant }),
      spoergsmaal: o.spm, muligheder: valgt.map(([t, , erOrd]) => (erOrd ? t : `$${t}$`)), korrekt: 0, forklaring: o.forklaring,
    };
  }
  throw new Error(`Skabelonen "${type}" kunne ikke lave en opgave med frø ${froe}`);
}

/** Genskaber en opgave ud fra dens id. Returnerer undefined, hvis skabelonen ikke findes. */
export function findOpgave(id) {
  const [type, froe] = String(id).split("~");
  return Object.hasOwn(SKABELONER, type) && froe ? lavOpgave(type, Number(froe)) : undefined;
}

/** Laver én opgave for hver type på listen. Den samme opgave kommer ikke to gange, så længe der er flere at vælge af. */
export function lavOpgaver(typer) {
  const set = new Set();
  return typer.map(type => {
    let q;
    for (let i = 0; i < 50; i++) {
      q = lavOpgave(type, Math.floor(Math.random() * 1e9));
      const noegle = JSON.stringify([q.spoergsmaal, q.graf, q.trekant]);
      if (!set.has(noegle)) { set.add(noegle); break; }
    }
    return q;
  });
}

// Hjælpefunktionerne bruges også af den skriftlige del i js/skriftlig-opgaver.js.
export { R, terning, gcd, par, sum, broek, foran, rod, pot, kompl };
