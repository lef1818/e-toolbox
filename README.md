# E-Toolbox

Statische deutschsprachige PWA ohne externe Laufzeitabhängigkeiten. In Safari über Teilen → Zum Home-Bildschirm installieren. Vor dem ersten Offline-Einsatz „Offline bereit“ abwarten.

## Rechenmodelle

- Linearer Widerstand, Beträge in V, A und Ω. U = R · I, I = U / R, R = U / I. R muss positiv sein, bei Division auch I.
- DC-Leistung P = U · I in W. Bei sinusförmigem AC mit Effektivwerten gilt S = U · I in VA und P = S · cos φ in W. Leistungsfaktor von 0 bis 1, keine Rückspeisung.
- Symmetrischer sinusförmiger Drehstrom mit Spannung zwischen Außenleitern und Leiterstrom. S = √3 · U · I und P = S · cos φ.
- Spannungsfall in V für gleichartige Leiter ohne Reaktanz bei rein ohmscher Last. ΔU = k · I · L · ρ / A. k = 2 für Hin- und Rückleiter, √3 für symmetrischen Drehstrom. L ist die einfache Länge in m, A der Querschnitt in mm² und ρ der spezifische Widerstand in Ω·mm²/m bei tatsächlicher Temperatur. Beispielwerte sind keine Materialvorgaben. Keine Grenzwertprüfung oder Dimensionierungsfreigabe.
- Zwei bis hundert positive Widerstände in Ω. In Reihe Widerstände summieren, parallel den Kehrwert der Summe der Leitwerte bilden.
- SI-Präfixe von Nano bis Giga. Wert mit Quellfaktor multiplizieren und durch Zielfaktor dividieren.

Dezimalkomma ohne Gruppierung, maximal je 15 Stellen vor und nach dem Komma. Technische Eingabegrenzen. JavaScript-Gleitkommazahlen, Ausgabe mit höchstens zehn signifikanten Stellen. Zwischendarstellungen können gerundet sein.

## Test und Veröffentlichung

Node 24, Python mit Playwright und Chromium. Lokal erfolgreich ausgeführt.

    node --test
    node build.mjs
    cd dist
    python ../mobile.py
    python -m http.server 3000

Automatisierte Tests für Referenzwerte, Grenzwerte und Fehler. Die Browserprüfung mit Chromium und Touch-Emulation bei 320, 390, 768, 820 und 1024 CSS-Pixeln prüft Offline-Neuladen, alle Varianten, horizontales Überlaufen und Nullwiderstand. Keine Prüfung auf realen iOS-Geräten oder eines Versionswechsels im laufenden Betrieb.

Nur dist veröffentlichen. Der Build erzeugt pro Inhaltsstand einen eigenen Cache. Der neue Worker wartet bis zur Bestätigung oder bis alle alten Fenster geschlossen sind. Beim Aktivieren werden ältere Caches dieses App-Pfads entfernt.

Workflow Toolbox prüft Push und PR. Deployment nur bei manuellem Start auf main nach Freigabe und erfolgreichen Tests. Voraussetzung ist GitHub Actions als Pages-Quelle. Vor Merge Quelle und erforderlichen PR-Check test prüfen, da eine direkte Branch-Veröffentlichung diesen Workflow umgehen kann.

## Leitungen und Faber-Quellen

Unter **Leitungen** werden ausgewählte Artikel von Klaus Faber AG per Spannungsebene, Werkstoff, Bauart, Nennspannung, Aderzahl und Querschnitt gefiltert. `cables.mjs` enthält die ausgewählten Produktkennwerte aus den verlinkten Original-Datenblättern (Ausgabedatum je Artikel) und unterscheidet leere Felder ausdrücklich von vorhandenen Werten. Datenblattlink und Artikelnummer ermöglichen die Prüfung der exakten Tabellenzeile, einschließlich abweichender Schirm- oder Neutralleiter-Ausführungen. Kein Live-Scraping im Browser. Artikel- und PDF-Links benötigen Internet.

Der Katalog trennt Luft bei 30 °C und Erde bei 20 °C. Keine Übertragung auf Wand, Rinne, Leiter, Rohr oder andere ungeprüfte Bedingungen. Bei abweichender Verlegung sind geprüfter Grundwert und Fundstelle aus einem geeigneten Nachweis erforderlich. Temperatur-, Häufungs- und weitere Faktoren werden getrennt erfasst und müssen fachlich mit Grundwert und tatsächlicher Anordnung zusammenpassen. 1 darf nur bei fehlendem Korrekturbedarf angesetzt werden. Keine automatische Ableitung aus DIN/VDE oder LAPP und keine Wiedergabe ihrer Tabellen. Der Rechner akzeptiert konservativ nur Abschläge bzw. 1; Zuschläge sind nicht modelliert.

Pro Einzelader gilt in dieser Abschätzung: Grundwert × Temperaturfaktor × Häufungsfaktor × weitere Faktoren. Mehrere Einzeladern pro Phase werden erst bei bestätigter gleichmäßiger Stromaufteilung addiert. Die Eingaben für Abstand, Anzahl, Ebenen und Lage dokumentieren die Anordnung und ersetzen nicht den fachlich ermittelten Faktor. Der Gesamtquerschnitt ist eine Anzeige, keine Grundlage zur Auswahl einer anderen Tabellenzeile.

Für mehrere Verlegeabschnitte derselben Kabelausführung und Anzahl zählt das Minimum der korrigierten Werte. Ungeprüfte Abschnitte blockieren den Streckenwert. Die Liste ist eine vorübergehende Projektberechnung und wird beim Neuladen nicht gespeichert. Keine normgerechte Dimensionierungsfreigabe; Spannungsfall, Schutz, Störfälle und Hersteller-/Anschlussbedingungen sind separat zu prüfen. Ringberechnung ist nicht enthalten.

### Ergebnisblatt als Word-Datei

Nach einer erfolgreichen Leitungsberechnung lassen sich Projektdaten, Ergebnisvorschau und ein bearbeitbares Word-Ergebnisblatt (.docx) direkt in der App nutzen, auch offline. Enthalten sind Eingangsdaten, Berechnung, Faber-Links und erfasste Streckenabschnitte. Der optionale Vergleich gilt nur für den aktuellen Abschnitt; Spannungsfall und Abschaltbedingungen bleiben separat nachzuweisen.

NSGAFÖU ergänzt den Faber-Katalog für 1,8/3 und 3,6/6 kV mit belegten Größen bis 500 mm². Kataloglücken bis 600 mm² sind in der Auswahl deaktiviert; Erdverlegung wird für NSGAFÖU nicht berechnet.
