# ChatExport – GitHub-only

Öffentliche KI-Gespräche als PDF, TXT, HTML, Markdown, DOCX, JSON, CSV oder ZIP. GitHub Pages hostet die App. Kein dritter Hosting-Dienst, kein separater Hosting-Dienst, kein öffentlicher Exportserver.

## Automatischer Browser-Export direkt auf der Webseite

[ChatExport öffnen](https://repsivgame-ship-it.github.io/Chatexport/)

1. Einmal pro Browser-Tab unter „GitHub-Verbindung“ das Repository und einen kurzlebigen, fein granularen GitHub-Token mit **Actions: Read and write** für genau dieses Repository verbinden. Der Token bleibt nur im Speicher des Tabs und wird ausschließlich an die GitHub-API gesendet. Niemals einen Token im Repository oder im Chat veröffentlichen.
2. Öffentlichen Freigabelink eingeben, Format(e) wählen und die öffentliche Verfügbarkeit auf GitHub bestätigen.
3. Der Workflow startet per GitHub-API. Die Webseite zeigt Fortschritt oder Fehler an und lädt das fertige Artefakt direkt herunter, wenn der Browser den GitHub-Download gestattet. Bei blockierten Weiterleitungen steht ein GitHub-Downloadlink bereit.
4. Zum Starten ist Schreibzugriff auf das Repository notwendig. Andere Personen können einen eigenen Fork mit aktivierten Actions verwenden. Ein anonymer, öffentlicher Actions-Start ist nicht möglich.

**Datenschutz:** Das Repository ist öffentlich. Freigabedaten, Logs und die erzeugten Dateien können anderen GitHub-Nutzern zugänglich sein. Nur ausdrücklich dafür freigegebene Inhalte verwenden. Artefakte werden einen Tag aufbewahrt. Der Workflow dient der projektbezogenen Nutzung, nicht als anonymes öffentliches serverloses Backend.

### Anbieter (15 Beta-Adapter)

ChatGPT, Claude, Gemini (auch g.co-Kurzlinks), Google AI Mode (Google-Suche, share.google/aimode/…), Grok und Grok auf X, Perplexity, Copilot, DeepSeek, Qwen, Mistral, Kimi, Poe, Z.ai, Manus, Doubao. Google AI Mode ist unabhängig von Gemini. Das Freigabe- und Weiterleitungsformat wurde überprüft; die tatsächliche Nachrichtenextraktion ist experimentell, weil Google den Live-Browserabruf mit einer Sicherheitsabfrage blockiert hat. Zugriffssperren werden nicht umgangen. Bei unbekannten Layouts oder fehlenden Nachrichten gibt es eine Fehlermeldung. Die Ladeprüfung ist eine Heuristik und keine Garantie für Vollständigkeit.

## Lokaler Export (ohne GitHub-Verbindung)

Text oder JSON auf der Webseite importieren und lokal umwandeln. Ein Browser-Lesezeichen für bereits geöffnete öffentliche Freigabelinks kann stabile Nachrichten erkennen und eine JSON-Datei erzeugen; es funktioniert nicht auf allen Smartphones und Seitenlayouts. Alternativ Text kopieren. Lokaler PDF-Export ist bildbasiert; DOCX enthält Text. Alle sieben Formate können ohne weiteren Server erzeugt werden.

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
