import {
  loadQuestions, filterQuestions, drawQuestions, drawExam, uniqueTopics, makeItem, checkAnswer,
  calculateResult, saveProgress, loadProgress, percent, formatTime, shuffle,
} from "./logic.js";
import { tegnFigur } from "./graf.js";
import { findSpoergsmaal, nyeTal } from "./generator.js";

// Eksamenstilstand: 90 minutter som MCQ-delen i fagbeskrivelsen og 30 spørgsmål som i prøvesættet.
const EKSAMEN_ANTAL = 30;
const EKSAMEN_MINUTTER = 90;
const QUIZ_NOEGLE = "bamat1.quiz";
const VALG_NOEGLE = "bamat1.valg3";
const BOGSTAVER = "ABCDEF";

const app = document.getElementById("app");
const dialog = document.getElementById("dialog");
let bank = [];
let opslag = new Map();
let fremskridt = { senest: {}, historik: [] };
let valg = { tilstand: "oeve", antal: 10, emner: [], nyeTal: true };
let quiz = null; // igangværende quiz
let ur = null;

// ---------- Hjælpefunktioner ----------

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const spm = n => `${n} spørgsmål`;
const find = id => findSpoergsmaal(opslag, id);
/** Fremskridt gemmes på spørgsmålet i banken, også når tallene var nye. */
const grundId = id => id.split("~")[0];

/** Tekst med LaTeX mellem $...$ bliver til HTML. Korte formler må ikke knække over to linjer. */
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
  } catch { /* siden virker også uden lager */ }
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

// ---------- Forside ----------

function emneRaekke(emne, i) {
  const qs = filterQuestions(bank, [emne]);
  const status = qs.map(q => fremskridt.senest[q.id]);
  const rigtige = status.filter(s => s === true).length;
  const besvaret = status.filter(s => s !== undefined).length;
  const felter = status.map(s => `<i class="felt ${s === true ? "ok" : s === false ? "fejl" : ""}"></i>`).join("");
  return `<label class="raekke">
    <input type="checkbox" name="emne" id="emne-${i}" value="${esc(emne)}" ${valg.emner.includes(emne) ? "checked" : ""}>
    <span class="navn">${esc(emne)}</span>
    <span class="felter" aria-hidden="true">${felter}</span>
    <span class="tal"><span class="skjult">${besvaret} besvaret, rigtige: </span>${rigtige}/${qs.length}</span>
  </label>`;
}

function historikTabel() {
  if (!fremskridt.historik.length) {
    return "<p>Når du har gennemført en øvelse eller en eksamen, står resultatet her.</p>";
  }
  const raekker = fremskridt.historik.slice(-8).reverse().map(h => {
    const p = percent(h.rigtige, h.antal);
    const dato = new Date(h.dato).toLocaleDateString("da-DK", { day: "numeric", month: "short" });
    return `<tr>
      <td>${esc(dato)}</td>
      <td>${h.tilstand === "eksamen" ? "Eksamen" : "Øve"}</td>
      <td class="bred"><span class="bjaelke"><span style="width:${p}%"></span></span></td>
      <td class="hoejre">${Number(h.rigtige)}/${Number(h.antal)}</td>
      <td class="hoejre"><b>${p} %</b></td>
    </tr>`;
  }).join("");
  return `<table>
    <thead><tr><th>Dato</th><th>Tilstand</th><th class="bred"><span class="skjult">Andel rigtige</span></th>
      <th class="hoejre">Rigtige</th><th class="hoejre">Score</th></tr></thead>
    <tbody>${raekker}</tbody></table>`;
}

