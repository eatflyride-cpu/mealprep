# Mealprep 5.3.3 · Architektur

Die Web-App wird statisch über GitHub Pages ausgeliefert. [index.html](index.html) lädt klassische JavaScript-Dateien in festgelegter Reihenfolge. Es gibt keinen Build-Schritt für die Oberfläche. Die Module teilen sich globale Bindungen. Beim Verschieben von Skripten den ersten Aufruf von render und die Initialisierung des Katalogs prüfen.

## Wegweiser

| Dateien | Aufgabe und Abhängigkeiten |
| --- | --- |
| [app.js](app.js), [ui50.js](ui50.js), [styles.css](styles.css) | Zustand s, Ansichten, Formulare, Ereignisse und Darstellung. UI50 setzt das Farbschema im Kopf der Seite und ruft die übrigen Funktionen erst später auf. |
| [data.js](data.js), [model.js](model.js), [extras.js](extras.js) | Standardrezepte, Validierung, Migration, Wochen und Durchläufe, Portionsskalierung, Einkaufslisten, Vorratsbewegungen und Tags |
| [recipe-library.js](recipe-library.js), [recipe-transfer.js](recipe-transfer.js), [recipe46.js](recipe46.js) | Filter, Sortierung, JSON-Format, Importkonflikte, strukturierte Webrezepte und Rezeptverlauf |
| [nutrition.js](nutrition.js), [catalog.js](catalog.js), [bring.js](bring.js) | Zutaten, Nährwerte, Packungspreise, Administration und öffentliche Importlinks |
| [diary.js](diary.js), [diary-ui.js](diary-ui.js) | Persönliche Ziele, Einträge, Verknüpfungen und Auswertungszeiträume |
| [analytics.js](analytics.js), [analytics-ui.js](analytics-ui.js) | Historische Werte, aggregierte Ereignisse, Rankings und CSV |
| [cloud.js](cloud.js), [households.js](households.js) | Anmeldung, privater Abgleich, Haushaltszugriff, gemeinsame Daten und Realtime |
| [versions.js](versions.js), [sw.js](sw.js), [manifest.webmanifest](manifest.webmanifest) | Lokale Sicherungen, Offline-Dateien und Installation |

## Datenwege

1. **Start und Speichern.** MealModel lädt den privaten Stand aus localStorage unter `philipp-mealprep-v2`. Die App validiert gespeicherte Daten und importierte Backups. cloud.js erweitert M.save um Tab-Prüfung, Sicherungen und geplanten Abgleich. Der lokale Versionsverlauf liegt separat im Cache Storage. Das Löschen der Websitedaten kann beides entfernen.
2. **Privater Abgleich.** Google-Anmeldung über Supabase mit PKCE. Beim ersten Verbinden wird der Ausgangsstand gewählt. Der erste Upload nutzt mealprep_data. Danach lesen und schreiben mp4_read und mp4_save den Kontostand mit Revisionsprüfung. Rezeptänderungen werden als Differenz übertragen, die übrigen privaten Daten als Block. Bei beidseitigen Änderungen pausiert die Automatik.
3. **Haushalt.** mp_household verwaltet gemeinsame Datensätze mit Mitgliedschaft, Rollen und Revisionen. Realtime und periodische Abfragen melden Änderungen. Ein eigenes Essensereignis kann über seine Referenz ins private Tagebuch übernommen werden. Keine privaten Tagebücher in den gemeinsamen Datensatz kopieren.
4. **Einkauf.** MealModel skaliert Zutaten und fasst sie zusammen. FoodCatalog.market berücksichtigt Einheiten, vorhandene Mengen und Packungen. Verbrauchskosten und Kosten ganzer Packungen getrennt ausweisen. Bring! nutzt öffentlich erreichbare Rezeptseiten.
5. **Tagebuch.** Durchlauf-ID und Platz im Wochenplan identifizieren verknüpfte Mahlzeiten. Eigene Anpassungen bleiben separat. Beim Archivieren müssen Datum und damalige Nährwerte erhalten bleiben.

## Betrieb

- Hinweise zur Einrichtung in der [README](README.md) sind historisch. Für aktuelle RPC-Namen und Datenformate den Code und die zugehörigen Migrationen prüfen.
- Der Service Worker lädt Seiten bevorzugt aus dem Netz und versionierte Dateien bevorzugt aus dem Cache. Bei Änderungen die URLs in index.html und sw.js gemeinsam aktualisieren und die Cache-Version erhöhen.
- App-Cache, privater Versionsverlauf und serverseitige Datensätze haben unterschiedliche Lebenszyklen. Eine Abmeldung entfernt lokale Daten nicht.

