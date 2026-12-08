Deutsch B1.2 – Interaktives Arbeitsbuch (Lektion 13 + 14)

Upload ALL files to the root of the repo (replace the old ones), then:
Settings > Pages > Deploy from branch > main / (root).

index.html       = lesson menu
lektion13.html   = Lektion 13
lektion14.html   = Lektion 14
app.js, style.css = shared engine + design (new lessons reuse these)

New lessons: add lektionNN.html, link it in index.html, add it to FILES in service-worker.js.
The service worker is now "network first", so updates appear without changing the version.
Own exercise texts following the structure of the lessons; no book content copied.
