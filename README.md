# JarvisStudyZone: MAT1-træner

Webapplikation til at øve multiple choice-spørgsmål til BA-MAT1. Vælg emner, svar på spørgsmål,
og se hvilke emner der er svagest. Alt kører i browseren uden backend, login eller internetforbindelse.

Spørgsmålene er selvlavede efter opgavetyperne i et prøvesæt og ikke tidligere eksamensopgaver. Projektet er ikke tilknyttet SDU.

## Kør siden

Browseren må ikke hente `questions.json`, når `index.html` åbnes direkte, så siden skal køre gennem en webserver:

- **GitHub Pages:** https://1nsstinct.github.io/JarvisStudyZone/, når Pages er slået til (Settings, Pages, Deploy from a branch, main).
- **VS Code:** højreklik på `index.html` og vælg "Open with Live Server".
- **Terminal (Mac, eller Windows med Python):** kør `python3 -m http.server 8080` i mappen (`python` på Windows), og åbn http://localhost:8080.

## Filer

| Fil | Indhold |
| --- | --- |
| `questions.json` | Spørgsmålsbanken: 197 spørgsmål af de 27 opgavetyper i prøvesættet |
| `questions-arkiv.json` | Den tidligere bank med 183 spørgsmål og bredere emner. Bruges ikke af siden |
| `js/logic.js` | `loadQuestions`, `shuffle`, `checkAnswer`, `calculateResult`, `saveProgress`, `loadProgress` |
| `js/graf.js` | Tegner grafer og trekanter |
| `js/generator.js` | Laver opgaver med tilfældige tal, én generator pr. opgavetype |
| `js/app.js` | Forside, quiz og resultatside |
| `css/style.css` | Udseende, lyst og mørkt tema |
| `tests.html` | Automatiske test, åbnes i browseren på samme måde som siden, med `/tests.html` til sidst |
| `vendor/` | KaTeX 0.16.11 (MIT) og Schibsted Grotesk (OFL) |

## Tilføj et spørgsmål

Tilføj et objekt i `questions.json`, og åbn `tests.html` for at kontrollere det. Et nyt emne dukker selv op på forsiden.

```json
{
  "id": "kompleks-008",
  "emne": "Komplekse tal",
  "svaerhed": 1,
  "spoergsmaal": "Hvad er $i^2$?",
  "muligheder": ["$1$", "$-1$", "$i$", "$-i$"],
  "korrekt": 1,
  "forklaring": "Det følger af definitionen af $i$, at $i^2 = -1$."
}
```

- `id` skal være unikt. Fremskridt gemmes pr. id, så lad være med at ændre det senere.
- `svaerhed` er 1 (let), 2 (middel) eller 3 (svær).
- Der skal være 4-6 svarmuligheder. `korrekt` er nummeret på den rigtige, talt fra 0.
- LaTeX skrives mellem `$`-tegn, og hver `\` skrives dobbelt: `"$\\frac{1}{2}$"`.

- `type` er opgavetypen, fx `"krydsprodukt"`. Typerne står i `EKSAMENSSAET` i `js/logic.js`.
- `graf` er valgfri og tegner y = a · f(b(x − c)) + d: `{"funktion": "sin", "a": 2, "x": [-6.6, 6.6], "y": [-3, 3], "pi": true}`.
  Funktionerne står i `js/graf.js`. `pi` giver en x-akse i π.
- `trekant` er valgfri og tegner en retvinklet trekant med ukendt højde: `{"a": 3, "c": 5}`.
- Alle opgaver skal kunne løses med papir og blyant.

## Nye tal hver gang

Når "Nye tal hver gang" er slået til, bestemmer `questions.json` stadig, hvilke opgavetyper og emner der trækkes,
men hver opgave erstattes af en ny af samme type fra `js/generator.js`.

- Generatoren vælger tal, udregner facit og laver de forkerte svar ud fra typiske fejl. Hver svarmulighed har både
  LaTeX og en talværdi, så et forkert svar, der er lig det rigtige, bliver sorteret fra.
- Id'et indeholder et frø, fx `kryds-201~48213`. Samme frø giver samme opgave, så en quiz kan fortsættes efter genindlæsning.
- Fremskridt gemmes på spørgsmålet i banken (`kryds-201`).
- Et spørgsmål med en type uden generator bruges, som det står i banken.

## Eksamenstilstand

Eksamenen har samme fordeling af opgavetyper som prøvesættet (`EKSAMENSSAET` i `js/logic.js`).
Vælges kun nogle af emnerne, fyldes der op med flere spørgsmål fra dem.

Tidsgrænsen på 90 minutter svarer til MCQ-delen i fagbeskrivelsen. Antallet på 30 spørgsmål følger et MCQ-sæt med 30 opgaver à 1 point.
Begge kan ændres øverst i `js/app.js`. Vælges der emner med færre end 30 spørgsmål, sættes tiden ned i samme forhold.