function visForside(fokus = true) {
  clearInterval(ur);
  const harData = fremskridt.historik.length || Object.keys(fremskridt.senest).length;
  vis(`
    <div class="forside">
      <section class="start">
        <h1>MAT1-træner</h1>
        <p class="intro">Øv multiple choice til BA-MAT1, og find de emner, du skal bruge mere tid på før eksamen.</p>
        ${quiz ? `<div class="fortsaet">
          <p><b>Du har en ${quiz.deadline ? "eksamen" : "øvelse"} i gang.</b>
          ${quiz.items.filter(x => x.svar !== null).length} af ${quiz.items.length} er besvaret.${quiz.deadline ? " Tiden løber stadig." : ""}</p>
          <button class="knap" id="fortsaet">Fortsæt</button>
        </div>` : ""}
        <fieldset class="tilstand">
          <legend>Tilstand</legend>
          <label><input type="radio" name="tilstand" value="oeve" ${valg.tilstand === "oeve" ? "checked" : ""}>
            <span><b>Øve</b>Ingen tidsgrænse. Du får forklaringen efter hvert svar.</span></label>
          <label><input type="radio" name="tilstand" value="eksamen" ${valg.tilstand === "eksamen" ? "checked" : ""}>
            <span><b>Eksamen</b>${spm(EKSAMEN_ANTAL)} på ${EKSAMEN_MINUTTER} minutter. Samme opgavetyper som i prøvesættet. Du får først svarene til sidst.</span></label>
        </fieldset>
        <fieldset id="antal-felt">
          <legend>Antal spørgsmål</legend>
          <div class="antal">${[10, 20, 0].map(n =>
            `<label><input type="radio" name="antal" value="${n}" ${valg.antal === n ? "checked" : ""}><span>${n || "Alle"}</span></label>`).join("")}</div>
        </fieldset>
        <label class="nyetal"><input type="checkbox" id="nyetal" ${valg.nyeTal ? "checked" : ""}>
          <span><b>Nye tal hver gang</b>Opgaverne får tilfældige tal. Slå det fra for at få de faste opgaver.</span></label>
        <div class="startlinje">
          <button class="knap primaer stor" id="start">Start</button>
          <p id="opsummering" aria-live="polite"></p>
        </div>
      </section>

      <section class="ark" aria-labelledby="ark-titel">
        <div class="arkhoved">
          <h2 id="ark-titel">Vælg emner</h2>
          <label class="alle"><input type="checkbox" id="alle"> Alle emner</label>
        </div>
        <div>${uniqueTopics(bank).map(emneRaekke).join("")}</div>
        <p class="forklar" aria-hidden="true">
          <span><i class="felt ok"></i> Rigtigt sidst</span>
          <span><i class="felt fejl"></i> Forkert sidst</span>
          <span><i class="felt"></i> Ikke besvaret</span>
        </p>
      </section>

      <section class="udvikling">
        <div class="arkhoved">
          <h2>Dine seneste forsøg</h2>
          ${harData ? `<button class="link" id="nulstil">Slet mine resultater</button>` : ""}
        </div>
        ${historikTabel()}
      </section>
    </div>`, fokus);

  const bokse = [...app.querySelectorAll("[name=emne]")];
  const alle = document.getElementById("alle");
  const opdater = () => {
    valg.emner = bokse.filter(b => b.checked).map(b => b.value);
    valg.tilstand = app.querySelector("[name=tilstand]:checked").value;
    valg.antal = Number(app.querySelector("[name=antal]:checked").value);
    valg.nyeTal = document.getElementById("nyetal").checked;
    alle.checked = valg.emner.length === bokse.length;
    alle.indeterminate = valg.emner.length > 0 && !alle.checked;
    gem(VALG_NOEGLE, valg);
    const { antal, minutter } = omfang();
    document.getElementById("antal-felt").hidden = valg.tilstand === "eksamen";
    document.getElementById("start").disabled = antal === 0;
    document.getElementById("opsummering").textContent =
      antal === 0 ? "Vælg mindst ét emne."
      : `${spm(antal)} fra ${valg.emner.length} ${valg.emner.length === 1 ? "emne" : "emner"}` +
        (valg.tilstand === "eksamen" ? `, ${minutter} minutter` : "");
  };
  alle.addEventListener("change", () => {
    bokse.forEach(b => { b.checked = alle.checked; });
    opdater();
  });
  app.querySelectorAll("[name=emne],[name=tilstand],[name=antal],#nyetal").forEach(i => i.addEventListener("change", opdater));
  opdater();

  paaKlik("fortsaet", () => visQuiz());
  paaKlik("start", async () => {
    if (quiz && !await bekraeft("Start en ny?", "Den, du har i gang, bliver slettet.", "Start ny")) return;
    startQuiz();
  });
  paaKlik("nulstil", async () => {
    if (!await bekraeft("Slet dine resultater?", "Alle forsøg og markeringer på denne enhed bliver slettet.", "Slet")) return;
    fremskridt = { senest: {}, historik: [] };
    saveProgress(fremskridt);
    visForside();
  });
}

