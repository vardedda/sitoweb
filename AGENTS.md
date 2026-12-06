# Regole obbligatorie per chi modifica il sito (persone e assistenti AI)

Sito dell'associazione Grottaglie Città Euromediterranea APS.
Repository: `github.com/vardedda/sitoweb`, ramo `main`.
Ogni push su `main` viene pubblicato subito da Netlify sul sito vero: **non esiste un ambiente di prova**.

Segui queste regole alla lettera. Se una regola ti sembra in conflitto con la richiesta, fermati e chiedi.

## 1. Com'è fatto il sito

- Sito **statico**. Netlify pubblica la cartella principale così com'è (`netlify.toml`: `publish = "."`) e **non esegue nessun comando di build**.
- File principali:
  - `index.html`: tutto il sito, con HTML, testi e piccolo JavaScript inline.
  - `privacy.html`: informativa privacy.
  - `src/site.css`: sorgente Tailwind v4, con i colori in `@theme`.
  - `assets/css/site.css`: CSS **generato**, che va incluso nel commit.
  - `assets/fonts/`: caratteri ospitati sul sito.
  - `assets/logo/`: varianti del logo (vedi `assets/logo/LEGGIMI.md`).
  - `docs/Statuto.pdf`: lo statuto.
- **Pillola del giorno**, l'unica parte dinamica:
  - il riquadro `#pillola` è in `index.html`;
  - la funzione Netlify è in `netlify/functions/pillola.mjs` (`GET`/`POST` su `/api/pillola`);
  - i dati stanno in Netlify Blobs, store `pillola`, chiave `corrente`.

  Chiunque può pubblicare una pillola, con nome e testo, e ogni nuova pillola sostituisce la precedente. Non esiste una funzione di cancellazione e non va aggiunta: per togliere una pillola se ne scrive una nuova.
  - La funzione dipende da `@netlify/blobs`: se la tocchi, mantieni allineati `package.json` e `package-lock.json`.
  - Il paragrafo "Pillola del giorno" in `privacy.html` deve restare coerente con il comportamento reale.
- Non aggiungere altre funzioni Netlify, database o servizi esterni senza che il Consiglio Direttivo lo chieda esplicitamente.

## 2. Prima di modificare

1. `git pull` per partire dall'ultima versione.
2. `git status` deve risultare pulito. Se ci sono modifiche non tue, **non toccarle e non includerle nel commit**: chiedi.
3. Fai solo ciò che è stato chiesto. Niente riscritture, riordini o "miglioramenti" non richiesti.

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
  - i file in `netlify/`;
  - le dipendenze in `package.json` **e** in `package-lock.json` (con `npm install`, non a mano);
  - il paragrafo in `privacy.html`;
  - il CSS rigenerato.

  Per controllare, cerca il nome della funzione con `grep -ri nome .` escludendo `node_modules`.
- **Segreti:** mai password, chiavi o token nel codice o nel repository. Mai dati personali che non siano già pubblici sul sito.

## 4. Verifiche obbligatorie prima del commit

1. `npm run build:css` è stato eseguito, se hai toccato HTML o CSS.
2. `package.json` e `package-lock.json` sono allineati: `npm install` non deve modificare `package-lock.json`.
3. JavaScript senza errori di sintassi: copia il contenuto di `<script>` in un file `.js` ed esegui `node --check file.js`.
4. Apri `index.html` nel browser, a larghezza da computer **e** da telefono (circa 390 px), e controlla:
   - la parte modificata;
   - il menu da telefono;
   - il modulo "Diventa socio".
5. `git diff` contiene **solo** le modifiche richieste. Nessun file temporaneo, `.DS_Store`, `node_modules` o report.

## 5. Commit e push

- Fai commit e push **solo se chi ti dà il compito lo chiede esplicitamente**. Altrimenti lascia le modifiche in locale e riassumile.
- Usa un solo commit per ogni modifica logica, con un messaggio in italiano che dica cosa cambia. Per esempio: `Aggiorna gli orari nella sezione Contatti`.
- Aggiungi i file per nome (`git add index.html assets/css/site.css`). **Non** usare `git add -A` alla cieca.
- **Vietati:** `git push --force`, `git reset --hard` su commit già pubblicati, riscrittura della storia ed eliminazione di rami.
- Se il push viene rifiutato, esegui `git pull --rebase`, ricontrolla e riprova. Non forzare.

## 6. Dopo il push: controllo su Netlify

1. Nel pannello Netlify → **Deploys**, il deploy del tuo commit deve risultare **Published**.
   - Se risulta **Failed**, leggi il log, correggi e fai un nuovo commit.
   - Il sito vecchio resta online finché un deploy non riesce.
2. Apri il sito vero in una finestra anonima (o ricarica con Cmd+Shift+R) e verifica la modifica.
3. Se non hai accesso a Netlify, dillo esplicitamente nel riepilogo invece di dichiarare il lavoro "pubblicato".

## 7. File da non modificare senza richiesta esplicita

- `netlify.toml`
- `docs/Statuto.pdf`
- `assets/logo/*`, le favicon e `site.webmanifest`
- `assets/fonts/*`
- questo file, `AGENTS.md`

## 8. Riepilogo finale da dare a chi ha chiesto la modifica

Indica:
- cosa hai cambiato e in quali file;
- quali verifiche hai fatto davvero e quali no;
- se hai fatto commit e push, e l'esito del deploy su Netlify.
