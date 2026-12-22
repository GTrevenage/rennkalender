# CLAUDE.md – Rennkalender

Interaktiver Rennkalender für Formel 1, MotoGP und WEC (Saison 2027). Inoffizielles Fanprojekt,
läuft über GitHub Pages (Repo `GTrevenage/rennkalender`).

## Zusammenarbeit

- Antworten und Erklärungen auf Deutsch, eher mittellang, ohne lange Einleitung und ohne Emojis.
- Ich (Projektinhaber) habe Grundkenntnisse in Python, bin aber neu in JavaScript und Webentwicklung:
  neue Konzepte kurz und grundlegend erklären, bevor oder während du sie einsetzt.
- Bei Unklarheiten oder größeren Entscheidungen (Struktur, Datenformat, neue Abhängigkeit) erst kurz fragen.
- Code-Kommentare auf Deutsch. Bezeichner (Variablen, Funktionen, JSON-Schlüssel) bleiben Englisch.
- Commit-Nachrichten auf Deutsch, kurz, im Stil der bisherigen („Streckenlayouts für 29 Strecken“).

## Grundregeln des Projekts

- **Reines HTML, CSS und JavaScript (ES-Module), kein Build-Schritt, keine Abhängigkeiten.**
  Keine npm-Pakete, Frameworks oder Bundler einführen, ohne vorher zu fragen.
- Logik ohne DOM gehört nach `js/lib/`, Ansichten nach `js/views/`. Routing steckt in `js/main.js`
  (`#/kalender`, `#/rennen/<id>`, `#/teams`, `#/wertung/<serie>[/<klasse>]`).
- Wertungen werden im Browser berechnet (`js/lib/standings.js`), nie von Hand in die Daten schreiben.
- Keine offiziellen Grafiken oder Logos der Serien verwenden (geschützt).

## Design „Rennprogramm“

Die Seite sieht aus wie ein gedrucktes Programmheft auf Zeitungspapier. Neue Ansichten in diesem Stil bauen,
größere Änderungen am Look vorher absprechen.

- Alles steht in `css/base.css`; Farben und Schriften als CSS-Variablen unter `:root` (`--paper`, `--ink`, `--mute`, `--head`).
- Schriften: Anton für Überschriften und große Zahlen, Archivo für Text. Sie liegen lokal in `assets/fonts/`,
  nichts von Google-Servern laden.
- Serienfarben kommen aus `data/series.json` (`color`, dazu `onColor` für Schrift darauf) und werden über
  `seriesVars()` als `--c` und `--on` gesetzt, nicht fest ins CSS schreiben. Sparsam einsetzen:
  vollflächig nur im Header der Startseite und bei den Team-Überschriften (Klasse `druck`).
- Schwarze Linien statt Schatten, keine runden Ecken (Ausnahme: Rundennummer), Tabellen auf aufgehelltem Papier.
- Bewusst nur ein helles Design, kein Dunkelmodus.
- Wiederverwendbare Bausteine (Serien-Label, Rundennummer, Strecken, Filter) stehen in `js/views/parts.js`.
- Muss auf dem Handy funktionieren: bei 375 px Breite prüfen, die Seite darf nicht seitlich scrollen.

## Befehle (Node.js ab 20)

```bash
npm run dev            # lokaler Server → http://localhost:5173
npm run check          # Datenprüfung + Tests – nach JEDER Änderung ausführen
npm run fetch:f1       # F1-Zeiten und -Ergebnisse von der Jolpica-API holen
npm run build:layouts  # Streckenumrisse aus quellen/ neu erzeugen
```

Die Seite funktioniert nicht per Doppelklick auf `index.html` (JSON darf dann nicht geladen werden).

## Daten

- Format ist in `docs/DATEN.md` beschrieben – vor Änderungen an `data/` lesen und bei
  Formatänderungen mit aktualisieren.
- `data/layouts.json` wird erzeugt, **nicht von Hand bearbeiten** (siehe `data/layouts/README.md`).
- `quellen/` ist in `.gitignore` und wird nicht hochgeladen (Rohdaten für die Layouts).
- Session-Zeiten immer mit Zeitzone angeben (`Z` oder `+02:00`).
- F1 wird automatisch aktualisiert (Workflow `update-f1.yml`, montags). MotoGP und WEC werden von Hand gepflegt.
- Termine und Ergebnisse nicht aus dem Gedächtnis eintragen: Quelle nennen oder nachfragen.

## Veröffentlichung

- Jeder Push auf `main` führt `npm run check` aus und veröffentlicht über `.github/workflows/deploy.yml`.
  Schlägt `check` fehl, wird nichts veröffentlicht.
- Vor einem Push also immer lokal `npm run check` laufen lassen.

## Offene Punkte

Stehen in der README unter „Offene Punkte“. Erledigtes dort abhaken.
