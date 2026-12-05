// Den skriftlige del: 10 opgaver på 2½ time. Man regner på papir, og bagefter vurderer man selv
// sine besvarelser ud fra de fulde løsninger.

import { SAET, findSkriftlig, lavSaet } from "./skriftlig-opgaver.js";

const MINUTTER = 150;
const SAET_NOEGLE = "bamat1.skriftlig";
const HISTORIK_NOEGLE = "bamat1.skriftlig.historik";
const VALG_NOEGLE = "bamat1.skriftlig.valg";
const POINT = [[1, "Rigtig"], [0.5, "Delvis"], [0, "Forkert"]];

const app = document.getElementById("app");
const dialog = document.getElementById("dialog");
let saet = null; // igangværende sæt
let historik = [];
let valg = { tilstand: "eksamen", visSvar: true };
let ur = null;

// ---------- Hjælpefunktioner ----------

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/** Tekst med LaTeX mellem $...$ bliver til HTML. */
function tex(tekst) {
  return tekst.split(/(\$[^$]+\$)/).map(del =>
    del.length > 2 && del.startsWith("$") && del.endsWith("$")
      ? `<span class="${del.length < 30 ? "hel" : ""}">${katex.renderToString(del.slice(1, -1), { throwOnError: false })}</span>`
      : esc(del)
  ).join("");
}

function hent(noegle) {
  try { return JSON.parse(localStorage.getItem(noegle)); } catch { return null; }
}

function gem(noegle, data) {
  try {
    if (data === null) localStorage.removeItem(noegle);
    else localStorage.setItem(noegle, JSON.stringify(data));
    return true;
  } catch { return false; }
}

function vis(html, fokus = true) {
  app.innerHTML = html;
  if (fokus) {
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  }
}

function paaKlik(id, fn) {
  document.getElementById(id)?.addEventListener("click", fn);
}

function bekraeft(titel, tekst, ja) {
  document.getElementById("dialog-titel").textContent = titel;
  document.getElementById("dialog-tekst").textContent = tekst;
  document.getElementById("dialog-ja").textContent = ja;
  dialog.returnValue = "nej";
  dialog.showModal();
  return new Promise(ok => dialog.addEventListener("close", () => ok(dialog.returnValue === "ja"), { once: true }));
}

