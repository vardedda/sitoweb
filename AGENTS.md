# Regole obbligatorie per chi modifica il sito (persone e assistenti AI)

Sito dell'associazione Grottaglie Città Euromediterranea APS.
Repository: `github.com/vardedda/sitoweb`, ramo `main`.
Sito pubblicato: **https://grottaglieeuromedaps.com**, ospitato su Cloudflare Workers (worker `sitoweb`).
Ogni push su `main` viene pubblicato subito sul sito vero: **non esiste un ambiente di prova**.

Segui queste regole alla lettera. Se una regola ti sembra in conflitto con la richiesta, fermati e chiedi.

## 1. Com'è fatto il sito

- Sito **statico**, più un piccolo worker per la pillola. Cloudflare pubblica i file della cartella principale così come sono (`wrangler.jsonc`: `assets.directory = "."`). **Non esegue nessun comando di build.**
- **`.assetsignore`** elenca i file del repository che **non** devono finire sul sito (`*.md`, file che iniziano con il punto, `src/`, `worker/`, `package*.json`, `wrangler.jsonc`, `node_modules`). Se aggiungi un file di lavoro (note, report, script), controlla che sia escluso lì. Se aggiungi una pagina pubblica, controlla che **non** lo sia.
- File principali:
  - `index.html`: tutto il sito, con HTML, testi e piccolo JavaScript inline.
  - `privacy.html`: informativa privacy.
  - `src/site.css`: sorgente Tailwind v4, con i colori in `@theme`.
  - `assets/css/site.css`: CSS **generato**, che va incluso nel commit.
  - `assets/fonts/`: caratteri ospitati sul sito.
  - `assets/logo/`: varianti del logo (vedi `assets/logo/LEGGIMI.md`).
  - `docs/Statuto.pdf`: lo statuto.
- Il dominio `grottaglieeuromedaps.com` compare in `index.html` (`canonical`, `og:url`, `og:image`). Se cambia, aggiornalo lì.
- **Pillola del giorno**, l'unica parte dinamica:
  - il riquadro `#pillola` e il suo JavaScript sono in `index.html`;
  - il server è `worker/index.js`, che risponde solo a `/api/pillola` (`GET` e `POST`) e per tutto il resto serve i file statici;
  - i dati stanno in Cloudflare KV, binding `PILLOLA` in `wrangler.jsonc`, chiave `corrente`.

  Chiunque può pubblicare una pillola, con nome e testo, e ogni nuova pillola sostituisce la precedente. Non esiste una funzione di cancellazione e non va aggiunta: per togliere una pillola se ne scrive una nuova.
  - Il paragrafo "Pillola del giorno" in `privacy.html` deve restare coerente con il comportamento reale.
  - Non togliere né rimettere la pillola senza una richiesta esplicita. Se la togli, segui la regola sulle **Rimozioni**: togli anche `worker/`, `main` e `kv_namespaces` in `wrangler.jsonc`.
- Non aggiungere altre funzioni server, database o servizi esterni senza che il Consiglio Direttivo lo chieda esplicitamente.

## 2. Prima di modificare

1. `git pull` per partire dall'ultima versione.
2. `git status` deve risultare pulito. Se ci sono modifiche non tue, **non toccarle e non includerle nel commit**: chiedi.
3. Fai solo ciò che è stato chiesto. Niente riscritture, riordini o "miglioramenti" non richiesti.
4. Sul repository lavorano più persone. Leggi gli ultimi commit (`git log --oneline -10`). Se la richiesta annulla un commit recente di un'altra persona, per esempio rimette ciò che ha tolto, fallo presente e chiedi conferma prima di procedere.

## 3. Durante la modifica

- **CSS:** se cambi classi Tailwind in `index.html` o `privacy.html`, o se cambi `src/site.css`, esegui:
  ```
  npm install        # solo la prima volta
  npm run build:css
  ```
  Poi includi `assets/css/site.css` nel commit. Senza questo passaggio le nuove classi non hanno stile sul sito.
- **Non usare** CDN (Tailwind Play, Font Awesome, Google Fonts…), script di terze parti, cookie, strumenti di statistica né banner. Il sito non deve fare richieste a servizi esterni.
- **Colori:** usa solo i colori definiti in `src/site.css` (`mare`, `notte`, `terracotta`, `ulivo`, `sole`…). Non inventare colori nuovi.
- **Icone:** si usano le `<symbol>` SVG già presenti in `index.html`. Non aggiungere librerie di icone.
- **Testi:** devono essere brevi ed essenziali, senza ripetere la stessa informazione in più punti.
  - Le citazioni dello statuto vanno riportate **parola per parola**.
  - Non inventare numeri, date, nomi, soci o notizie. Se un dato manca, chiedilo.