/** Antal spørgsmål og tid for det aktuelle valg. Færre spørgsmål giver tilsvarende mindre tid. */
function omfang() {
  const mulige = filterQuestions(bank, valg.emner).length;
  const oensket = valg.tilstand === "eksamen" ? EKSAMEN_ANTAL : valg.antal || Infinity;
  const antal = Math.min(mulige, oensket);
  return { antal, minutter: Math.ceil(EKSAMEN_MINUTTER * antal / EKSAMEN_ANTAL) };
}

// ---------- Quiz ----------

/** Starter en quiz ud fra valgene på forsiden, eller en øvelse med spørgsmålene i `kunDisse` (eventuelt med nye tal). */
function startQuiz(kunDisse = null) {
  const { antal, minutter } = omfang();
  const eksamen = !kunDisse && valg.tilstand === "eksamen";
  const faste = kunDisse ? shuffle(kunDisse.map(q => opslag.get(grundId(q.id))))
    : (eksamen ? drawExam : drawQuestions)(filterQuestions(bank, valg.emner), antal);
  const qs = valg.nyeTal ? nyeTal(faste) : faste;
  quiz = {
    items: qs.map(makeItem),
    nr: 0,
    deadline: eksamen ? Date.now() + minutter * 60000 : null, // null = øvetilstand
  };
  gem(QUIZ_NOEGLE, quiz);
  visQuiz();
}

function visQuiz(fokus = true) {
  clearInterval(ur);
  const eksamen = quiz.deadline !== null;
  if (eksamen) {
    if (Date.now() >= quiz.deadline) return afslut(true);
    ur = setInterval(tik, 500);
  }
  const item = quiz.items[quiz.nr];
  const q = find(item.id);
  const n = quiz.items.length;
  const facit = !eksamen && item.svar !== null;
  const rigtig = facit && checkAnswer(q, item.svar);
  const sidst = quiz.nr === n - 1;

  const muligheder = item.orden.map((opr, i) => {
    let klasse = "", note = "";
    if (facit && opr === q.korrekt) { klasse = "ok"; note = "Rigtigt svar"; }
    else if (facit && opr === item.svar) { klasse = "fejl"; note = "Dit svar"; }
    else if (!facit && opr === item.svar) klasse = "valgt";
    return `<li><button class="mulighed ${klasse}" data-opr="${opr}" ${facit ? "disabled" : `aria-pressed="${opr === item.svar}"`}>
      <span class="boble">${BOGSTAVER[i]}</span>
      <span class="svartekst">${tex(q.muligheder[opr])}</span>
      ${note ? `<span class="note">${note}</span>` : ""}
    </button></li>`;
  }).join("");

  vis(`
    <div class="quiz">
      <header class="status">
        <b>${quiz.nr + 1} af ${n}</b>
        ${eksamen ? `<span class="tid" id="tid" role="timer" aria-label="Tid tilbage">${formatTime(quiz.deadline - Date.now())}</span>` : ""}
        <button class="link" id="stop">${eksamen ? "Aflever" : "Afslut"}</button>
        <div class="linje"><span style="width:${100 * (quiz.nr + 1) / n}%"></span></div>
      </header>
      <article class="opgave">
        <p class="emne">${esc(q.emne)}, ${["let", "middel", "svær"][q.svaerhed - 1]}</p>
        <h1 class="spoergsmaal">${tex(q.spoergsmaal)}</h1>
        ${tegnFigur(q)}
        <ol class="muligheder">${muligheder}</ol>
        ${facit ? `<div class="feedback ${rigtig ? "ok" : "fejl"}" id="feedback">
          <h2>${rigtig ? "Rigtigt" : "Forkert"}</h2>
          <p>${tex(q.forklaring)}</p>
        </div>` : ""}
        ${eksamen || facit ? `<div class="knapper">
          ${eksamen ? `<button class="knap" id="forrige" ${quiz.nr === 0 ? "disabled" : ""}>Forrige</button>` : ""}
          <button class="knap primaer" id="naeste" ${facit ? `aria-describedby="feedback"` : ""}>${!sidst ? "Næste" : eksamen ? "Aflever" : "Se resultat"}</button>
        </div>` : ""}
      </article>
      ${eksamen ? `<nav class="oversigt" aria-label="Gå til spørgsmål">${quiz.items.map((x, i) =>
        `<button class="boble ${x.svar !== null ? "fyldt" : ""}" data-nr="${i}" ${i === quiz.nr ? `aria-current="true"` : ""}
          aria-label="Spørgsmål ${i + 1}, ${x.svar !== null ? "besvaret" : "ikke besvaret"}">${i + 1}</button>`).join("")}</nav>` : ""}
    </div>`, fokus);

  app.querySelectorAll("[data-opr]").forEach(b => b.addEventListener("click", () => svar(Number(b.dataset.opr))));
  app.querySelectorAll("[data-nr]").forEach(b => b.addEventListener("click", () => gaaTil(Number(b.dataset.nr))));
  paaKlik("forrige", () => gaaTil(quiz.nr - 1));
  paaKlik("naeste", naeste);
  paaKlik("stop", stop);
}

