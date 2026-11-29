# Streckenlayouts

Die Umrisse stehen als SVG-Pfade in `data/layouts.json` und werden mit
`npm run build:layouts` aus dem Repo [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits)
erzeugt (MIT-Lizenz, siehe `LICENSE-f1-circuits.md` in diesem Ordner).

## Neu erzeugen

1. Repo als ZIP laden und nach `quellen/f1-circuits/` entpacken (der Ordner wird nicht mit hochgeladen).
2. `npm run build:layouts`

## Strecke ergänzen

Neue Zuordnung in `SOURCE_IDS` in `scripts/build-layouts.mjs` eintragen
(unsere ID aus `circuits.json` → ID aus f1-circuits) und das Skript neu laufen lassen.

Strecken, die f1-circuits nicht hat (v. a. reine Motorrad-Strecken), brauchen eine andere Quelle.
Keine offiziellen Grafiken der Serien verwenden, die sind geschützt.
