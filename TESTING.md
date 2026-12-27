# Mealprep 5.3.3 · Testplan

## Schnellprüfung

Im Repository-Stamm mit Node.js 24 getestet. Die Testskripte benötigen keine zusätzlichen npm-Pakete.

```sh
set -e
for file in *.js tests/*.cjs; do node --check "$file"; done
node tests/release49.cjs
node tests/ui50.cjs
node tests/stock532.cjs
node tests/sync533.cjs
node tests/house-ui533.cjs
```

- [release49.cjs](tests/release49.cjs) prüft unter anderem Tagebuch, Archivierung, Rücknahme, Speicherfehler, 50.000 Einträge, Schaltmonat, Cache-Grenzen, Tab-Konflikte und verspätete Sitzungsfehler.
- [ui50.cjs](tests/ui50.cjs) rendert Vorlagen mit einer vereinfachten DOM-Simulation. Geprüft werden Navigation, Darstellungseinstellungen, Wochenplan, Kochmodus, Tagebuchanzeige und Schrittfolge. Die Simulation misst keine Layouts.

## Mobiltest

In einer Python-Umgebung mit Playwright und Chromium aus dem Repository-Stamm ausführen. Die ersten beiden Befehle sind nur zur Einrichtung erforderlich.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/mobile.py
```

Der [Mobiltest](tests/mobile.py) startet selbst einen lokalen HTTP-Server, verwendet [Katalog-Testdaten](tests/catalog.json), simuliert Supabase und blockiert Service Worker. Er prüft unter anderem Haushaltsabläufe, Rezeptimport, Statistiken, Tagebuch, Editor und horizontale Überläufe bei 320, 375, 430 und 900 Pixeln. Auch die Ausgabe auf Seitenfehler prüfen.

## Manuelle Freigabeprüfung

Für den lokalen Browserlauf einen separaten Teststand mit `python -m http.server 8000 --bind 127.0.0.1` starten und [die lokale App](http://127.0.0.1:8000/) öffnen. Für Cloud-Tests ausschließlich Testkonten und synthetische Daten verwenden.

| Fall | Vorgehen und erwartetes Ergebnis |
| --- | --- |
| iPhone und Desktop | Alle sechs Bereiche, Dialoge und Bildschirmtastatur in beiden Farbschemata prüfen. Schaltflächen bleiben erreichbar. |
| Einkauf | Für 800 g Bedarf, 100 g vorhanden und 500-g-Packungen zu 1,75 € werden zwei Packungen für 3,50 € vorgeschlagen. |
| Tagebuch | Ein Rezept manuell eintragen und am selben Tag abhaken. Zusätzliche Portion ablehnen. Nach Neuladen und Archivierung bleibt eine Portion. Auch umgekehrte Reihenfolge prüfen. |
| Backup | Älteren Export im Testprofil laden, Rezepte und Wochen vergleichen. Ungültige Datei muss den vorhandenen Stand erhalten. |
| Haushalt | Mit zwei Mitgliedern Rollen, gemeinsame Liste und persönliche Übernahme prüfen. Zweiter Import desselben Ereignisses darf keinen zweiten Eintrag erzeugen. |
| Synchronisation | Auf zwei Geräten denselben Ausgangsstand ändern. Bei Konflikt muss die Auswahl vor dem Überschreiben erfolgen. |
| Offline und Update | Online vollständig laden, Service Worker aktivieren, offline neu öffnen, lokal ändern, wieder verbinden. Nach Update Versionsanzeige, Daten und Cache prüfen. |

## Prüfstand bei Erstellung

Am Code-Stand 39c0382 wurden Syntaxprüfung und beide Node-Testreihen bestanden. Der Mobiltest blieb mangels lauffähigem Chromium offen. Echte Geräte, produktive Datenbank, Push-Zustellung und Live-Auslieferung wurden damit nicht bestätigt. Bekannte fachliche Einschränkungen stehen in [FEATURES.md](FEATURES.md).

Für neue Prüfungen Commit, Umgebung, Ergebnis und offene Punkte festhalten. Bei Fehlern Reproduktionsschritte und erwartetes Verhalten ergänzen.

## Prüfstand 5.1

Syntax und beide Node-Reihen bestanden. Zusätzliche Simulationen prüfen Haushaltsaufteilung 1,3 und 0,7, Dezimalereignisse, Einkaufshaken und Versionsnotizen. Die SQL-Prüfung mit temporärer Tabelle ergab 2,0 und wies eine Nullportion ab. Die neue Regel ist in Supabase validiert. Der Mobiltest konnte ohne Chromium nicht starten.

Offen bleiben der vollständige Durchlauf mit zwei Konten bis ins Tagebuch, echte Display- und Tastaturtests sowie Offline- und Update-Tests. Für den Versionswechsel eine 5.1-Seite geöffnet lassen und einen neueren Worker aktivieren. Vor Bestätigung darf kein Neuladen erfolgen. Mit offenem Formular muss der Wechsel blockiert bleiben.

## 5.2

Node-Tests in tests/ui50.cjs prüfen Fixierungen, unerfüllbares Proteinminimum, reine Tiefkühlwoche, Backup, Tausch und gemischte Kochmengen. Im Browser noch prüfen, ob Tagesziele übernommen werden, fixierte Tage nach Filterwechsel erhalten bleiben, Abbrechen keine Daten ändert und eine neue Woche nach Neuladen offline erhalten bleibt. Chromium fehlt in der Testumgebung.

## 5.3

Die Node-Simulation prüft EAN-13 anhand synthetischer Strichbreiten, falsche Prüfziffern, Nährwertumrechnung, Favoritenduplikate, Vorlagen, Kopien, Backup-Import und einen Zielwechsel während der Woche. Chromium fehlt weiterhin.

Noch am Gerät testen:

1. Barcode auf iPhone fotografieren, Nummer kontrollieren, einmal manuell eingeben und Produkt mit der Verpackung vergleichen. Für 250 g muss der 100-g-Wert mit 2,5 multipliziert werden.
2. Ohne Netz Abruf versuchen. Fehlermeldung und manuelle Eingabe prüfen. Bereits gespeicherte Favoriten verwenden.
3. Frühstück mit zwei Einträgen als Vorlage speichern, morgen übernehmen, einen Eintrag bearbeiten. Original, Vorlage und Wochenplan müssen unverändert bleiben.
4. App neu laden und über ein zweites Testgerät die Synchronisation der Vorlagen und Favoriten prüfen.

## 5.3.1

Die Node-Simulation prüft mehrfachen Katalogabruf, neue globale Rezepte, Herkunftsfilter, Notizen, Sterne, Favoriten, Einkaufsberechnung, Varianten, Backup und ID-Kollisionen. Optional eine einzelne Katalog-Rezeptdatei als MEALPREP_SAMPLE an tests/ui50.cjs übergeben.

Offen am Gerät: Nach der Anmeldung unter „Alle Wochen“ und „Global“ suchen, eine Woche planen und offline erneut öffnen. Auf einem zweiten Gerät Notizen, Varianten und Anzahl der Treffer nach dem Abgleich prüfen.

## 5.3.2

- [stock532.cjs](tests/stock532.cjs) simuliert Vorschau, Auswahl, Übernahme, Bearbeitung, Duplikate, Offlinebetrieb, Leserechte und Änderungen am privaten Bestand. Syntax und alle drei Node-Tests bestanden.
- Mobiltest blockiert, Chromium fehlt und der Download lieferte HTTP 403. Auf dem Gerät noch prüfen, ob eine zweite Person die ausgewählten Portionen sieht und ob ein zwischenzeitlich geänderter Haushaltsstand das Schreiben verhindert.

## 5.3.3

- [sync533.cjs](tests/sync533.cjs) simuliert zwei Mitglieder, alle vier Bereiche, erneut gesendete Änderungen, konkurrierende Vorratsbuchungen, Leserechte, zusätzliche Tagesgerichte und die Übernahme älterer Daten.
- [house-ui533.cjs](tests/house-ui533.cjs) prüft in einer DOM-Simulation Aktivierung, Folgeabgleiche mit Einkaufsberechnung, stabilen Endstand und Trennen der Verbindung.
- Der Mobiltest konnte ohne Chromium nicht starten. Noch offen ist der Test mit zwei angemeldeten Geräten. Mit synthetischen Konten je einen Haushalt bestätigen, offline entnehmen, auf dem zweiten Gerät die gleiche Charge ändern, wieder verbinden und die Konfliktauswahl kontrollieren. Danach trennen und prüfen, dass neue Änderungen privat bleiben.