function svar(opr) {
  const item = quiz.items[quiz.nr];
  item.svar = opr;
  if (quiz.deadline === null) {
    fremskridt.senest[grundId(item.id)] = checkAnswer(find(item.id), opr);
    saveProgress(fremskridt);
  }
  gem(QUIZ_NOEGLE, quiz);
  visQuiz(false);
  if (!quiz) return; // tiden udløb netop nu
  const knap = quiz.deadline === null ? document.getElementById("naeste") : app.querySelector(".valgt");
  knap.focus({ preventScroll: true });
  knap.scrollIntoView({ block: "nearest" });
}

function gaaTil(nr) {
  if (nr < 0 || nr >= quiz.items.length) return;
  quiz.nr = nr;
  gem(QUIZ_NOEGLE, quiz);
  visQuiz();
}

function naeste() {
  if (quiz.nr < quiz.items.length - 1) gaaTil(quiz.nr + 1);
  else stop();
}

async function stop() {
  const denne = quiz;
  const mangler = quiz.items.filter(x => x.svar === null).length;
  if (quiz.deadline !== null) {
    const tekst = mangler
      ? `Du mangler at svare på ${spm(mangler)}. Ubesvarede tæller som forkerte.`
      : "Du har svaret på alle spørgsmål.";
    if (!await bekraeft("Aflever eksamen?", tekst, "Aflever")) return;
  } else if (mangler) {
    if (!await bekraeft("Afslut øvelsen?", "Du får resultatet for de spørgsmål, du har svaret på.", "Afslut")) return;
  }
  if (quiz === denne) afslut(); // tiden kan være udløbet, mens dialogen var åben
}

function tik() {
  const rest = quiz.deadline - Date.now();
  if (rest <= 0) {
    if (dialog.open) dialog.close("nej");
    afslut(true);
    return;
  }
  const el = document.getElementById("tid");
  el.textContent = formatTime(rest);
  el.classList.toggle("snart", rest < 5 * 60000);
}

function afslut(tidUdloebet = false) {
  clearInterval(ur);
  const eksamen = quiz.deadline !== null;
  const besvarelser = quiz.items
    .filter(x => eksamen || x.svar !== null)
    .map(x => ({ q: find(x.id), svar: x.svar }));
  quiz = null;
  gem(QUIZ_NOEGLE, null);
  if (!besvarelser.length) {
    visForside();
    return;
  }
  for (const b of besvarelser) {
    if (b.svar !== null) fremskridt.senest[grundId(b.q.id)] = checkAnswer(b.q, b.svar);
  }
  const resultat = calculateResult(besvarelser);
  fremskridt.historik.push({
    dato: new Date().toISOString(),
    tilstand: eksamen ? "eksamen" : "oeve",
    rigtige: resultat.rigtige,
    antal: resultat.antal,
    emner: resultat.prEmne.map(({ emne, rigtige, antal }) => ({ emne, rigtige, antal })),
  });
  const gemt = saveProgress(fremskridt);
  visResultat({ besvarelser, resultat, tidUdloebet, gemt });
}

// ---------- Resultatside ----------

