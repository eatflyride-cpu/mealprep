# Mealprep 3.1

## Bereitstellung auf GitHub Pages
Die Dateien aus diesem Ordner (inklusive assets/) in das bestehende Repository übernehmen. index.html muss im Hauptordner liegen. Die bisherige Pages-Konfiguration bleibt bestehen. Kein Server, Konto oder externer Dienst nötig. Der Service Worker und das App-Manifest funktionieren über HTTPS (oder localhost), nicht bei direktem Öffnen von file://.

## Daten
Alle Benutzerdaten werden im Browser gespeichert. Beim ersten Start werden vorhandene Tracking-Daten der Version 1 soweit übertragbar übernommen. Geänderte Einkaufsmengen werden bewusst nicht als erledigt vorausgesetzt. Backup-Import unterstützt Version 1 und 2. Der Export enthält auch eigene Rezeptfotos, Vorräte und Archive. Der optionale Google-Login ermöglicht die Synchronisation über Supabase. Ein Backup enthält persönliche Daten und sollte nicht in das öffentliche Repository geladen werden.

## Nutzung
- Plan: Wochen anlegen, bearbeiten, Kochmengen, Reserven und tatsächliche Einkaufskosten erfassen. Der Neustart archiviert vorhandenen Fortschritt; bestehende Bestände bleiben unabhängig.
- Rezepte: freie Suche, Favoriten, Kategorien, alle Wochen oder aktuelle Woche. Bearbeiten, duplizieren, Bild und Notizen hinterlegen; Portionsregler ändert Zutaten und geschätzte Kosten, nicht den ursprünglichen Wochenplan.
- Einkauf: Woche, Einzelrezept oder eigene Liste mehrerer Rezepte. Artikel abhaken oder als vorhanden kennzeichnen. Checklisten sind pro Auswahl getrennt. Zusammenfassung nach Zutat und Einheit (unterschiedliche Einheiten bleiben getrennt).
- Vorrat: Einfriervorgänge als eigene Einträge erfassen und Portionen entnehmen. Der voreingestellte 3-Monats-Richtwert betrifft Qualität, nicht Sicherheit.
- Kochmodus: Schritt für Schritt, Timer im Vordergrund; keine garantierten Hintergrundmeldungen.
- Start → Statistik: Kochaktivität, Istkosten und Wochenarchiv.
- Einstellungen: Backup exportieren/importieren, Installation. Bestehende Browserdaten werden bei einem GitHub-Pages-Update nicht absichtlich gelöscht.

## Lokaler Test
In diesem Ordner `python -m http.server 8765` ausführen und http://localhost:8765/ öffnen.

## Bring! Import
Unter Einkauf → Zu Bring! importieren: unveränderte Wochen oder Einzelrezepte über den offiziellen Bring!-Rezeptimport öffnen. Einzelrezepte unterstützen die gewählte Portionszahl. Erledigte/vorhandene Zutaten nach dem Öffnen in Bring! abwählen. Für veränderte Listen sind öffentliche Standard-Einzelrezepte separat verfügbar; die exakte offene Liste bleibt kopierbar. Es werden keine persönlichen lokalen Änderungen oder Zugangsdaten veröffentlicht. Die statischen Importseiten unter bring/ enthalten ausschließlich die bereits öffentlichen Ausgangszutaten. Internet und die Bring!-App sind für diesen Import notwendig.

## Version 3.0

- Die Hauptversion liest weiterhin philipp-mealprep-v2. Die Beta bleibt getrennt. Ihr lokaler Stand lässt sich auf demselben Gerät ausdrücklich über die Einstellungen übernehmen.
- Unter Konto & Cloud auf einem Gerät den gewünschten Stand hochladen. Auf weiteren Geräten mit demselben Google-Konto den Cloud-Stand laden. Erst dann startet die Automatik. Der Abgleich verwendet jeweils einen kompletten Stand und pausiert bei Konflikten.
- Der lokale Versionsverlauf im Browser speichert den ersten Stand, bis zu 14 Tagesstände vor Änderungen, 12 frühere Bearbeitungen und 6 zusätzliche Sicherungen. Websitedaten zu löschen entfernt auch den Verlauf. Die Abmeldung löscht keine lokalen Rezepte oder Sicherungen. Nur auf persönlichen Geräten anmelden.
- Für den Betrieb die Haupt-URL https://eatflyride-cpu.github.io/mealprep/ als Redirect URL in Supabase zulassen. Die Tabelle mealprep_data muss durch RLS auf das jeweilige Konto beschränkt sein. Die Kombination aus user_id, category und item_id muss eindeutig sein. Bei Updates müssen revision oder updated_at serverseitig wechseln. Die Hauptversion nutzt settings/snapshot-v3.

## Version 3.1

Die Rezeptsuche berücksichtigt Zutaten. Die Anzahl zählt die Zeilen der Zutatenliste ohne Freitext. Sortierung und Höchstgrenze sind kombinierbar.

Die optionale Berechnung im Rezepteditor verwendet gerundete Schätzwerte. Prüfe Stückgrößen, Rohgewicht und Packungswerte. Eigene Angaben in ingredients[].nutrients enthalten vier Zahlen in der Reihenfolge kcal, Protein, Kohlenhydrate, Fett. Grundlage sind 100 g für g und kg, 100 ml für ml und l, sonst eine angegebene Einheit. autoNutrition aktiviert die Berechnung beim Bearbeiten. Preisangaben bleiben manuell.
