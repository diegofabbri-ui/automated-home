# Casa Versatile — specifica di design

Data: 2027-01-01

## Scopo

Casa Versatile è un’app web interattiva per riconfigurare un appartamento di esempio. Le pareti interne si spostano, si aprono o si ritirano, e cambiano funzione. La stessa configurazione si vede sulla pianta e in una vista 3D, così la casa resta leggibile mentre diventa versatile.

L’app gira nel browser, senza account e senza server.

## Esperienza d’uso

L’app si apre sull’appartamento di esempio, già configurato. Il layout è diviso in due: a sinistra la pianta dall’alto, a destra la vista 3D dello stesso stato. Su schermi stretti le due viste si impilano, pianta sopra e 3D sotto.

L’utente seleziona una parete interna cliccandola sulla pianta. Con la parete selezionata può:

- spostarla di un passo lungo la griglia, nella direzione consentita;
- aprirla come passaggio;
- ritirarla, così i due ambienti adiacenti diventano uno spazio unico;
- riportarla allo stato chiuso;
- cambiare la funzione attiva: piena, luce, schermo, deposito o trasparenza.

In alto ci sono le scene Giorno, Notte, Ospiti e Lavoro. Scegliere una scena applica posizioni, aperture e funzioni salvate in quella scena. L’utente può salvare lo stato corrente nella scena attiva, oppure ripristinare l’appartamento iniziale.

Un messaggio breve conferma le azioni riuscite e spiega quelle rifiutate. L’interfaccia è in italiano.

## Appartamento di esempio

Superficie di riferimento: circa 70 m². Griglia con passo di 50 cm. Involucro rettangolare di 20 celle in larghezza e 14 celle in profondità, pari a 10 m × 7 m.

Ambienti iniziali, con confini allineati alla griglia:

| Ambiente | Uso iniziale |
| --- | --- |
| Ingresso | Accesso |
| Soggiorno | Zona giorno |
| Cucina | Zona giorno, separata dal soggiorno da una parete interna |
| Studio | Zona lavoro |
| Camera | Zona notte |
| Bagno | Servizio |

Le pareti esterne sono fisse, chiuse e con funzione piena. Non si selezionano per lo spostamento.

Adiacenze iniziali, necessarie alle scene:

- l’ingresso confina con soggiorno e cucina;
- il soggiorno confina con cucina, studio e camera;
- la cucina confina con il bagno;
- la camera confina con il bagno.

Le pareti interne iniziali sono chiuse e con funzione piena, salvo dove una scena dice diversamente. Ogni parete interna separa esattamente due ambienti e sta su un segmento orizzontale o verticale della griglia. La disposizione precisa delle celle si fissa nell’implementazione, purché rispetti queste adiacenze, l’involucro e il minimo di 4 m² per ambiente.

Porte di accesso e finestre esterne sono solo decorative: non si spostano e non cambiano la topologia degli ambienti.

## Modello delle pareti

Ogni parete interna ha:

- un identificativo stabile;
- orientamento orizzontale o verticale;
- posizione sulla griglia;
- stato: `chiusa`, `aperta` o `ritirata`;
- funzione: `piena`, `luce`, `schermo`, `deposito` o `trasparenza`;
- i due ambienti che separa quando è chiusa.

Regole di spostamento:

- una parete si muove solo perpendicolarmente alla propria lunghezza, di una cella alla volta;
- lo spostamento è rifiutato se la parete esce dall’involucro, se si sovrappone a un’altra parete, o se un ambiente scende sotto 4 m²;
- una parete aperta o ritirata può essere spostata solo dopo essere tornata chiusa;
- se lo spostamento non è valido, la parete resta dov’era.

Regole di stato:

- `chiusa`: gli ambienti restano separati e la parete è visibile sulla pianta e in 3D;
- `aperta`: sulla parete compare un passaggio; gli ambienti restano distinti e la parete resta visibile;
- `ritirata`: la parete scompare dalla pianta e dalla vista 3D; i due ambienti si uniscono e il nome mostrato è la combinazione dei due, per esempio “Soggiorno + Studio”.

La funzione resta associata alla parete anche quando è aperta. Una parete ritirata non mostra una funzione finché non torna visibile. Cambiare funzione non sposta la parete.

Effetto visivo delle funzioni:

