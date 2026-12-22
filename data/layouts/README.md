# Streckenlayouts

Die Umrisse stehen als SVG-Pfade in `data/layouts.json` und werden mit `npm run build:layouts`
aus zwei Quellen erzeugt:

| Quelle | Lizenz | Ablage (wird nicht hochgeladen) |
|---|---|---|
| [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits) | MIT, siehe `LICENSE-f1-circuits.md` | `quellen/f1-circuits/` |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) über Overpass Turbo | ODbL, Namensnennung „© OpenStreetMap-Mitwirkende“ | `quellen/osm/*.json` |

f1-circuits hat Vorrang. OpenStreetMap füllt die Strecken, die dort fehlen.

## Neu erzeugen

1. f1-circuits als ZIP laden und nach `quellen/f1-circuits/` entpacken.
2. `npm run build:layouts -- --query` ausgeben lassen, die Abfrage auf overpass-turbo.eu ausführen,
   Export → „raw OSM data“, als JSON in `quellen/osm/` speichern.
3. `npm run build:layouts`

## Strecke ergänzen

- **f1-circuits:** Zuordnung in `SOURCE_IDS` in `scripts/build-layouts.mjs` eintragen.
- **OpenStreetMap:** Mittelpunkt in `OSM_CENTERS` eintragen, Schritt 2 und 3 wiederholen.
  Das Skript setzt die Runde aus den Einzelstücken zusammen und nimmt die, deren Länge zur
  `lengthKm` in `circuits.json` passt (max. 8 % Abweichung, sonst wird sie übersprungen).
  Boxengassen, Kartbahnen und Motocross-Strecken werden ignoriert (`scripts/lib-osm.mjs`).

Keine offiziellen Grafiken der Serien verwenden, die sind geschützt.
- **Fertige Runde:** Führt eine Strecke über normale Straßen (wie Le Mans), findet das Skript sie nicht selbst.
  Dann die Punkte der passenden OSM-Relation in `scripts/osm-loops.json` eintragen
  (Reihenfolge in Fahrtrichtung, erster und letzter Punkt = Start/Ziel).
