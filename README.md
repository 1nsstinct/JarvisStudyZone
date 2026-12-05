# JarvisStudyZone: MAT1-træner

Webapplikation til at øve multiple choice-spørgsmål til BA-MAT1. Vælg emner, svar på spørgsmål,
og se hvilke emner der er svagest. Alt kører i browseren uden backend, login eller internetforbindelse.

Alle opgaver laves af skabeloner med tilfældige tal. De er selvlavede efter opgavetyperne i et prøvesæt og ikke tidligere eksamensopgaver. Projektet er ikke tilknyttet SDU.

## Kør siden

Browseren må ikke hente JavaScript-modulerne, når `index.html` åbnes direkte, så siden skal køre gennem en webserver:

- **GitHub Pages:** https://1nsstinct.github.io/JarvisStudyZone/, når Pages er slået til (Settings, Pages, Deploy from a branch, main).
- **VS Code:** højreklik på `index.html` og vælg "Open with Live Server".
- **Terminal (Mac, eller Windows med Python):** kør `python3 -m http.server 8080` i mappen (`python` på Windows), og åbn http://localhost:8080.

## Filer

| Fil | Indhold |
| --- | --- |
| `js/generator.js` | Skabelonerne: de 27 opgavetyper i prøvesættet samt omskrivning, vinkler, uegentlige integraler og dæmpning |
| `js/logic.js` | `loadQuestions`, `loadExam`, `shuffle`, `checkAnswer`, `calculateResult`, `saveProgress`, `loadProgress` |
| `js/graf.js` | Tegner grafer og trekanter |
| `js/app.js` | Forside, quiz og resultatside |
| `css/style.css` | Udseende, lyst og mørkt tema |
| `tests.html` | Automatiske test, åbnes i browseren på samme måde som siden, med `/tests.html` til sidst |
| `vendor/` | KaTeX 0.16.11 (MIT) og Schibsted Grotesk (OFL) |

## Skabeloner

Der er ingen faste spørgsmål. En skabelon i `js/generator.js` vælger tal, udregner facit og laver de forkerte svar
ud fra typiske fejl. Sådan ser en skabelon ud:

```js
"kvadrat"(r) {
  const n = r.tal(2, 9);
  return {
    spm: `Hvad er $${n}^2$?`,
    svar: heltal(n * n),
    forkerte: [heltal(2 * n), heltal(n * n + n), heltal(n + 2)],
    forklaring: `$${n}\\cdot ${n} = ${n * n}$.`,
  };
},
```

- `r` er en terning: `r.tal(a, b)`, `r.ej0(a, b)` (aldrig 0) og `r.vaelg(liste)`. Brug ikke `Math.random`.
- Hver svarmulighed er `[LaTeX, værdi]`. Værdien bruges til at sortere forkerte svar fra, som er lig det rigtige.
- Der skal være mindst 3 forskellige forkerte svar. `fyld` er ekstra svar, der kun bruges, hvis der mangler nogle.
- Returnér `null`, hvis tallene ikke duer, så prøves der igen.
- `graf` tegner y = a · f(b(x − c)) + d, og `trekant` tegner en retvinklet trekant med ukendt højde. Se `js/graf.js`.
- Skriv også typen på et emne i `EMNER`. Skal den med i eksamenen, så skriv den i `EKSAMENSSAET` i `js/logic.js`. Åbn `tests.html` for at kontrollere den.
- Opgaverne skal kunne løses med papir og blyant.

En opgaves id er typen og et frø, fx `krydsprodukt~48213`. Samme frø giver samme opgave, så en quiz kan fortsættes efter genindlæsning.

## Eksamenstilstand

Eksamenen har 30 opgaver med samme fordeling af typer som prøvesættet (`EKSAMENSSAET` i `js/logic.js`).
Vælges kun nogle af emnerne, fyldes der op med flere opgaver fra dem.
Omskrivning, vinkler, uegentlige integraler og dæmpning er ikke i prøvesættet, så de kommer i øvelser og kun i en eksamen som fyld.
Tidsgrænsen på 90 minutter svarer til MCQ-delen i fagbeskrivelsen og kan ændres øverst i `js/app.js`.
