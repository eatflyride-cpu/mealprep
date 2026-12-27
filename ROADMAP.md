# Mealprep · Roadmap ab 5.0

Planungsstand nach dem [Funktionsabgleich](FEATURES.md). Die Nummern ab 5.1 sind Vorschläge. Eine Aufgabe gilt erst nach Umsetzung und Prüfung als erledigt.

## 5.1 · Bedienkomfort und Qualität

- [ ] Mobile Breiten, Tastatur, Dialoge und beide Farbschemata prüfen. Überläufe und Kontrastprobleme beheben.
- [ ] Dezimalportionen zwischen Haushaltsplan, Server, Statistik und Tagebuch durchgängig unterstützen. Testfall mit 1,3 und 0,7 Portionen bei insgesamt zwei Portionen.
- [x] Rückgängig-Funktion über Vorratsbuchungen hinaus erweitern und Ladezustände vereinheitlichen.
- [ ] Update-Hinweis und Versionsänderungen in der App anzeigen. Offene Eingaben beim Wechsel schützen.
- [ ] Offline-Start, Wiederverbindung und Versionswechsel im Browser prüfen.
- [x] Projektwissen und Entwicklungsregeln im Repository festhalten.

Umgesetzt, aber noch nicht vollständig am Gerät geprüft sind die Dezimalportionen, mobile Layoutanpassungen und der Update-Hinweis mit Bestätigung. Siehe [Prüfstand](TESTING.md).

## Weitere geplante Versionen

| Ziel | Neue Funktionen | Abnahmekriterium |
| --- | --- | --- |
| 5.2 Wochenplangenerator (implementiert, Mobiltest offen) | Rezeptfilter, Ziele, Zeit, Budget, Ausschlüsse, Kochhistorie und Tiefkühlportionen kombinieren | Fixierte Gerichte bleiben beim Neuberechnen stehen. Unerfüllbare Vorgaben und fehlende Preise werden sichtbar. |
| 5.3 Ernährungstagebuch (implementiert, Geräte- und Live-Test offen) | Barcode und Open Food Facts, Favoriten, zuletzt verwendet, Kopieren, Vorlagen und Wochenbudget | Eine gespeicherte Mahlzeit lässt sich auf einen anderen Tag kopieren und unabhängig bearbeiten. |
| 5.3.1 Rezeptbuch (implementiert, Gerätetest offen) | Katalog direkt einbinden | Neue Standardrezepte ohne Kopieren einplanen und persönliche Anpassungen erhalten. |
| 5.3.2 Vorrat (implementiert, Gerätetest offen) | Private Vorräte gesammelt übernehmen | Gemeinsame Bestände ohne erneutes Abtippen anlegen |
| 5.3.3 Haushaltsabgleich (implementiert, Gerätetest offen) | Vorrat, Einkauf, Wochenplan und Rezepte automatisch abgleichen | Zwei Mitglieder prüfen Einträge, Entnahmen und Konflikte nach dem Wiederverbinden |
| 5.4 Haushalt | Wünsche, Abstimmung, Einkaufszuständigkeiten, persönliche Ausschlüsse und optionale automatische Tagebuchübernahme | Wiederholter Abgleich erzeugt keine doppelten Einträge. Private Ziele bleiben privat. |
| 5.5 Körperentwicklung | Gewicht, Körperfett, Muskelmasse, Trainings- und Ruhetage sowie langfristige Zielerreichung | Frühere Messungen und Ziele bleiben nach Änderungen nachvollziehbar. |
| 5.6 Erinnerungen | Individuell aktivierbare Hinweise für Kochen, Auftauen, Vorrat, Einkauf und Tagebuch | Zustellung bei geschlossener App je unterstützter Plattform prüfen und Einschränkungen anzeigen. |
| 5.7 Zutatenbestand | Dauerhafte Mengen, Mindestbestand, Resteverwertung und Rezeptvorschläge | Bei 800 g Bedarf, 100 g Vorrat und zwei gekauften 500-g-Packungen bleiben nach Verbrauch 300 g. |
| 5.8 Rezeptassistenz | Foto- und Screenshotimport, Alternativen, Varianten, Tags und Ähnlichkeitserkennung | Vorschläge vor Übernahme prüfen und korrigieren können. |
| 5.9 Releaseprüfung | Performance, Datenintegrität, Berechtigungen und Regressionen | Ergebnisse und offene Risiken gemäß [Testplan](TESTING.md) festhalten. |
| 6.0 Planungsassistent | Vorgaben in Alltagssprache mit Wochenplan, Einkauf, Kochablauf und persönlichen Portionen verbinden | Vorschau mit Kosten, Mengen und Zielabweichungen vor dem Speichern. |

Die frühere Planung für Einkauf und Statistik ist durch diese Liste ersetzt. Bestehende Packungsberechnungen und Auswertungen weiterverwenden.
