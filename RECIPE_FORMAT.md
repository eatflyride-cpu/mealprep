# Mealprep-Rezeptdateien (Version 1)

UTF-8 JSON. Ein oder mehrere Rezepte in `recipes`. Exportiert werden nur Rezepte, keine Wochen, Vorräte, Favoriten oder Trackingdaten. Notizen, Bewertungen und Fotos sind enthalten. Die Vorlage kann in der App heruntergeladen werden.

```json
{
  "format": "mealprep-recipes",
  "version": 1,
  "recipes": [
    {
      "id": "beispiel-rezept",
      "name": "Beispiel: Skyr mit Beeren",
      "cat": "Vegetarisch",
      "portions": 2,
      "kcal": 200,
      "protein": 26,
      "kh": 20,
      "fat": 1,
      "cost": 3.2,
      "ingredients": [
        {
          "name": "Skyr natur",
          "qty": 500,
          "unit": "g",
          "cost": 2
        },
        {
          "name": "Beeren (TK)",
          "qty": 200,
          "unit": "g",
          "cost": 1.2
        }
      ],
      "steps": [
        "Beeren im Kühlschrank auftauen.",
        "Skyr und Beeren auf zwei Schüsseln verteilen."
      ],
      "meta": "5 Min. (+ Auftauzeit)",
      "extra": "",
      "storage": "Gekühlt aufbewahren und zeitnah essen.",
      "allergens": "Milch",
      "note": "",
      "rating": 0,
      "photo": ""
    }
  ]
}
```

Pflichtfelder je Rezept: `name`, `portions` (1–100, ganzzahlig), `ingredients` (mindestens eine Zutat mit `name`, `qty` > 0, `unit`), `steps` (mindestens ein Text). `id` optional; eindeutige ID aus Buchstaben, Ziffern, Bindestrich, Unterstrich. `cat` optional. `kcal`, `protein`, `kh`, `fat` sind pro Portion; `cost` und Zutatenkosten in EUR für das gesamte Basisrezept. Mengen gelten für das Basisrezept. Unbekannte Nährwerte/Kosten: `null` oder weglassen. `photo` optional als JPEG/PNG/WebP Data-URL, `rating` 0–5. Import prüft vor dem Speichern; Duplikate nach ID oder Name können übersprungen, kopiert oder ersetzt werden. Mehrdeutige Treffer werden beim Ersetzen übersprungen.

Seit App 2.3 optional `tags`: Array aus bis zu 50 nichtleeren Strings (je maximal 40 Zeichen). Beispiel: `"tags": ["High Protein", "Ofengericht"]`. Formatversion bleibt 1; frühere Dateien ohne Tags bleiben kompatibel.

Seit App 2.4 optional `prepMinutes` und `cookMinutes`: ganze Minuten (0–10080) oder `null`, bezogen auf das Basisrezept. Gesamtzeit = Summe, nur wenn beide Werte bekannt sind. `timeEstimated` (boolean, optional) kennzeichnet geschätzte Zeiten. Garzeit ist die verbleibende Zeit des Kochablaufs nach Vorbereitung, parallele Schritte nicht doppelt zählen; Auftauen über Nacht und Abkühlen sind nicht enthalten. Alte Dateien ohne Zeitfelder bleiben kompatibel.
