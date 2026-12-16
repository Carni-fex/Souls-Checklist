# Souls Checklist – erste Version

Transparenter HTML-Renderer für OBS mit Google-Sheets-Datenquelle.

## Dateien
- `index.html`: OBS-Overlay
- `settings.html`: Konfigurationsseite und URL-Generator
- `css/style.css`: Darstellung
- `js/app.js`: Google-Sheets-Lesen, Fortschritt, Kategorien und Scrollen
- `js/settings.js`: Konfiguration
- `template/checklist-template.csv`: CSV-Grundvorlage

## Google Sheets vorbereiten
1. Erstelle eine Google-Tabelle und importiere `template/checklist-template.csv`.
2. Benenne das Tabellenblatt `Checklist` (oder passe den Namen in den Einstellungen an).
3. Markiere die Spalte `Erledigt` und wähle **Einfügen → Kästchen**. Damit werden echte Checkboxen angelegt.
4. Optional: Die Spalte `Anzeigen` kann ebenfalls als Checkbox formatiert werden. `FALSE` blendet einen Eintrag aus.
5. Unter **Teilen → Allgemeiner Zugriff** die Option **Jeder mit dem Link – Betrachter** auswählen.
6. Die Spreadsheet-ID steht in der URL zwischen `/d/` und `/edit`.

Spaltenüberschriften werden erkannt: `Kategorie`, `Eintrag`, `Erledigt`; optional `Anzeigen`. Die Reihenfolge der Zeilen in Sheets ist die Anzeigereihenfolge. Leere Einträge werden ignoriert.

## Lokal testen
Die Anwendung verwendet JSONP über den Google Visualization Endpoint. Für den lokalen Test kann `settings.html` per lokalem Webserver geöffnet werden (empfohlen), z. B. mit `python -m http.server 8000` im Projektordner. Dann `http://localhost:8000/settings.html` öffnen.

OBS kann die fertige Overlay-URL laden, wenn die Anwendung über eine erreichbare HTTP(S)-Adresse bereitgestellt wird. Für eine Community-Version sollte der Ordner auf einem statischen Webhost (z. B. GitHub Pages) veröffentlicht werden. `file://` ist für die Weitergabe und manche Browser-API-Funktionen nicht zuverlässig.

## Hinweise / Grenzen der ersten Version
- Tabelle ist lesbar für jeden, der den Link besitzt; das Overlay hat keinen Schreibzugriff.
- Änderungen erscheinen beim nächsten Aktualisierungsintervall.
- Die automatische Kategorie-Rotation öffnet jeweils eine Kategorie; das Scrollen bewegt die gesamte Liste sanft auf und ab.
- Die Einstellungen werden im Browser der Einstellungsseite lokal gespeichert; die erzeugte URL enthält die gewählten Optionen. Schriftgröße und maximale Overlay-Breite sind konfigurierbar. Der Gesamtfortschritt wird positionsgetreu segmentiert: erledigte Einträge füllen ihre jeweiligen Abschnitte des Balkens.
- Google-Schriftarten werden online geladen. Bei fehlender Verbindung werden Serifenschriften als Fallback verwendet.