## Änderungen in 5.1

Die [Migration](supabase/migrations/20261219185556_mealprep_fractional_portions_v51.sql) ersetzt die Ganzzahlprüfung für Haushaltsereignisse. Beim nächsten Release die erwartete Cache-Kennung in app.js zusammen mit CACHE in sw.js ändern. Versionsmeldungen laufen über MessageChannel. Kein automatisches Neuladen bei einem Controllerwechsel.

## 5.2 · Planer

[planner52.js](planner52.js) verwendet die Rezeptfilter und Kochhistorie, prüft bis zu 24 Kandidaten mit MealAnalytics.planQuote und verändert den privaten Stand erst über save52 in app.js. Das optionale boolesche Wochenfeld frozen hat sieben Positionen. Alte Wochen ohne Feld bleiben gültig. MealModel.slots behält Mahlzeiten, batchIds und plannedCount rechnen nur frische Portionen. MealExtras.swapDays verschiebt die Markierungen mit. Keine Änderung der Haushaltsdatenbank.

## 5.3 · Privates Tagebuch

[diary53.js](diary53.js) ergänzt die Tagebuchansicht. Die optionalen Arrays favorites und templates in diary48 enthalten unabhängige Nährwertkopien. MealDiary.validate prüft sie beim Speichern und Importieren. Keine neue Haushaltstabelle oder Änderung am Backend. Vorlagen werden gemeinsam über diaryChange gespeichert. Fotoverarbeitung per BarcodeDetector oder Canvas erfolgt lokal. Der Produktabruf über die Open-Food-Facts-API v2 verwendet keine Anmeldedaten. Produktdaten vor der Übernahme kontrollieren.

## 5.3.1 · Katalogabgleich

FoodCatalog.mergeCatalog integriert den geladenen Katalog beim Rendern in die bestehende Rezeptliste. Die App speichert diese Liste beim nächsten regulären Speichern mit dem optionalen Feld catalog531. Die lokale ID bleibt für Referenzen erhalten. Bei einer belegten ID mit abweichendem privatem Inhalt erhält der globale Eintrag eine neue lokale ID. Der Erstabgleich erkennt übereinstimmende Titel, Portionszahlen, Zutatenmengen und Schritte. Die Verknüpfung übernimmt persönliche Sterne, Fotos, Tags und Notizen. Varianten erhalten eine eigene ID ohne Verknüpfung. Aus dem Katalog entfernte Einträge bleiben als lokale Rezepte erhalten. Das Limit von 3000 Rezepten bleibt bestehen.

## 5.3.2 · Vorratsübernahme

[households.js](households.js) vergleicht die Auswahl vor dem Schreiben mit dem privaten Bestand und sendet einen gemeinsamen write-Aufruf mit der Haushaltsrevision als base. Der SHA-256-Wert importRef aus Konto-, Haushalts- und Eintrags-ID bleibt beim Bearbeiten und Entnehmen erhalten. Mit dem Löschen der Kopie entfällt die Zuordnung. Kein neues Datenbankschema und keine Änderung am privaten Backup.

## 5.3.3 · Automatischer Haushaltsabgleich

[cloud.js](cloud.js) signalisiert einen bestätigten privaten Stand. [households.js](households.js) prüft Konto, lokale Freigabe, aktive Bearbeitung und Änderungen während der Anfrage. [household-sync.js](household-sync.js) vergleicht pro Eintrag den privaten Stand, den Haushaltsstand und die letzte gemeinsame Version in houseLink. Der Abgleich verwendet mp_household mit Gruppenrevision und Einzelrevisionen. Pro Aufruf sind bis zu 500 Änderungen möglich. Neue Rezepte erhalten ihre ID vom Server, daher folgt der Wochenplan beim nächsten Abruf. Private Cloud und Haushalt sind getrennte Transaktionen. Referenzen ermöglichen die Zuordnung nach einer verlorenen Antwort.

Die private Sicherung kann houseLink und Vorräte ohne Rezept mit houseName enthalten. Eine manuelle Wiederherstellung setzt die lokale Freigabe zurück. Bei einer authentifizierten Cloud-Übernahme gilt die Freigabe des eigenen Kontos. Wochenlisten stehen in weekList an einem Planeintrag, die eigene Rezeptauswahl in customPortions und customList an den geteilten Rezepten. Der private Abgleich läuft bei sichtbarer App nach Speicherung, bei Wiederverbindung und regelmäßig im Leerlauf.
