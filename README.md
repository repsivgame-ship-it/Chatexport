# ChatExport

Öffentliche KI-Freigabelinks als PDF, TXT, HTML, Markdown, DOCX, JSON, CSV oder ZIP herunterladen. Eine statische GitHub-Pages-Webseite und ein separates Node.js-/Playwright-Backend. Es wird keine KI-API und kein Konto auf der Export-Webseite benötigt.

## Veröffentlichen

1. Erstelle ein **öffentliches** GitHub-Repository, z. B. `chatexport`. Lade den Inhalt dieses Ordners in den Hauptbranch hoch (nicht den übergeordneten ZIP-Ordner).
2. Stelle unter Settings → Pages → Build and deployment → Deploy from a branch den Branch `main` und den Ordner `/docs` ein.
3. Stelle das Backend auf einem Docker-fähigen Webservice bereit. Beispiel: In Render einen neuen Web Service aus dem GitHub-Repository erstellen, Runtime **Docker**, Dockerfile im Repository-Stamm. Alternativ die enthaltene `render.yaml` als Blueprint verwenden, falls das angebotene Hosting und der Plan verfügbar sind. Der Port kommt aus `PORT`, der Healthcheck ist `/api/health`. Für Chromium kann mehr als 512 MB RAM erforderlich sein; ein kostenloser Tarif ist nicht garantiert und kann sich ändern.
4. Kopiere die öffentliche HTTPS-Adresse des Backend-Diensts in `docs/config.js`: `window.CHATEXPORT_API = "https://DEIN-BACKEND";`. Committen und warten, bis Pages die Änderung veröffentlicht hat.
5. Öffne deine Pages-URL. Die App ist jetzt öffentlich nutzbar. Unter „API & Verbindung“ kann man während der Einrichtung auch manuell ein Backend setzen. Das speichert die Adresse nur im eigenen Browser, nicht für andere Besucher.

GitHub Pages kann nur die Oberfläche hosten. Das Backend ist **zwingend** erforderlich, weil der Browser-Abruf serverseitig durchgeführt werden muss. Die App läuft ohne eingebettete API-Schlüssel. Mit einem lokalen Backend oder demselben Docker-Dienst funktioniert die Web-App auch ohne GitHub Pages.

## API

`GET /api/health` meldet Status und unterstützte Formate.

`POST /api/export`:
```json
{"url":"https://chatgpt.com/share/DEIN-LINK","format":"pdf"}
```
Erfolg: HTTP 200 und binäre Exportdatei inklusive `Content-Disposition`, `X-Message-Count`, `X-Chat-Provider`, `X-Verification`. Fehler: JSON mit `error.code` und `error.message`. Beispiel für CLI/Agenten:

```bash
curl --fail-with-body --max-time 160 -X POST https://DEIN-BACKEND/api/export \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://chatgpt.com/share/DEIN-LINK","format":"pdf"}' \
  --output chat.pdf
```

Formate: `pdf`, `txt`, `html`, `md`, `docx`, `json`, `csv`, `zip`. Ohne Format wird PDF gewählt. ZIP erzeugt alle Formate, oder nur eine Auswahl:
```json
{"url":"https://chatgpt.com/share/DEIN-LINK","format":"zip","formats":["pdf","txt","md"]}
```
Die Webseite akzeptiert auch `?url=URL-kodierter-Freigabelink` als vorausgefülltes Eingabefeld (kein automatischer Start).

## Lokaler Start

Node.js 20 oder neuer:
```bash
npm install
npx playwright install --with-deps chromium
npm start
```
Öffne http://localhost:8787. Optional: `CHROMIUM_PATH=/usr/bin/chromium npm start` bei bereits installiertem Chromium. Tests mit `npm test`.

## Ladeprüfung und Grenzen

* Der Dienst validiert die HTTPS-Freigabeadresse mit einer Plattform-/Pfad-Allowlist und beschränkt Browser-Netzwerkzugriffe auf geeignete Domains. Keine privaten Chats, Sitzungscookies, Login oder Umgehung von Zugriffssperren. Der Dienst verarbeitet nur öffentliche, rechtmäßig freigegebene Inhalte.
* Er wartet auf Nutzer- und KI-Nachrichten, scrollt die Seite und wartet auf mehrere unveränderte DOM-Zustände am Ende. Verschwindende Nachrichten führen zu einem Fehler statt einer möglicherweise unvollständigen Datei. Bei vorübergehenden Fehlern wird einmal neu versucht.
* ChatGPT, Claude, Gemini, Grok, Perplexity, Copilot und DeepSeek haben unterschiedliche Adapter. Die aktuellen CSS-Selektoren sind **Beta** und können sich ändern; einzelne Provider können den Zugriff blockieren. Insbesondere die nicht mit echten Links verifizierten Adapter sind experimentell. Kurzlinks, Anmeldelinks und private Chats werden abgelehnt.
* Kein Verfahren kann garantieren, dass die Plattform sämtliche Originalnachrichten offenlegt. `stable-dom-heuristic` ist keine garantierte Vollständigkeitsprüfung. Bei nicht erkannten Rollen, Lade-Timeouts, HTTP-Fehlern und auffälligen Änderungen meldet die API Fehler.
* HTML und PDF erhalten unterstützte Grundformatierungen (Code, Tabellen, Links, Überschriften); Markdown wird aus der Seite abgeleitet. TXT, DOCX und CSV sind vorwiegend Text. Bilder/Anhänge werden nicht heruntergeladen, eingebettet oder per OCR gelesen; Bilder bleiben, soweit erkannt, als Platzhalter. Mathematische Formeln können von der Darstellung abweichen. Mehrteilige oder virtuelle Chats können fehlschlagen.
* Standardmäßig maximal ein paralleler Export, acht Starts pro Minute global, 3 MB Nachrichten-Daten, 30 MB Ausgabedatei. Variablen: `MAX_CONCURRENT`, `MAX_PER_MINUTE`, `ALLOWED_ORIGIN` (standardmäßig `*` für öffentliche Nutzung). Für hohe Last weitere Infrastruktur, Ressourcenlimits und Missbrauchsschutz einrichten. Keine dauerhafte Ablage von Exportdateien oder Roh-Chats im Dienst; eigene Hosting-/Proxy-Protokollierung separat prüfen. Links an einen Exportdienst weitergeben betrifft auch die Privatsphäre – nur erlaubte öffentliche Chats eingeben.
