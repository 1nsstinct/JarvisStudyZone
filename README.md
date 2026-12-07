# JarvisStudyZone: MAT1-træner

Webapplikation til at øve multiple choice-spørgsmål til BA-MAT1. Vælg emner, svar på spørgsmål,
og se hvilke emner der er svagest. Alt kører i browseren uden backend, login eller internetforbindelse.

Alle opgaver laves af skabeloner med tilfældige tal. De er selvlavede efter opgavetyperne i et prøvesæt og ikke tidligere eksamensopgaver. Projektet er ikke tilknyttet SDU.

## Filer

| Fil | Indhold |
| --- | --- |
| `js/generator.js` | Skabelonerne: de 27 opgavetyper i prøvesættet samt omskrivning, vinkler, uegentlige integraler og dæmpning |
| `js/logic.js` | `loadQuestions`, `loadExam`, `shuffle`, `checkAnswer`, `calculateResult`, `saveProgress`, `loadProgress` |
| `js/graf.js` | Tegner grafer og trekanter |
| `js/app.js` | Forside, quiz og resultatside |
| `skriftlig.html`, `js/skriftlig.js`, `js/skriftlig-opgaver.js` | Den skriftlige del og dens skabeloner |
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
- `graf` tegner y = a · f(b(x − c)) + d, og `trekant` tegner en retvinklet trekant med ukendt højde, eller en skæv trekant med vinklen `v`, hvis den er givet. Se `js/graf.js`.
- Skriv også typen på et emne i `EMNER`. Skal den med i eksamenen, så skriv den i `EKSAMENSSAET` i `js/logic.js`. Åbn `tests.html` for at kontrollere den.
- Opgaverne skal kunne løses med papir og blyant.

En opgaves id er typen og et frø, fx `krydsprodukt~48213`. Samme frø giver samme opgave, så en quiz kan fortsættes efter genindlæsning.

## Eksamenstilstand

Eksamenen har 30 opgaver med samme fordeling af typer som prøvesættet (`EKSAMENSSAET` i `js/logic.js`).
Vælges kun nogle af emnerne, fyldes der op med flere opgaver fra dem.
Omskrivning, vinkler, uegentlige integraler og dæmpning er ikke i prøvesættet, så de kommer i øvelser og kun i en eksamen som fyld.
Tidsgrænsen på 90 minutter svarer til MCQ-delen i fagbeskrivelsen og kan ændres øverst i `js/app.js`.

## Skriftlig del

`skriftlig.html` øver den skriftlige del: 10 opgaver på 2½ time, som i eksamenssættene. Man regner på papir.
Som i eksamenssættet kan svaret stå ved hver opgave, og efter aflevering ser man en fuld løsning og vurderer selv
hver opgave som rigtig, delvis eller forkert. I øvetilstand er der ingen tid, og løsningerne kan ses med det samme.

Skabelonerne ligger i `js/skriftlig-opgaver.js`. `SAET` er de 10 pladser i et sæt (ligningssystem, vektorgeometri,
linearisering, komplekse tal, logaritmer og vækst, differentiering, bestemt og ubestemt integral, grænseværdier og
differentialligninger), og hver plads kan blive en af flere opgavetyper. En skabelon returnerer `{ spm, svar, loesning }`,
hvor `loesning` er en liste af trin.