/** Tid som t:mm:ss. */
function formatTid(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

const pointTekst = p => String(p).replace(".", ",");
const sum = liste => liste.reduce((s, p) => s + (p ?? 0), 0);

// ---------- Forside ----------

function historikTabel() {
  if (!historik.length) return "<p>Når du har rettet et sæt, står resultatet her.</p>";
  const raekker = historik.slice(-8).reverse().map(h => {
    const p = Math.round(100 * h.point / h.antal);
    const dato = new Date(h.dato).toLocaleDateString("da-DK", { day: "numeric", month: "short" });
    return `<tr>
      <td>${esc(dato)}</td>
      <td>${h.tilstand === "eksamen" ? "Eksamen" : "Øve"}</td>
      <td class="bred"><span class="bjaelke"><span style="width:${p}%"></span></span></td>
      <td class="hoejre">${pointTekst(Number(h.point))}/${Number(h.antal)}</td>
      <td class="hoejre"><b>${p} %</b></td>
    </tr>`;
  }).join("");
  return `<table>
    <thead><tr><th>Dato</th><th>Tilstand</th><th class="bred"><span class="skjult">Andel point</span></th>
      <th class="hoejre">Point</th><th class="hoejre">Score</th></tr></thead>
    <tbody>${raekker}</tbody></table>`;
}

function visForside(fokus = true) {
  clearInterval(ur);
  vis(`
    <div class="forside">
      <section class="start">
        <a class="link tilbage" href="./">← Multiple choice-delen</a>
        <h1>Skriftlig del</h1>
        <p class="intro">10 opgaver på 2½ time, som til eksamen. Regn på papir, og vis alle mellemregninger.</p>
        ${saet ? `<div class="fortsaet">
          <p><b>Du har et sæt i gang.</b>${saet.deadline && !saet.afleveret ? " Tiden løber stadig." : ""}</p>
          <button class="knap" id="fortsaet">Fortsæt</button>
        </div>` : ""}
        <fieldset class="tilstand">
          <legend>Tilstand</legend>
          <label><input type="radio" name="tilstand" value="eksamen" ${valg.tilstand === "eksamen" ? "checked" : ""}>
            <span><b>Eksamen</b>2 timer og 30 minutter. Du ser løsningerne, når du afleverer.</span></label>
          <label><input type="radio" name="tilstand" value="oeve" ${valg.tilstand === "oeve" ? "checked" : ""}>
            <span><b>Øve</b>Ingen tidsgrænse. Du kan se løsningen til hver opgave, når du vil.</span></label>
        </fieldset>
        <label class="valg"><input type="checkbox" id="vis-svar" ${valg.visSvar ? "checked" : ""}>
          <span>Vis svaret ved hver opgave, som i eksamenssættet</span></label>
        <div class="startlinje">
          <button class="knap primaer stor" id="start">Start</button>
        </div>
      </section>

      <section class="ark" aria-labelledby="ark-titel">
        <div class="arkhoved"><h2 id="ark-titel">Et sæt består af</h2></div>
        <ol class="emneliste">${SAET.map(([emne]) => `<li>${esc(emne)}</li>`).join("")}</ol>
        <p class="forklar">Hver plads kan blive en af flere opgavetyper, og tallene er nye hver gang.</p>
      </section>

      <section class="udvikling">
        <div class="arkhoved">
          <h2>Dine seneste sæt</h2>
          ${historik.length ? `<button class="link" id="nulstil">Slet mine resultater</button>` : ""}
        </div>
        ${historikTabel()}
      </section>
    </div>`, fokus);

  const opdater = () => {
    valg.tilstand = app.querySelector("[name=tilstand]:checked").value;
    valg.visSvar = document.getElementById("vis-svar").checked;
    gem(VALG_NOEGLE, valg);
  };
  app.querySelectorAll("[name=tilstand], #vis-svar").forEach(i => i.addEventListener("change", opdater));

  paaKlik("fortsaet", () => visSaet());
  paaKlik("start", async () => {
    if (saet && !await bekraeft("Start et nyt sæt?", "Det sæt, du har i gang, bliver slettet.", "Start nyt")) return;
    startSaet();
  });
  paaKlik("nulstil", async () => {
    if (!await bekraeft("Slet dine resultater?", "Alle rettede sæt på denne enhed bliver slettet.", "Slet")) return;
    historik = [];
    gem(HISTORIK_NOEGLE, historik);
    visForside();
  });
}

// ---------- Sættet ----------

function startSaet() {
  const eksamen = valg.tilstand === "eksamen";
  saet = {
    ids: lavSaet(),
    tilstand: valg.tilstand,
    visSvar: valg.visSvar,
    deadline: eksamen ? Date.now() + MINUTTER * 60000 : null,
    afleveret: !eksamen, // i øvetilstand kan løsningerne ses med det samme
    point: Array(SAET.length).fill(null),
  };
  gem(SAET_NOEGLE, saet);
  visSaet();
}

function opgaveHtml(q, i) {
  const ret = saet.afleveret;
  return `<article class="opgave skriftlig" id="opgave-${i}">
    <p class="emne">Opgave ${i + 1} · ${esc(q.emne)}</p>
    <div class="spoergsmaal">${tex(q.spm)}</div>
    ${saet.visSvar || ret ? `<p class="svarboks"><b>Svar:</b> ${tex(q.svar)}</p>` : ""}
    ${ret ? `<details class="loesning">
      <summary>Se løsningen</summary>
      <ol>${q.loesning.map(t => `<li>${tex(t)}</li>`).join("")}</ol>
    </details>
    <fieldset class="vurdering">
      <legend>Hvordan gik opgaven?</legend>
      <div class="antal">${POINT.map(([p, navn]) =>
        `<label><input type="radio" name="point-${i}" value="${p}" ${saet.point[i] === p ? "checked" : ""}><span>${navn}</span></label>`).join("")}</div>
    </fieldset>` : ""}
  </article>`;
}

function visSaet(fokus = true) {
  clearInterval(ur);
  const tid = saet.deadline !== null && !saet.afleveret;
  if (tid) {
    if (Date.now() >= saet.deadline) return aflever(true);
    ur = setInterval(tik, 500);
  }
  const opgaver = saet.ids.map(findSkriftlig);
  const vurderet = saet.point.filter(p => p !== null).length;

  vis(`
    <div class="quiz saet">
      <header class="status klistret">
        <b>${saet.tilstand === "eksamen" ? "Eksamen" : "Øve"}, ${opgaver.length} opgaver</b>
        ${tid ? `<span class="tid" id="tid" role="timer" aria-label="Tid tilbage">${formatTid(saet.deadline - Date.now())}</span>` : ""}
        ${saet.afleveret ? `<span id="point" aria-live="polite">${pointTekst(sum(saet.point))} point, ${vurderet} af ${opgaver.length} vurderet</span>` : ""}
        <button class="link" id="stop">${saet.afleveret ? "Gem resultat" : "Aflever"}</button>
      </header>
      ${saet.afleveret && saet.tilstand === "eksamen" ? `<p class="besked">Sammenlign dine besvarelser med løsningerne, og vurder hver opgave.
        Giv kun «Rigtig», hvis fremgangsmåden er vist, og alle mellemregninger er med.</p>` : ""}
      ${opgaver.map(opgaveHtml).join("")}
      <div class="knapper slut">
        ${saet.afleveret
          ? `<button class="knap primaer" id="gem">Gem resultat</button>`
          : `<button class="knap primaer" id="aflever">Aflever</button>`}
        <button class="knap" id="hjem">Til forsiden</button>
      </div>
    </div>`, fokus);

  app.querySelectorAll("[name^=point-]").forEach(i => i.addEventListener("change", () => {
    saet.point[Number(i.name.slice(6))] = Number(i.value);
    gem(SAET_NOEGLE, saet);
    const el = document.getElementById("point");
    el.textContent = `${pointTekst(sum(saet.point))} point, ${saet.point.filter(p => p !== null).length} af ${saet.ids.length} vurderet`;
  }));
  paaKlik("stop", () => (saet.afleveret ? gemResultat() : aflever()));
  paaKlik("aflever", () => aflever());
  paaKlik("gem", gemResultat);
  paaKlik("hjem", () => visForside());
}

function tik() {
  const rest = saet.deadline - Date.now();
  if (rest <= 0) {
    if (dialog.open) dialog.close("nej");
    aflever(true);
    return;
  }
  const el = document.getElementById("tid");
  el.textContent = formatTid(rest);
  el.classList.toggle("snart", rest < 10 * 60000);
}

async function aflever(tidUdloebet = false) {
  if (!tidUdloebet && !await bekraeft("Aflever sættet?", "Bagefter kan du se løsningerne og vurdere dine besvarelser.", "Aflever")) return;
  clearInterval(ur);
  saet.afleveret = true;
  saet.tidUdloebet = tidUdloebet;
  gem(SAET_NOEGLE, saet);
  visSaet();
}

async function gemResultat() {
  const mangler = saet.point.filter(p => p === null).length;
  if (mangler && !await bekraeft("Gem resultatet?", `${mangler} opgaver er ikke vurderet. De tæller som 0 point.`, "Gem")) return;
  const opgaver = saet.ids.map(findSkriftlig);
  historik.push({
    dato: new Date().toISOString(),
    tilstand: saet.tilstand,
    point: sum(saet.point),
    antal: saet.ids.length,
    emner: opgaver.map((q, i) => ({ emne: q.emne, point: saet.point[i] ?? 0 })),
  });
  const gemt = gem(HISTORIK_NOEGLE, historik.slice(-100));
  const resultat = { point: sum(saet.point), antal: saet.ids.length, tidUdloebet: saet.tidUdloebet, gemt, opgaver, pr: saet.point };
  saet = null;
  gem(SAET_NOEGLE, null);
  visResultat(resultat);
}

function visResultat({ point, antal, tidUdloebet, gemt, opgaver, pr }) {
  const svage = opgaver.filter((_, i) => (pr[i] ?? 0) < 1).map(q => q.emne);
  vis(`
    <div class="resultat">
      <section class="score">
        <h1>${pointTekst(point)} af ${antal} point</h1>
        <p class="procent">${Math.round(100 * point / antal)} %</p>
        ${tidUdloebet ? "<p>Tiden udløb, så sættet blev afleveret automatisk.</p>" : ""}
        <p>${svage.length ? `Øv mere i: <b>${svage.map(esc).join(", ")}</b>.` : "Du klarede alle opgaver."}</p>
        ${gemt ? "" : "<p>Browseren tillod ikke, at resultatet blev gemt.</p>"}
        <div class="knapper">
          <button class="knap primaer" id="forfra">Nyt sæt</button>
          <button class="knap" id="hjem">Til forsiden</button>
        </div>
      </section>
      <section class="pr-emne">
        <h2>Point pr. opgave</h2>
        <table><tbody>${opgaver.map((q, i) => `<tr>
          <th scope="row">${i + 1}. ${esc(q.emne)}</th>
          <td class="bred"><span class="bjaelke"><span style="width:${100 * (pr[i] ?? 0)}%"></span></span></td>
          <td class="hoejre"><b>${pointTekst(pr[i] ?? 0)}</b></td></tr>`).join("")}</tbody></table>
      </section>
    </div>`);
  paaKlik("forfra", startSaet);
  paaKlik("hjem", () => visForside());
}

// ---------- Opstart ----------

function gyldigtSaet(g) {
  return Array.isArray(g?.ids) && g.ids.length === SAET.length && g.ids.every(id => findSkriftlig(id)) &&
    Array.isArray(g.point) && g.point.length === g.ids.length;
}

function begynd() {
  const h = hent(HISTORIK_NOEGLE);
  historik = Array.isArray(h) ? h : [];
  const v = hent(VALG_NOEGLE);
  valg = { tilstand: v?.tilstand === "oeve" ? "oeve" : "eksamen", visSvar: v?.visSvar !== false };
  const g = hent(SAET_NOEGLE);
  if (gyldigtSaet(g)) saet = g;
  visForside(false);
}

begynd();
