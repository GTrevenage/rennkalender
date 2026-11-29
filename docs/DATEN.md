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
  "pointsMultiplier": 2            // nur WEC, gilt fürs Hauptrennen
}
```

Session-Zeiten immer mit Zeitzone (`Z` oder `+02:00`), dann zeigt die Seite sie in der
Zeit des Besuchers und in Ortszeit an.

## results.json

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
- WEC: Pro Hersteller das bestplatzierte Auto eintragen (vereinfachte Herstellerwertung).
  Fahrer kannst du als „Fahrer A / Fahrer B / Fahrer C“ eintragen.

## Nach jeder Änderung

```
npm run check
```
