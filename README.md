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

20 Tests für Referenzwerte, Grenzwerte und Fehler. Chromium mit Touch-Emulation bei 320, 390, 768, 820 und 1024 CSS-Pixeln prüft Offline-Neuladen, alle Varianten, horizontales Überlaufen und Nullwiderstand. Keine Prüfung auf realen iOS-Geräten oder eines Versionswechsels im laufenden Betrieb.

Nur dist veröffentlichen. Der Build erzeugt pro Inhaltsstand einen eigenen Cache. Der neue Worker wartet bis zur Bestätigung oder bis alle alten Fenster geschlossen sind. Beim Aktivieren werden ältere Caches dieses App-Pfads entfernt.

Workflow Toolbox prüft Push und PR. Deployment nur bei manuellem Start auf main nach Freigabe und erfolgreichen Tests. Voraussetzung ist GitHub Actions als Pages-Quelle. Vor Merge Quelle und erforderlichen PR-Check test prüfen, da eine direkte Branch-Veröffentlichung diesen Workflow umgehen kann.
