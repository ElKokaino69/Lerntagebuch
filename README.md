# Lerntagebuch

Android-App (Capacitor 8) für den wöchentlichen Ausbildungsnachweis – Umschulung/Ausbildung Fachinformatiker/-in für Systemintegration.
appId: `de.enders.lerntagebuch` · © Florian Enders

## Funktionen
- Export als **Word-Datei (.docx)**: Die App füllt die Original-Vorlage `www/vorlage/Lerntagebuch_UMS_2025-11.docx` (Stand November 2025) aus – Layout bleibt 1:1, alles bleibt in Word editierbar, die Kontrollkästchen sind echte Word-Kästchen
  - Kopfzeile: Nachname, Vorname + Unterrichtswoche Nr.; vom/bis; Wochenthema lt. Lehrplan
  - je Tag: Lernort-Kästchen, Unterrichtsthemen (3 Zeilen, längere Einträge erweitern die Zelle), Lernfeld(er), „vermittelt durch“-Kästchen, UE/h
  - Bemerkungen Teilnehmer/in; Lernprozessbegleiter/in und Unterschriften bleiben frei
- Lernort je Tag: Akademie/Standort (UE à 45 min), Betrieb (h), mobil – dazu Urlaub, Krank, Feiertag
- Vorgabe Unterrichtseinheiten: **Mo–Do 10 UE, Fr 7 UE** (in den Einstellungen änderbar)
- Feiertage Bayern automatisch erkannt (wahlweise mit/ohne Mariä Himmelfahrt oder nur bundesweit)
- 🎤 Spracheingabe (Android-Spracherkennung, Deutsch): fortlaufendes Diktat ohne Google-Dialog mit Live-Anzeige, startet nach Sprechpausen selbst neu, endet per „■ Stopp“ oder nach 12 s Stille; „Neue Zeile“/„Nächster Punkt“ = neuer Stichpunkt, „Komma“ = Komma; IT-Fachbegriffe werden korrigiert (z. B. „d h c p“ → DHCP, „hyper v“ → Hyper-V, „ip v4“ → IPv4); optional danach automatisch formulieren
- ✨ Formulieren: Notizen → 1–3 saubere Zeilen + Lernfelder + Vermittlungsform
  - mit Gemini-API-Key (Einstellungen) per KI, ohne Key offline über Regeln/Schlüsselwörter
- ✅ Prüfung je Woche: zeigt, was für die Abgabe noch fehlt (Wochenthema, Inhalte, Lernfeld, UE) – antippen springt zur Stelle
- ✨ Wochenthema-Vorschlag aus den Tageseinträgen (KI, offline über die Lernfelder)
- Übersicht zeigt fehlende Wochen seit Umschulungsbeginn und hat je Woche einen .docx-Knopf
- 🔔 Erinnerung freitags (Standard 13:45 Uhr = Unterrichtsende, änderbar), nur solange die Woche nicht „fertig“ ist
- Lernfelder LF1–LF12 (Rahmenlehrplan FISI 2020), Auswertung „Stunden je Lernfeld“
- Unterrichtswoche Nr. automatisch ab Umschulungsbeginn, Status offen / fertig / unterschrieben
- Eine Woche oder alle Wochen auf einmal als .docx teilen/speichern
- Backup als JSON exportieren/importieren (API-Key wird nicht mit exportiert)

Neue Vorlage vom Bildungsträger? Datei in `www/vorlage/` ersetzen (gleicher Aufbau) bzw. Dateinamen in `app.js` (`TEMPLATE`) anpassen.

## APK bauen
**GitHub:** Repo anlegen (z. B. `ElKokaino69/Lerntagebuch`), Inhalt pushen → Actions-Workflow „Build Lerntagebuch APK“ läuft, APK liegt im Release `latest` und als Artefakt.

**Lokal (Windows, JDK 21 aus Android Studio):**
```powershell
npm install
npx cap add android
npx @capacitor/assets generate --android
npx cap sync android
cd android; .\gradlew assembleDebug
```
APK: `android/app/build/outputs/apk/debug/app-debug.apk`

## Im Browser testen
Nach `npm install` im Ordner `www` einen lokalen Server starten (z. B. `npx serve www`) und im Browser öffnen – die Vorlage wird per fetch geladen, daher nicht per Doppelklick öffnen.

## Aufbau
- `www/index.html` – Oberfläche + Stil
- `www/app.js` – Logik (Speicher in localStorage, Feiertage, Spracheingabe, Gemini, Word-Export)
- `www/vorlage/` – Original-Vorlage Lerntagebuch (.docx)
- `scripts/copy-libs.js` – kopiert JSZip nach `www/lib` (läuft bei `npm install`)
