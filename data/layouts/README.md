# Streckenlayouts

Hier liegen die Layouts als SVG- oder GeoJSON-Dateien, eine pro Strecke und Konfiguration,
z. B. `silverstone-gp.svg` oder `silverstone-moto.svg`.

In `data/circuits.json` wird die Datei beim passenden Layout eingetragen:

```json
"silverstone": { "layouts": { "gp": { "lengthKm": 5.891, "turns": 18, "geojson": "silverstone-gp.svg" } } }
```

Mögliche Quelle: das Open-Source-Repo „f1-circuits“ auf GitHub (GeoJSON, MIT-Lizenz; Lizenz vor
Nutzung prüfen). Keine offiziellen Grafiken der Serien verwenden, die sind geschützt.
