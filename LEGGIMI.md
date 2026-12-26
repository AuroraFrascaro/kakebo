# Kakebo - app web per iPhone

Cosa serve: un account GitHub gratuito e un iPhone con Safari. Non serve nessun Mac.

## 1. Provala subito sul PC (facoltativo)
Fai doppio clic su `index.html`: si apre nel browser. I dati inseriti così restano solo in quella prova
e non passano all'app online (per spostarli usa Altro > Crea backup, poi Ripristina).

## 2. Pubblicala su internet (una volta sola)
Serve un indirizzo HTTPS perché l'iPhone la possa installare e farla funzionare senza connessione.
1. Vai su https://github.com e crea un account gratuito (o accedi).
2. In alto a destra: "+" > New repository. Nome: `kakebo`. Lascia "Public". Clicca Create repository.
   (Il repository pubblico contiene solo il codice dell'app. I tuoi dati non vanno mai online: restano sul telefono.)
3. Nella pagina del repository clicca "uploading an existing file".
4. Scompatta lo zip sul PC e trascina nella pagina TUTTO il contenuto della cartella `KakeboWeb`:
   i file (index.html, style.css, data.js, charts.js, ui.js, sw.js, manifest.webmanifest)
   e la cartella `icons`. Non caricare lo zip.
5. In fondo clicca "Commit changes".
6. Vai in Settings > Pages. In "Branch" scegli `main` e la cartella `/ (root)`, poi Save.
7. Dopo 1-2 minuti la pagina mostra l'indirizzo: https://TUONOMEUTENTE.github.io/kakebo/

## 3. Installala sull'iPhone
1. Apri l'indirizzo con **Safari** (non con altri browser).
2. Tocca il pulsante Condividi (quadrato con la freccia) > "Aggiungi alla schermata Home" > Aggiungi.
3. Apri Kakebo dall'icona nuova: si avvia a schermo intero, come un'app, e funziona anche senza internet.
Non scade mai e non servono cavi.

## 4. Backup (importante)
I dati sono salvati solo sul tuo iPhone. Ogni tanto fai Altro > Crea backup e salva il file (per esempio in iCloud Drive
o inviandolo a te stesso). Se cancelli i dati di Safari o rimuovi l'app, senza backup li perdi.
Per ripristinare: Altro > Ripristina da backup.

## 5. Aggiornare l'app in futuro
Quando ti mando una versione nuova: su GitHub carica di nuovo i file nello stesso repository (sovrascrivono i vecchi)
e commit. Apri l'app due volte con la connessione attiva per ricevere l'aggiornamento. I dati non si perdono.