function visResultat({ besvarelser, resultat, tidUdloebet, gemt }) {
  const forkerte = besvarelser.filter(b => !checkAnswer(b.q, b.svar));
  const laveste = resultat.prEmne[0].procent;
  const svageste = resultat.prEmne.filter(e => e.procent === laveste).map(e => e.emne);

  vis(`
    <div class="resultat">
      <section class="score">
        <h1>${resultat.rigtige} af ${resultat.antal} rigtige</h1>
        <p class="procent">${resultat.procent} %</p>
        ${tidUdloebet ? "<p>Tiden udløb, så eksamen blev afleveret automatisk.</p>" : ""}
        <p>${forkerte.length ? `Svagest denne gang: <b>${svageste.map(esc).join(", ")}</b>.` : "Du svarede rigtigt på alt."}</p>
        ${gemt ? "" : "<p>Browseren tillod ikke, at resultatet blev gemt.</p>"}
        <div class="knapper">
          ${forkerte.length ? `<button class="knap primaer" id="kun-forkerte">Øv de forkerte${valg.nyeTal ? " med nye tal" : ""} (${forkerte.length})</button>` : ""}
          <button class="knap" id="forfra">Start forfra</button>
          <button class="knap" id="hjem">Til forsiden</button>
        </div>
      </section>
      <section class="pr-emne">
        <h2>Rigtige pr. emne, svageste først</h2>
        <table><tbody>${resultat.prEmne.map(e => `<tr>
          <th scope="row">${esc(e.emne)}</th>
          <td class="bred"><span class="bjaelke"><span style="width:${e.procent}%"></span></span></td>
          <td class="hoejre">${e.rigtige}/${e.antal}</td>
          <td class="hoejre"><b>${e.procent} %</b></td></tr>`).join("")}</tbody></table>
      </section>
      ${forkerte.length ? `<section class="forkerte">
        <h2>Forkerte svar</h2>
        ${forkerte.map(({ q, svar }) => `<article>
          <p class="emne">${esc(q.emne)}</p>
          <h3>${tex(q.spoergsmaal)}</h3>
          ${tegnFigur(q)}
          <dl>
            <div class="fejl"><dt>Dit svar</dt><dd>${svar === null ? "Ikke besvaret" : tex(q.muligheder[svar])}</dd></div>
            <div><dt>Rigtigt svar</dt><dd>${tex(q.muligheder[q.korrekt])}</dd></div>
          </dl>
          <p class="forklaring">${tex(q.forklaring)}</p>
        </article>`).join("")}
      </section>` : ""}
    </div>`);

  paaKlik("kun-forkerte", () => startQuiz(forkerte.map(b => b.q)));
  paaKlik("forfra", () => startQuiz());
  paaKlik("hjem", () => visForside());
}

// ---------- Tastatur og opstart ----------

document.addEventListener("keydown", e => {
  if (!app.querySelector(".quiz") || dialog.open || e.ctrlKey || e.metaKey || e.altKey) return;
  const nr = "123456".indexOf(e.key);
  if (nr >= 0) {
    const knap = app.querySelectorAll("[data-opr]")[nr];
    if (knap && !knap.disabled) svar(Number(knap.dataset.opr));
  } else if (quiz.deadline !== null && e.key === "ArrowRight") gaaTil(quiz.nr + 1);
  else if (quiz.deadline !== null && e.key === "ArrowLeft") gaaTil(quiz.nr - 1);
});

/** En gemt quiz kan kun fortsættes, hvis dens spørgsmål stadig findes i banken. */
function gyldigQuiz(g) {
  return Array.isArray(g?.items) && Boolean(g.items[g.nr]) &&
    g.items.every(x => find(x.id)?.muligheder.length === x.orden?.length);
}

async function begynd() {
  try {
    bank = await loadQuestions();
  } catch (fejl) {
    console.error(fejl);
    vis(`<p class="besked"><b>Spørgsmålene kunne ikke hentes.</b><br>${esc(fejl.message)}</p>`);
    return;
  }
  opslag = new Map(bank.map(q => [q.id, q]));
  fremskridt = loadProgress();
  const emner = uniqueTopics(bank);
  const gemtValg = hent(VALG_NOEGLE);
  valg = {
    tilstand: gemtValg?.tilstand === "eksamen" ? "eksamen" : "oeve",
    antal: [10, 20, 0].includes(gemtValg?.antal) ? gemtValg.antal : 10,
    nyeTal: gemtValg?.nyeTal !== false,
    emner: Array.isArray(gemtValg?.emner) ? emner.filter(e => gemtValg.emner.includes(e)) : emner,
  };
  const gemtQuiz = hent(QUIZ_NOEGLE);
  if (gyldigQuiz(gemtQuiz)) quiz = gemtQuiz;
  visForside(false);
}

begynd();
