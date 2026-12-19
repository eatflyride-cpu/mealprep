# Arbeitsregeln für Mealprep

## Vor der Änderung

1. Prüfe den aktuellen Branch, den Stand von main und lokale Änderungen. Erhalte fremde Änderungen.
2. Lies [Funktionsumfang](FEATURES.md) und [Roadmap](ROADMAP.md). Vergleiche den Auftrag mit den betroffenen Modulen und Tests aus [Architektur](ARCHITECTURE.md). Prüfe private und gemeinsame Abläufe getrennt.
3. Verwende vorhandene Berechnungen und Datenmodelle. Bei Abweichungen zwischen Dokumentation und Code kläre den tatsächlichen Stand und korrigiere die Dokumentation.

## Bei der Umsetzung

- Halte die Oberfläche deutsch und auf kleinen Displays bedienbar. Berücksichtige Hell- und Dunkelmodus sowie Offline-Nutzung.
- Erhalte bestehende Nutzerdaten und Backups. Teste Formatänderungen mit älteren Beispieldaten. Überschreibe keinen unlesbaren Stand und löse Synchronisationskonflikte nicht ohne die Auswahl des Nutzers auf.
- Trenne private Daten, Haushaltsdaten und den globalen Katalog. Verwende synthetische Testkonten und Beispieldaten. Keine Zugangsdaten oder privaten Exporte einchecken.
- Führe kostenpflichtige Dienste nur nach ausdrücklicher Zustimmung ein.

## Vor jeder Veröffentlichung

1. Führe die passenden Prüfungen aus [TESTING.md](TESTING.md) aus. Behebe gefundene Regressionen und wiederhole die betroffenen Tests. Dokumentiere blockierte Prüfungen.
2. Gleiche bei App-Releases Versionsanzeigen, Asset-URLs und Cache-Version ab. Reine Dokumentationsänderungen benötigen keine neue App-Version.
3. Aktualisiere [CHANGELOG.md](CHANGELOG.md), Funktionsumfang und Roadmap je Version. Prüfe Architektur und Testanleitung auf Änderungsbedarf.
4. Prüfe den Diff und den aktuellen Zielbranch. Trenne im Abschlussbericht getesteten Code, Übernahme auf main und bestätigte Live-Veröffentlichung.
