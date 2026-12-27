# Mealprep 5.3.3 · Funktionsumfang

Diese Übersicht beschreibt den Code von Version 5.1. Der [Ausbauplan](ROADMAP.md) führt offene Punkte. Die tatsächliche Verfügbarkeit der Cloud-Funktionen hängt von der Supabase-Konfiguration ab.

## Privater Bereich

| Bereich | Verfügbare Funktionen |
| --- | --- |
| Start und Bedienung | Nächste offene Mahlzeit, Wochenfortschritt, Plankosten, Tageswerte, Schnellzugriffe, sechs Navigationsbereiche, Hell-, Dunkel- und Systemmodus |
| Wochenplan | Benannte Wochen ohne feste Kalenderbindung, freie Tage, Kochmengen, Reserven, Tagesleiste, Tauschen per Griff oder Menü, Wochenwechsel per Wischgeste, gekocht und gegessen markieren, wiederholen, archivieren und löschen |
| Rezeptbuch | Erstellen, kopieren, bearbeiten, löschen, Fotos, Favoriten, Sterne, Notizen, Tags, Rezeptverlauf und Wiederherstellung |
| Suche | Name, Zutaten, Kategorien, Tags, Grenzwerte für Zeit, Preis, Bewertung, Zutatenzahl, Kalorien, Protein und Proteindichte. Sortierung auch nach Kochhäufigkeit und letzter Zubereitung |
| Import und Export | JSON-Einzel- und Mehrfachimport mit ID- und Namensabgleich, JSON-Export, strukturierte Webrezepte per URL oder HTML, Zuordnung eindeutiger Zutaten und Aliasse |
| Katalog | Standardrezepte, eigene Kopien, Nährwertsuche, persönliche Zutaten, Einheitengewichte, Packungspreise, automatische Nährwert- und Kostenschätzung bei ausreichenden Angaben. Globale Pflege abhängig von Berechtigungen |
| Kochen | Skalierte Zutaten, Schrittvorschau und Umsortieren im Editor, einzelne Schritte anspringen und abhaken, Timer mit Voreinstellungen, Kochvorgänge protokollieren |
| Einkauf | Woche, Einzelrezept oder eigene Auswahl, Mengen zusammenfassen, vorhandene Teilmengen abziehen, Packungen aufrunden, Kosten schätzen, abhaken, offene Liste kopieren, tatsächliche Wochenkosten erfassen |
| Gefrierschrank | Portionen und Einfrierdatum, Qualitätsrichtwerte, Such- und Sortierfunktionen, Entnahme, Ergänzung, Entsorgung, Verlauf und Rücknahme geeigneter Buchungen |
| Tagebuch | Manuelle Einträge, Katalog und Rezeptportionen, Mahlzeitengruppen, datierte Ziele für kcal, Protein, Kohlenhydrate und Fett, verknüpfte Wochenplanportionen, Rückfragen bei möglichen Doppelungen, Tages-, Wochen- und Monatsansicht, CSV |
| Statistik | Zeitraumfilter, Kostenvergleich Soll/Ist, Preisverlauf, Warengruppen, Makros, Kosten je 100 g Protein, Rezeptbewertungen und Kochhäufigkeit, Lagerdauer, bekannte Verlustwerte, Archiv und CSV |
| Daten | Lokale Nutzung, Offline-Cache, Backup-Import und -Export, lokaler Versionsverlauf, optionale Google-Anmeldung, Cloud-Abgleich und Konfliktauswahl |

## Gemeinsame Haushalte

Über **Haushalte → Haushalt auswählen → Automatisch synchronisieren** lässt sich nach einer Bestätigung ein Haushalt mit dem privaten Konto verbinden. Dafür sind Schreibrechte und ein eingerichteter Cloud-Abgleich erforderlich. Die Verbindung lässt sich in der Haushaltsübersicht trennen. Beide Stände bleiben dabei erhalten.

- Vorräte einschließlich Entnahmen, Einfrierdatum und aufgebrauchter Portionen. Bei gelöschten Haushaltsvorräten bleibt der private Verlauf erhalten.
- Einkauf einschließlich eigener Artikel, Rezeptauswahl der eigenen Liste und Haken der Wochenlisten. Die Vorschau für ein Einzelrezept, persönliche Preise und Teilvorräte bleiben privat.
- Wochenplanung mit Gerichten, Einfriermarkierung und Kochmenge. Weitere Gerichte am selben Tag erscheinen privat in einer zusätzlichen Woche. Portionsaufteilungen zwischen Mitgliedern bleiben im Haushalt.
- Eigene und verwendete Rezepte mit Namen, Basisportionen, Zutaten, Gewürzen und Schritten. Gelöschte Haushaltsrezepte bleiben privat verfügbar. Fotos, Bewertungen, Notizen und Tagebuch werden nicht geteilt.
- Der Abgleich läuft bei geöffneter App nach erfolgreicher Cloud-Synchronisierung. Bei abweichenden Änderungen lässt sich der gewünschte Stand im Haushalt wählen.

### Manuelle Übernahme ohne automatischen Abgleich

- Unter **Vorrat → Aus Privat übernehmen** können Mitglieder mit Schreibrechten online bis zu 500 private Gefrierschrank-Einträge auf einmal kopieren. Gericht, Portionen und Einfrierdatum werden geteilt. Notizen, Rezepte und Verlauf bleiben privat. Beide Bestände bleiben unabhängig.
- Bereits übernommene Einträge werden ausgeblendet, solange die Kopie im Haushalt existiert. Gleicher Name und gleiches Datum bei anderen Einträgen erfordern eine bewusste Auswahl.

