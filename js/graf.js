// Tegner grafen til et spørgsmål som SVG ud fra feltet "graf" i questions.json:
// y = a * f(b * (x - c)) + d, hvor f er en af funktionerne herunder.

export const FUNKTIONER = {
  "x": x => x,
  "x^2": x => x * x,
  "x^3": x => x ** 3,
  "sqrt": Math.sqrt,
  "abs": Math.abs,
  "1/x": x => 1 / x,
  "exp": Math.exp,
  "ln": Math.log,
  "sin": Math.sin,
  "cos": Math.cos,
  "tan": Math.tan,
};

const ENHED = 340; // bredde i SVG-enheder

export function tegnGraf({ funktion, a = 1, b = 1, c = 0, d = 0, x: [x0, x1], y: [y0, y1], pi = false }) {
  const f = x => a * FUNKTIONER[funktion](b * (x - c)) + d;
  const hoejde = 250;
  const px = x => ((x - x0) / (x1 - x0)) * ENHED;
  const py = y => ((y1 - y) / (y1 - y0)) * hoejde;
  const tal = n => n.toFixed(1);

  // Kurven deles op, hvor funktionen ikke er defineret eller springer forbi en lodret asymptote
  const side = y => (y > y1 ? 1 : y < y0 ? -1 : 0);
  let sti = "", forrige = null;
  for (let i = 0; i <= 800; i++) {
    const x = x0 + ((x1 - x0) * i) / 800;
    const y = f(x);
    if (!Number.isFinite(y)) { forrige = null; continue; }
    const spring = forrige !== null && side(y) * side(forrige) === -1;
    const synlig = Math.max(y0 - (y1 - y0), Math.min(y1 + (y1 - y0), y));
    sti += `${forrige === null || spring ? "M" : "L"}${tal(px(x))} ${tal(py(synlig))}`;
    forrige = y;
  }

  const skridtX = pi ? Math.PI / 2 : 1;
  let net = "", tekst = "";
  for (let k = Math.ceil(x0 / skridtX); k * skridtX <= x1; k++) {
    const x = px(k * skridtX);
    net += `<path d="M${tal(x)} 0V${hoejde}"/>`;
    if (k !== 0 && (!pi || k % 2 === 0) && x > 12 && x < ENHED - 12) {
      tekst += `<text x="${tal(x)}" y="${tal(py(0) + 17)}" text-anchor="middle">${pi ? piTekst(k / 2) : minus(k)}</text>`;
    }
  }
  for (let k = Math.ceil(y0); k <= y1; k++) {
    const y = py(k);
    net += `<path d="M0 ${tal(y)}H${ENHED}"/>`;
    if (k !== 0 && y > 8 && y < hoejde - 8) tekst += `<text x="${tal(px(0) - 6)}" y="${tal(y + 5)}" text-anchor="end">${minus(k)}</text>`;
  }

  return `<svg class="graf" viewBox="0 0 ${ENHED} ${hoejde}" role="img" aria-label="Graf for funktionen f">
    <g class="net">${net}</g>
    <path class="akse" d="M0 ${tal(py(0))}H${ENHED}M${tal(px(0))} 0V${hoejde}"/>
    <path class="kurve" d="${sti}"/>
    ${tekst}
  </svg>`;
}

const minus = n => String(n).replace("-", "−");
const piTekst = n => minus(n === 1 ? "π" : n === -1 ? "-π" : `${n}π`);

/** Retvinklet trekant med grundlinje a, hypotenuse c og ukendt højde h. */
export function tegnTrekant({ a, c }) {
  const h = Math.sqrt(c * c - a * a);
  const skala = Math.min(220 / a, 150 / h);
  const b = a * skala, top = 180 - h * skala, x0 = (ENHED - b) / 2, x1 = x0 + b;
  return `<svg class="graf trekant" viewBox="0 0 ${ENHED} 215" role="img" aria-label="Retvinklet trekant med grundlinje ${a}, hypotenuse ${c} og højde h">
    <path class="kurve" d="M${x0.toFixed(1)} 180H${x1.toFixed(1)}V${top.toFixed(1)}Z"/>
    <path class="akse" d="M${(x1 - 14).toFixed(1)} 180v-14h14"/>
    <text x="${(x0 + b / 2).toFixed(1)}" y="203" text-anchor="middle">a = ${a}</text>
    <text x="${(x1 + 10).toFixed(1)}" y="${((180 + top) / 2 + 5).toFixed(1)}">h</text>
    <text x="${(x0 + b / 2 - 10).toFixed(1)}" y="${((180 + top) / 2 - 8).toFixed(1)}" text-anchor="end">c = ${c}</text>
  </svg>`;
}

/** Figuren til et spørgsmål, eller en tom tekst. */
export const tegnFigur = q => q.graf ? tegnGraf(q.graf) : q.trekant ? tegnTrekant(q.trekant) : "";
