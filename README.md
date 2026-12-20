# ChatExport – GitHub-only

Öffentliche KI-Gespräche als PDF, TXT, HTML, Markdown, DOCX, JSON, CSV oder ZIP. GitHub Pages hostet die App. Kein dritter Hosting-Dienst, kein API-Schlüssel, kein öffentlicher Exportserver.

## Automatischer Browser-Export auf GitHub Actions

[GitHub-Export starten](https://github.com/repsivgame-ship-it/Chatexport/actions/workflows/export-chat.yml)

1. „Run workflow“ öffnen, öffentlichen Freigabelink, Format und Freigabe bestätigen.
2. Job starten. Chromium wird auf GitHub gestartet, scrollt durch den Chat und wartet auf stabile Nachrichtenzustände.
3. Bei Erfolg eine Datei unter „Artifacts“ herunterladen (Aufbewahrung: ein Tag). Bei Fehlern den fehlgeschlagenen Schritt öffnen. ZIP enthält alle sieben Formate.
4. Zum Starten ist Schreibzugriff auf das Repository nötig. Andere Nutzer können das Repository forken und in ihrem eigenen Fork den Workflow verwenden; GitHub-Login ist erforderlich.

**Datenschutz:** Das Repository ist öffentlich. Freigabedaten, Logs und die erzeugten Dateien können anderen GitHub-Nutzern zugänglich sein. Nur ausdrücklich dafür freigegebene Inhalte verwenden. Der Workflow ist manuell und für die projektbezogene Nutzung/Erprobung gedacht, nicht als anonymes öffentliches serverloses Backend.

### Anbieter (Beta-Adapter)

ChatGPT, Claude, Gemini (auch g.co-Kurzlinks), Grok und Grok auf X, Perplexity, Copilot, DeepSeek, Qwen, Mistral, Kimi, Poe, Z.ai, Manus, Doubao. Die Link-Erkennung ist getestet, aber die live genutzten Seitenlayouts müssen einzeln verifiziert werden. Login, Zugriffsschutz, Captchas oder nicht erkannte Nachrichten führen zu Fehlern; der Export versucht nicht, Zugriffssperren zu umgehen.

## Webseite

[ChatExport öffnen](https://repsivgame-ship-it.github.io/Chatexport/)

Link eingeben und Chat öffnen. Falls der Anbieter CORS-Zugriff gestattet und Nachrichten im statischen HTML ausliefert, kann „Direktabruf versuchen“ sie importieren; die Vollständigkeit muss beim statischen Abruf manuell geprüft werden. JavaScript der fremden Seite kann GitHub Pages nicht ausführen.

Für einen bereits geöffneten **öffentlichen Freigabelink** kannst du das Browser-Lesezeichen erstellen und auf der Chatseite ausführen. Das Lesezeichen scrollt, wartet auf mehrere stabile Nachrichtenzustände, meldet Fehler und lädt ein JSON herunter. Es sendet keine Chatdaten an einen Server. Das JSON auf der GitHub-Seite importieren, Format(e) wählen. Alternativ Text kopieren oder TXT/Markdown importieren. Lesezeichen funktionieren nicht in allen Mobilbrowsern oder bei allen Layouts. Keine Garantie, dass sämtliche Nachrichten freigegeben oder erkannt werden. Die Exporte aus der Webseite sind überwiegend textbasiert, PDF ist bildbasiert (nicht durchsuchbar), DOCX enthält Text. Alle Formate können lokal ohne weitere Server generiert werden. ZIP wird unkomprimiert erstellt.

## Automatischer Browser-Abruf per lokaler CLI

Wer einen Link automatisch abrufen möchte, kann das Open-Source-Tool auf dem eigenen Gerät mit installiertem Node.js und Chromium starten.

```bash
git clone https://github.com/repsivgame-ship-it/Chatexport.git
cd Chatexport
npm install
npx playwright install chromium
npm run export -- "https://chatgpt.com/share/DEIN-LINK" pdf
```

Unter Linux ggf. `npx playwright install --with-deps chromium` verwenden. Optional: `CHROMIUM_PATH=/usr/bin/chromium`. Formate: pdf, txt, html, md, docx, json, csv, zip. Dateiname optional als drittes Argument. Der Browser-Abruf prüft SSL-Freigabelinks, sichtbare Rollen, Scrollen und stabile DOM-Zustände, versucht temporäre Fehler bis zu zweimal erneut und meldet unerkannte Nachrichten sowie Timeouts. Die Anbieteradapter sind experimentell; Seitenänderungen, CORS und Zugriffsschutz können Fehlschläge verursachen. Die lokale CLI kann im Unterschied zum statischen Direktabruf HTML-Formatierung und browsergerendertes PDF ausgeben. Nicht unterstützte Bilder, Anhänge oder virtualisierte Chats können fehlen oder einen Fehler verursachen.

Optional kann der bisherige Exportserver ausschließlich lokal mit `npm start` gestartet werden, um eine REST-API unter localhost:8787/api/export zu erhalten. Er ist nicht für einen öffentlichen Deployment-Zwang erforderlich. GitHub Actions ist kein öffentliches Backend für eine unbegrenzt nutzbare allgemeine Web-App; eine rein über GitHub Pages angebotene anonyme serverseitige Browserausführung ist technisch nicht möglich.

## Tests

`npm test` startet die Exporttests. Für Umgebungen ohne Chromium: `SKIP_BROWSER_TESTS=1 npm test`.