- Mehrere Haushalte, Einladungen, Mitgliedsrollen, Berechtigungen und Aktivitätsverlauf.
- Geteilte Rezepte, Wochenpläne, Portionsaufteilung, Übernahme der Zutaten in den Einkauf, gemeinsame Liste und Gefrierschrank.
- Haushaltspreise, Listenbudget, Kassenbeträge, Koch- und Essensereignisse, Portionen und bekannte Verbrauchskosten je Mitglied.
- Eigene Essensereignisse lassen sich gezielt ins private Tagebuch übernehmen. Änderungen werden online über Realtime und regelmäßige Abfragen abgeglichen.

## Grenzen im Alltag

- Teilmengen gelten für die Einkaufsliste. Packungsüberschüsse werden nicht automatisch als dauerhafter Zutatenbestand gebucht.
- Bring! verwendet öffentliche Rezeptdaten. Für gefilterte oder gerundete Mengen die offene Packungsliste kopieren.
- Haushaltsplan und Essensereignisse unterstützen Dezimalportionen ab 0,01. Der Import ins eigene Tagebuch bleibt manuell.
- Tagebuchdurchschnitte beziehen sich auf erfasste Tage mit bekannten Werten. Die Mealprep-Statistik und das persönliche Tagebuch haben unterschiedliche Datenquellen.
- Qualitätsrichtwerte sind keine Haltbarkeitsgarantie. Timer und Vorratshinweise bieten keine zuverlässigen Hintergrundbenachrichtigungen.

## Bedienhilfen ab 5.1

Einkaufshaken der privaten Liste lassen sich sieben Sekunden lang zurücknehmen. Konto und Haushalt zeigen laufende Ladevorgänge an. Die Einstellungen enthalten Versionsnotizen. Ab 5.1 erkennt die App neue Service-Worker-Versionen und bietet einen bestätigten Neustart an.

## 5.2 · Plan → Woche generieren

Erstellt eine private Woche mit einer Mahlzeit pro Tag ab Montag. Die Gerichtezahl ist ein Wunsch. Optional gelten Obergrenzen für kcal je Portion, Packungskosten und Kochzeit sowie ein Proteinminimum je Portion. Ein Drittel der aktuellen Tagesziele lässt sich als editierbarer Startwert einsetzen. Kommagetrennte Ausschlüsse prüfen Titel, Zutaten und Freitext per Textsuche. Das ist keine Allergieprüfung.

Haken fixieren Gerichte für den nächsten Vorschlag. Die Suche bevorzugt Tiefkühlbestand und auf Wunsch länger nicht gekochte Gerichte. ❄ kennzeichnet eine vorhandene Portion. Der Bestand wird weder reserviert noch automatisch entnommen. Bei mehreren Wochen und Wiederholungen selbst prüfen. Beim Wechsel eines Gerichts im Editor entfällt dessen Markierung.

Die Vorschau kalkuliert ganze Packungen ohne Freitext und einmal die Rezeptzeit je frisch gekochtem Gericht. Bei aktivem Limit werden Vorschläge mit unbekanntem entsprechenden Wert verworfen. Die begrenzte Suche kann eine mögliche Kombination übersehen. Erst die Bestätigung legt eine neue Woche an.

## 5.3 · Tagebuch

- Barcode mit Kamera oder Foto erfassen oder Nummer eintippen. Für EAN-8 und EAN-13 gibt es einen lokalen Bildleser. Die Suche sendet die Nummer erst nach Bestätigung an [Open Food Facts](https://world.openfoodfacts.org/) (ODbL). Bezugsgröße 100 g oder 100 ml wählen, Packungsangaben prüfen und Menge anpassen.
- „Merken“ speichert einen Eintrag als Favorit. Unter „Favoriten & Vorlagen“ stehen auch die letzten zehn unterschiedlichen Einträge. Gespeicherte Einträge funktionieren ohne Netz.
- „Als Vorlage“ speichert alle Einträge einer Mahlzeitengruppe am gewählten Tag. Am Zieltag die Vorlage öffnen und die zusätzlichen Buchungen bestätigen. „Kopieren“ übernimmt einen einzelnen Eintrag für ein frei wählbares Datum. Kopien sind unabhängig und behalten die erfassten Gesamtwerte.
- Die Wochenansicht summiert die an jedem Tag geltenden Kalorienziele und zieht bekannte Werte ab. Fehlende Einträge können den Rest zu hoch erscheinen lassen. Fehlt ein Ziel, wird kein Rest ausgewiesen.

## 5.3.1 · Gemeinsame Rezeptansicht

Unter „Rezepte“ stehen nach dem Katalogabruf auch globale Gerichte direkt für Wochenplan, Einkauf, Kochmodus und Tagebuch bereit. „Alle“, „Global“, „Eigene“ und „Favoriten“ kombinieren sich mit der Wochenwahl, Suche und den Rezeptfiltern. Für die vollständige Liste „Alle Wochen“ wählen und Filter zurücksetzen.

„Eigene Variante erstellen“ öffnet eine unabhängige Kopie. Sterne, Notizen und Favoriten am globalen Gericht bleiben persönlich. Der Katalog bleibt für die Verwaltung verfügbar. Offline ist der zuletzt geladene Stand verfügbar.
