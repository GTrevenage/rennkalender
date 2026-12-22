# Rennkalender

Interaktiver Kalender für **Formel 1, MotoGP und WEC**: alle Rennwochenenden einer Saison,
Detailseiten mit Strecke und Zeitplan, Teams und automatisch berechnete Wertungen.

Reines HTML, CSS und JavaScript (ES-Module), **ohne Build-Schritt und ohne Abhängigkeiten**.
Die Daten liegen als JSON in `data/` (Format: [docs/DATEN.md](docs/DATEN.md)).

## Loslegen

Voraussetzung: [Node.js](https://nodejs.org) ab Version 20.

```bash
npm run dev        # Seite lokal starten → http://localhost:5173
npm run check      # Daten prüfen + Tests laufen lassen
npm run fetch:f1   # F1-Sessionzeiten und Ergebnisse von der Jolpica-API holen
npm run build:layouts  # Streckenumrisse aus quellen/ (f1-circuits + OpenStreetMap) erzeugen
```

Die Seite einfach per Doppelklick als Datei zu öffnen klappt nicht, weil der Browser
JSON-Dateien dann nicht laden darf. Deshalb `npm run dev`.

## Ergebnisse eintragen (MotoGP, WEC)

`npm run dev` starten und http://localhost:5173/eingabe.html öffnen: Rennen wählen, Fahrer in
Zielreihenfolge bringen, speichern. Danach wie gewohnt mit Git hochladen.
Auf der veröffentlichten Website ist das Eintragen abgeschaltet.

## Aufbau

```
index.html             Grundgerüst der Seite
css/base.css           Design „Rennprogramm“
assets/                Papiertextur und Schriften (SIL Open Font License)
eingabe.html           lokale Eingabeseite für Ergebnisse (js/eingabe.js)
manifest.webmanifest   macht die Website als App installierbar
js/main.js             Start, Zustand, Router (#/kalender, #/rennen/<id>, #/teams, #/wertung/<serie>)
js/lib/                Logik ohne DOM: Daten laden, Datum, Wertung, .ics-Export
js/views/              Ansichten: Kalender, Detail, Teams, Wertung, Saisonband
data/                  alle Inhalte als JSON
scripts/               Dev-Server, Datenprüfung, F1-Import
tests/                 Tests für Wertung, Datenmodell, Import
vorlagen/workflows/    GitHub-Actions-Vorlagen (vor dem ersten Push nach .github/workflows/ verschieben)
```

## Datenquellen

| Serie  | Termine                 | Zeiten & Ergebnisse                                   |
|--------|-------------------------|-------------------------------------------------------|
| F1     | `calendar.json`         | automatisch über Jolpica (`npm run fetch:f1`)          |
| MotoGP | `calendar.json`         | von Hand in `results.json` (keine freie API)          |
| WEC    | `calendar.json`         | von Hand in `results.json` (keine freie API)          |

## Veröffentlichen

1. Die Dateien aus `vorlagen/workflows/` nach `.github/workflows/` verschieben.
2. Repository auf GitHub anlegen und den Ordner pushen.
3. Repo → Settings → Pages → Source: **GitHub Actions**.
4. Jeder Push auf `main` prüft die Daten und veröffentlicht die Seite.
   Der Workflow „F1-Daten aktualisieren“ läuft jeden Montag und committet neue Ergebnisse.

## Offene Punkte

- [x] Streckenlayouts für 43 von 44 Strecken (`npm run build:layouts`, siehe `data/layouts/README.md`)
- [ ] Layout für Adelaide (neuer Stadtkurs, noch nicht in OpenStreetMap)
- [x] Streckendaten vollständig (Länge und Kurven für alle 44 Strecken)
- [ ] Fahrer in `teams.json` eintragen, sobald die Aufstellungen 2027 fix sind
- [x] WEC: Punkteregeln (6 h / 8–10 h / Le Mans, Hyperpole, beste 2 Autos je Hersteller) und Klassen Hypercar + LMGT3
- [ ] WEC: LMGT3-Teams und Fahrercrews eintragen, sobald die Nennliste 2027 erscheint
- [ ] MotoGP: Session-Zeiten pflegen
- [x] Design „Rennprogramm“ (Zeitungspapier, Schriften lokal in `assets/fonts`)

Stand der Termine: offizielle Kalender von F1, MotoGP und FIA WEC, Ende November 2026 (teils vorläufig).
Inoffizielles Fanprojekt, nicht mit den Serien verbunden.