- **Privacy:** se aggiungi qualcosa che raccoglie o mostra dati delle persone (moduli, commenti, mappe, video incorporati), aggiorna anche `privacy.html`. Se lo togli, togli anche il relativo paragrafo da `privacy.html`.
- **Rimozioni:** se rimuovi una funzione, rimuovi **tutto** ciò che la riguarda:
  - l'HTML;
  - il JavaScript;
  - eventuali file server o di configurazione collegati;
  - le dipendenze in `package.json` **e** in `package-lock.json` (con `npm install`, non a mano);
  - il paragrafo in `privacy.html`;
  - il CSS rigenerato.

  Per controllare, cerca il nome della funzione con `grep -ri nome .` escludendo `node_modules`.
- **Segreti:** mai password, chiavi o token nel codice o nel repository. Mai dati personali che non siano già pubblici sul sito.
- **Niente segnaposto nei commit:** valori come `ID_DEL_NAMESPACE_KV`, `TODO`, `xxx` o `inserire qui` fanno fallire il deploy o finiscono sul sito. Se ti manca un dato (un ID, un testo, un indirizzo), chiedilo e non fare commit finché non c'è.
- **`wrangler.jsonc`:**
  - il `name` deve restare `sitoweb`;
  - non togliere `assets`, `main` o il binding `PILLOLA`;
  - non inventare ID: un ID sbagliato blocca ogni deploy.
- **Pillola, dati veri:** non pubblicare pillole di prova sul sito vero, perché sono visibili a tutti. Per verificare usa richieste che il server rifiuta, per esempio un `POST` con nome vuoto deve dare 400, oppure prova in locale. Non cancellare né svuotare il namespace KV dal pannello.

## 4. Verifiche obbligatorie prima del commit

1. `npm run build:css` è stato eseguito, se hai toccato HTML o CSS.
2. `package.json` e `package-lock.json` sono allineati: `npm install` non deve modificare `package-lock.json`.
3. JavaScript senza errori di sintassi: copia il contenuto di `<script>` in un file `.js` ed esegui `node --check file.js`. Fai lo stesso con `node --check worker/index.js`.
4. Apri `index.html` nel browser, a larghezza da computer **e** da telefono (circa 390 px), e controlla:
   - la parte modificata;
   - il menu da telefono;
   - il modulo "Diventa socio".
5. `git diff` contiene **solo** le modifiche richieste. Nessun file temporaneo, `.DS_Store`, `node_modules` o report.

## 5. Commit e push

- Raggruppa le modifiche: non fare un push per ogni piccola correzione.
- Fai commit e push **solo se chi ti dà il compito lo chiede esplicitamente**. Altrimenti lascia le modifiche in locale e riassumile.
- Usa un solo commit per ogni modifica logica, con un messaggio in italiano che dica cosa cambia. Per esempio: `Aggiorna gli orari nella sezione Contatti`.
- Aggiungi i file per nome (`git add index.html assets/css/site.css`). **Non** usare `git add -A` alla cieca.
- **Vietati:** `git push --force`, `git reset --hard` su commit già pubblicati, riscrittura della storia ed eliminazione di rami.
- Se il push viene rifiutato, esegui `git pull --rebase`, ricontrolla e riprova. Non forzare.

## 6. Dopo il push: controllo su Cloudflare

Un deploy fallito **non dà nessun errore visibile**: il sito vecchio resta online come se nulla fosse. Per questo il controllo è obbligatorio.

1. Aspetta 1–2 minuti, poi verifica che il sito vero sia aggiornato. Il parametro `?v=…` serve a evitare la cache:
   ```
   curl -s "https://grottaglieeuromedaps.com/?v=$RANDOM" | grep -c "testo che hai aggiunto o cambiato"
   curl -s "https://grottaglieeuromedaps.com/api/pillola?v=$RANDOM"          # deve rispondere {"pillola":...} con codice 200
   curl -s -o /dev/null -w "%{http_code}\n" https://grottaglieeuromedaps.com/AGENTS.md   # deve essere 404
   ```
2. Se dopo 5 minuti il sito non è aggiornato, **il deploy è fallito**:
   - leggi il log in Cloudflare → **Workers & Pages → sitoweb → Deployments**, oppure chiedilo a chi ha accesso;
   - correggi con un nuovo commit piccolo;
   - non accumulare altre modifiche sopra un deploy rotto.
3. Controlla anche a occhio, in una finestra anonima, la parte modificata, da computer e da telefono.
4. Nel riepilogo scrivi cosa hai verificato sul sito vero. Non dichiarare il lavoro "pubblicato" se non l'hai controllato.

## 7. File da non modificare senza richiesta esplicita

- `wrangler.jsonc` e `.assetsignore`
- `docs/Statuto.pdf`
- `assets/logo/*`, le favicon e `site.webmanifest`
- `assets/fonts/*`
- questo file, `AGENTS.md`

## 8. Riepilogo finale da dare a chi ha chiesto la modifica

Indica:
- cosa hai cambiato e in quali file;
- quali verifiche hai fatto davvero e quali no;
- se hai fatto commit e push, e l'esito del deploy su Cloudflare.