- piena: superficie opaca neutra;
- luce: la parete emette luce calda nell’ambiente;
- schermo: la parete mostra un riquadro scuro con un contenuto grafico semplice;
- deposito: la parete mostra moduli e ante;
- trasparenza: la parete è semitrasparente e lascia vedere l’ambiente oltre.

## Scene

Quattro scene sono definite sull’appartamento di esempio:

- **Giorno**: ambienti separati, pareti chiuse e funzione piena, luce diurna.
- **Notte**: le pareti della camera restano chiuse, le pareti che separano la camera dagli altri ambienti usano funzione luce a intensità bassa, e la vista 3D è più scura.
- **Ospiti**: la parete tra soggiorno e studio è ritirata, lo spazio unito si chiama “Soggiorno + Studio”, e la parete ancora visibile tra soggiorno e camera usa la funzione schermo.
- **Lavoro**: lo studio è isolato con pareti chiuse, la parete tra studio e soggiorno usa la funzione schermo, e le altre pareti restano chiuse e piene.

Applicare una scena sostituisce posizioni, stati e funzioni delle pareti interne con quelli salvati nella scena. Gli arredi di base restano negli ambienti di appartenenza e non bloccano gli spostamenti.

L’utente può salvare la configurazione corrente sopra la scena attiva. Il salvataggio aggiorna solo quella scena. “Ripristina appartamento” riporta pianta e scene ai valori iniziali e cancella le modifiche salvate.

## Salvataggio

Lo stato corrente e le scene modificate si salvano in `localStorage`, con una chiave versionata. Al caricamento, se i dati mancano, l’app parte dall’appartamento di esempio. Se i dati ci sono ma non sono leggibili o non superano la validazione, l’app riparte dall’appartamento di esempio e mostra il messaggio: “Configurazione salvata non leggibile. Ripristinato l’appartamento di esempio.”

Il salvataggio avviene dopo ogni modifica valida e dopo il salvataggio di una scena. Non c’è sincronizzazione tra dispositivi.

## Struttura

L’app è una pagina statica. I moduli hanno responsabilità separate:

- **stato**: griglia, ambienti, pareti, scena attiva e messaggi;
- **regole**: validazione degli spostamenti, calcolo degli ambienti uniti, applicazione e salvataggio delle scene;
- **pianta**: disegno 2D, selezione e comandi della parete;
- **vista 3D**: rappresentazione Three.js dello stesso stato;
- **persistenza**: lettura, validazione e scrittura su `localStorage`.

La pianta e la vista 3D leggono lo stato e inviano comandi. Non si aggiornano a vicenda. Le regole non dipendono dal disegno.

Flusso di un comando:

1. L’interfaccia chiede un’azione allo stato.
2. Le regole accettano o rifiutano l’azione.
3. Se è accettata, lo stato cambia, la pianta e la vista 3D si ridisegnano, e la persistenza salva.
4. Se è rifiutata, lo stato resta invariato e compare il motivo.

## Errori

| Situazione | Comportamento |
| --- | --- |
| Spostamento fuori involucro, sovrapposizione o ambiente troppo piccolo | Nessun cambiamento; messaggio con il motivo |
| Spostamento di una parete aperta o ritirata | Nessun cambiamento; messaggio che chiede di chiuderla prima |
| Dati salvati non validi | Ripristino dell’appartamento di esempio e messaggio |
| Vista 3D non disponibile | La pianta resta usabile e un messaggio indica che la vista 3D non è partita |

## Verifica

Test automatici delle regole, senza interfaccia:

- spostamento valido di una parete chiusa;
- rifiuto per uscita dall’involucro, sovrapposizione, ambiente sotto 4 m², e parete non chiusa;
- unione dei nomi quando una parete è ritirata, e ritorno ai nomi separati quando torna chiusa;
- cambio funzione senza spostamento;
- applicazione di ciascuna scena iniziale;
- salvataggio della scena attiva e ripristino dell’appartamento;
- dati salvati non validi che riportano all’appartamento di esempio.

Verifica manuale nel browser:

- selezione e comandi sulla pianta;
- aggiornamento corrispondente nella vista 3D;
- passaggio tra le quattro scene;
- ricarica della pagina con la configurazione conservata;
- layout su larghezza desktop e su larghezza stretta.

## Fuori ambito

- account, server e sincronizzazione tra dispositivi;
- disegno di una pianta da zero o importazione di una casa reale;
- controllo di dispositivi domotici reali;
- fisica, collisioni degli arredi e camminata in prima persona.
