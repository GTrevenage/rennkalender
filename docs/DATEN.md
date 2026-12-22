# Datenformat

Alles, was die Seite anzeigt, steht in `data/`. Die Seite rechnet Wertungen selbst aus,
du musst also nur Termine und Ergebnisse pflegen.

```
data/
  seasons.json           aktuelle Saison + welche Serien angezeigt werden
  series.json            Name, Farbe, Punkteschema je Serie
  circuits.json          alle Strecken (einmal), mit Zeitzone und Layouts
  layouts.json           Streckenumrisse als SVG-Pfade (erzeugt, nicht von Hand bearbeiten)
  layouts/               Lizenz und Anleitung zu den Layouts
  2027/
    f1/ motogp/ wec/
      calendar.json      Rennwochenenden
      teams.json         Teams mit Fahrern
      results.json       Ergebnisse je Rennen
```

## calendar.json

```jsonc
{
  "id": "wec-2027-05-le-mans",
  "round": 5,
  "name": "24 Stunden von Le Mans",
  "circuit": "la-sarthe",          // Schlüssel aus circuits.json
  "layout": "gp",                  // gp = Autostrecke, moto = Motorradvariante
  "start": "2027-06-09",
  "end": "2027-06-13",
  "format": "endurance",           // standard | sprint | endurance
  "status": "scheduled",           // scheduled | tentative | cancelled
  "notes": ["Rennen 12.–13. Juni"],
  "sessions": [ { "name": "Rennen", "start": "2027-06-12T14:00:00Z" } ],
  "pointsScale": "race24h"         // nur WEC: Punkttabelle fürs Hauptrennen (race, race8h, race24h)
}
```

Session-Zeiten immer mit Zeitzone (`Z` oder `+02:00`), dann zeigt die Seite sie in der
Zeit des Besuchers und in Ortszeit an.

## results.json

Am einfachsten über die Eingabeseite (`npm run dev`, dann `/eingabe.html`). Von Hand geht es so:

```jsonc
{
  "motogp-2027-01-buriram": {
    "sprint": [ { "pos": 1, "driver": "Name", "team": "ducati-lenovo" } ],
    "race":   [ { "pos": 1, "driver": "Name", "team": "ducati-lenovo" },
                { "pos": 22, "driver": "Name", "team": "lcr", "classified": false } ]
  }
}
```

- `points` ist optional. Ohne `points` gilt das Punkteschema aus `series.json`.
- `classified: false` = Ausfall, gibt 0 Punkte.
- `team` muss eine ID aus `teams.json` sein, sonst meldet `npm run validate` einen Fehler.

## WEC

Die WEC hat zwei Klassen (`hypercar`, `lmgt3`), die getrennt gewertet werden. Positionen sind
**Klassenpositionen**. Jedes Auto bekommt einen eigenen Eintrag, die Crew als `drivers`-Liste:

```jsonc
"wec-2027-05-le-mans": {
  "hyperpole": [ { "pos": 1, "car": "#8", "team": "toyota", "drivers": ["A", "B", "C"] },
                 { "pos": 1, "car": "#92", "team": "manthey", "drivers": ["D", "E", "F"] } ],
  "race": [ { "pos": 1, "car": "#8", "team": "toyota", "drivers": ["A", "B", "C"] },
            { "pos": 2, "car": "#7", "team": "toyota", "drivers": ["G", "H", "I"] } ]
}
```

- Punkte: 6-Stunden-Rennen 25–1, 8/10 Stunden und 1812 km 38–2, Le Mans 50–2 (über `pointsScale`
  im Kalender), dazu 1 Punkt für die Hyperpole jeder Klasse.
- Herstellerwertung Hypercar: Pro Rennen zählen die 2 bestplatzierten Autos jedes Herstellers
  (`manufacturerCars` in `series.json`).
- LMGT3: Teams und Fahrer werden gewertet. In `teams.json` stehen bis zur Nennliste 2027 die
  Hersteller als Platzhalter (`"placeholder": true`); danach durch die echten Teams ersetzen.

## Nach jeder Änderung

```
npm run check
```
