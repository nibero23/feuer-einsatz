/* =====================================================================
   daten.js  –  ALLE TEXTE UND REGELN DES BÜRO-EINSATZES
   =====================================================================
   Hier könnt ihr Texte, Feuerlöscher, Brände, das Notruf-Gespräch und
   die Auswertung ändern, ohne den Rest vom Code anzufassen.

   Drei Regeln:
   1. Texte stehen zwischen geraden Anführungszeichen: "so".
   2. Im Text selbst deutsche Anführungszeichen „so“ benutzen, keine geraden.
   3. Hinter jedem Eintrag steht ein Komma.
   Wörter in geschweiften Klammern wie {name} ersetzt das Spiel – nicht ändern.
   Nach dem Speichern im Browser F5 drücken.
   ===================================================================== */

"use strict";

// ---------------------------------------------------------------------
// CREDITS (stehen unten im Hauptmenü, jede Zeile einzeln)
// Achtung: Auf GitHub Pages kann das jeder lesen.
// ---------------------------------------------------------------------
const CREDITS = [
  "Ein Spiel von Niclas Rosenmüller und Marvin Sandtel",
  "Klasse Eit25-2, BBS-Lingen TG",
  "Programmiert mit Unterstützung von Claude Code",
  "Beitrag zum JWSL-Kreativwettbewerb „Lass nichts anbrennen!“ 2026/27",
];


// ---------------------------------------------------------------------
// DIE (ERFUNDENE) FIRMA – steht auf dem Fluchtplan und wird beim Notruf gefragt
// ---------------------------------------------------------------------
const FIRMA = {
  name: "Muster GmbH",
  adresse: "Musterstraße 12, Musterstadt",
  sammelstelle: "Parkplatz vor dem Haupteingang",
};


// ---------------------------------------------------------------------
// TEXTE AUF DEN BILDSCHIRMEN
// ---------------------------------------------------------------------
const TEXTE = {
  titel:      "Feuer-Einsatz",
  untertitel: "Brandschutz zum Mitmachen",

  bueroTitel: "Büro-Einsatz",
  bueroText:  "Du sitzt im Büro an deinem Schreibtisch. Plötzlich riecht es verbrannt … Finde heraus, was brennt, warne alle, ruf die Feuerwehr und lösch das Feuer – aber nur, wenn du dich dabei nicht selbst in Gefahr bringst. Du entscheidest selbst, was du wann tust. Am Ende siehst du, was du richtig gemacht hast.",
  bueroStart: "Büro-Einsatz starten",
  stadtTitel: "Extra: Stadt-Einsatz",
  stadtText:  "Von oben gesehen: Lauf durch eine kleine Stadt und lösch Brände mit dem passenden Feuerlöscher.",
  stadtLink:  "Stadt-Einsatz öffnen",
  steuerungTitel: "Steuerung",
  spalteWas:      "Was",
  spaltePC:       "PC",
  spalteHandy:    "Handy / Tablet",
  steuerungTipp:  "Tipp fürs Handy: am besten quer halten.",
  pauseHinweis:   "Das Spiel ist angehalten. Mit „Weiter“ oder Esc geht es weiter.",
  rekord:     "Dein bester Einsatz:",
  keinWebGL:  "Dein Browser kann leider keine 3D-Grafik (WebGL) anzeigen. Probier einen aktuellen Browser wie Chrome, Edge, Firefox oder Safari. Der Stadt-Einsatz funktioniert trotzdem.",

  einstiegTitel: "Montag, 9:41 Uhr",
  einstiegText:  "Du sitzt im Großraumbüro der {firma} an deinem Schreibtisch. Deine Kollegen Jana und Tom arbeiten auch schon. Alles ist ruhig …",
  einstiegPC:    "Klick gleich ins Bild, dann kannst du dich mit der Maus umsehen.",
  einstiegKnopf: "Einsatz beginnen",
  mausHinweis:   "Klick ins Bild, um dich mit der Maus umzusehen",

  gesundheit: "Gesundheit",
  pause:      "Pause",
  weiter:     "Weiter",
  abbrechen:  "Einsatz abbrechen",
  tonAus:     "Ton aus",
  tonAn:      "Ton an",
  planTitel:  "Flucht- und Rettungsplan",
  planZu:     "Schließen (E)",

  // Handy-Knöpfe für Touch
  knopfBenutzen: "Benutzen",
  knopfSpruehen: "Sprühen",
  knopfDucken:   "Ducken",
  knopfHandy:    "Handy",
  knopfAblegen:  "Ablegen",
  knopfAufstehen: "Aufstehen",
  handyAnrufen:  "Anrufen",
  handyLoeschen: "Löschen",
  handyAuflegen: "Auflegen",
  handyWeg:      "Handy weg (H)",

  // Auswertung
  endeSammelstelle: "Du bist an der Sammelstelle",
  endeBewusstlos:   "Du bist im Rauch bewusstlos geworden",
  endeBewusstlosText: "Rauch ist giftig. Schon wenige Atemzüge können bewusstlos machen. Die Feuerwehr hat dich rausgeholt.",
  endeFeuerwehr:    "Die Feuerwehr hat dich im Gebäude gefunden",
  endeFeuerwehrText: "Nach einem Brand gehören alle zur Sammelstelle, damit die Feuerwehr weiß, wer noch im Gebäude ist.",
  endeAbgebrochen:  "Einsatz abgebrochen",
  endeZeit:   "Dauer des Einsatzes: {zeit}",
  ergebnis:   "{prozent} % richtig",
  neuerRekord: "Neuer Rekord!",
  nochmal:    "Nochmal",
  zumMenue:   "Hauptmenü",
  richtig:    "Richtig",
  falsch:     "Falsch",
  teilweise:  "Teilweise",
};


// ---------------------------------------------------------------------
// STEUERUNG – steht im Hauptmenü, vor dem Spiel und im Pausenmenü
// was = was man tun will, pc = Tasten am PC, handy = Knöpfe am Handy
// ---------------------------------------------------------------------
const STEUERUNG = [
  { was: "Laufen",                          pc: "W A S D oder Pfeiltasten ↑ ↓",                   handy: "Steuerkreuz links" },
  { was: "Sprinten",                        pc: "Shift gedrückt halten",                           handy: "Steuerkreuz ganz an den Rand" },
  { was: "Umsehen",                         pc: "Maus (einmal ins Bild klicken), Pfeiltasten ← →", handy: "Rechts übers Bild wischen" },
  { was: "Benutzen: Löscher nehmen, Tür, Hausalarm, Fluchtplan, Kollegen warnen", pc: "E", handy: "Knopf „Benutzen“" },
  { was: "Sprühen (gedrückt halten)",       pc: "Leertaste oder linke Maustaste",                  handy: "Knopf „Sprühen“" },
  { was: "Ducken / Aufstehen",              pc: "C",                                               handy: "Knopf „Ducken“" },
  { was: "Handy (Notruf)",                  pc: "H, Nummer tippen, Enter. Antworten mit 1, 2, 3",  handy: "Knopf „Handy“" },
  { was: "Löscher abstellen",               pc: "Q",                                               handy: "Knopf „Ablegen“" },
  { was: "Pause und Steuerung ansehen",     pc: "Esc oder P",                                      handy: "Knopf „Pause“ oben rechts" },
];


// ---------------------------------------------------------------------
// MELDUNGEN WÄHREND DES SPIELS
// ---------------------------------------------------------------------
const MELDUNGEN = {
  riechen:        "Riechst du das? Irgendwas riecht verbrannt …",
  aufstehen:      "Du stehst auf.",
  nehmen:         "{loescher} genommen. Auf dem Etikett steht: Brandklassen {klassen}.",
  haendeVoll:     "Du hast schon einen Löscher in der Hand. Stell ihn erst ab (Q).",
  abgestellt:     "Löscher abgestellt.",
  aufgehoben:     "{loescher} aufgehoben.",
  zurueckGehaengt:"Benutzte Löscher nie zurückhängen! Der Nächste verlässt sich darauf, dass er voll ist. Stell ihn auf den Boden und melde ihn zum Nachfüllen.",
  zurueckOk:      "Löscher zurück an den Halter gehängt.",
  sicherung:      "Sicherungsstift gezogen. Jetzt in kurzen Stößen auf den Brandherd sprühen.",
  leer:           "Der Löscher ist leer. Stell ihn ab (Q) – nicht zurück an die Wand hängen.",
  zuWeit:         "Zu weit weg: Der {loescher} reicht nur etwa {meter} m weit.",
  zuNahElektro:   "Zu nah! An Elektrogeräten mindestens 1 m Abstand halten.",
  zuNahFett:      "Zu nah! Bei Fettbrand mindestens 1 m Abstand, sonst spritzt brennendes Fett.",
  nurFlammen:     "Du triffst nur die Flammen. Ziel tiefer – auf die Glut am Brandherd.",
  stoss:          "Lieber in kurzen Stößen sprühen: So siehst du, ob es wirkt, und sparst Löschmittel.",
  rueckzuendung:  "Rückzündung! Die Glut war noch nicht aus. Immer auf den Brandherd zielen.",
  geloescht:      "Das Feuer ist aus! Verlass den Raum, schließ die Tür und geh zur Sammelstelle. Die Feuerwehr muss trotzdem noch kontrollieren.",
  zuGross:        "Das Feuer ist zu groß für einen Feuerlöscher! Raus hier, Tür zu, Feuerwehr rufen.",
  imRauch:        "Du stehst im Rauch! Rauch ist giftig – raus aus der Rauchfahne oder duck dich (C).",
  hitze:          "Zu nah am Feuer – die Hitze verbrennt dich!",
  alarm:          "Hausalarm ausgelöst! Alle im Gebäude werden gewarnt. Die Feuerwehr ruft der Hausalarm aber nicht – das musst du selbst tun (112).",
  alarmLaeuft:    "Der Hausalarm läuft schon.",
  gewarnt:        "{name}: „Okay, ich gehe raus zur Sammelstelle!“",
  aufzug:         "Im Brandfall nie den Aufzug benutzen! Er kann stecken bleiben oder dich mitten in den Rauch fahren. Nimm die Treppe.",
  deckel:         "Deckel drauf und Herd aus – dem Feuer fehlt jetzt der Sauerstoff. Genau richtig bei einem kleinen Fettbrand!",
  deckelZuGross:  "Das Feuer ist schon zu groß für den Deckel.",
  inDerTuer:      "Du stehst in der Tür. Geh erst durch.",
  handySpruehen:  "Mit dem Handy in der Hand kannst du nicht löschen. Erst auflegen oder Handy weg (H).",
  feuerwehr:      "Du hörst das Martinshorn – die Feuerwehr kommt.",
  vollbrand:      "Der ganze Raum steht in Flammen (Vollbrand)!",
  etage:          "Treppenhaus – {etage}",
  co2Raum:        "CO₂ verdrängt den Sauerstoff. Nach dem Löschen in einem kleinen Raum sofort raus und lüften lassen!",
};


// ---------------------------------------------------------------------
// FEUERLÖSCHER
// name       = steht auf dem Löscher
// klassen    = Brandklassen auf dem Etikett
// reichweite = so weit kommt der Strahl (Meter)
// sekunden   = so lange kann man sprühen
// farbe      = Farbe des Etiketts im Spiel (echte Löscher sind alle rot,
//              die Farbe hilft nur beim Unterscheiden)
// ---------------------------------------------------------------------
const LOESCHER = {
  schaum: { name: "Schaumlöscher 6 l",   klassen: "A, B",                         reichweite: 4,   sekunden: 12, farbe: "#f9a825" },
  co2:    { name: "CO₂-Löscher 5 kg",    klassen: "B, für Elektrogeräte geeignet", reichweite: 2.5, sekunden: 12, farbe: "#263238" },
  pulver: { name: "Pulverlöscher 6 kg",  klassen: "A, B, C",                      reichweite: 5,   sekunden: 12, farbe: "#8e24aa" },
  fett:   { name: "Fettbrandlöscher 6 l", klassen: "A, F",                        reichweite: 3,   sekunden: 12, farbe: "#2e7d32" },
};

const KLASSEN_NAMEN = {
  A: "A – feste Stoffe (Papier, Holz, Pappe)",
  B: "B – Flüssigkeiten (Lack, Benzin)",
  F: "F – Speiseöl und -fett",
  Elektro: "Elektrogeräte",
};


// ---------------------------------------------------------------------
// WELCHER LÖSCHER PASST ZU WELCHEM BRAND?
//   gut         = löscht schnell
//   geht        = löscht, aber nicht ideal (Hinweis, halbe Punkte)
//   wirkungslos = die Flammen gehen kurz runter, die Glut bleibt (Hinweis)
//   gefaehrlich = das Feuer springt hoch, du wirst verletzt (Hinweis)
// Quellen: ADAC, DGUV, Weka (Brandschutz), Stand 11/2026.
// Vereinfacht für das Spiel: Was ein Löscher wirklich kann, steht immer
// auf seinem Etikett.
// ---------------------------------------------------------------------
const WIRKUNG = {
  A: {
    schaum: { art: "gut" },
    pulver: { art: "gut" },
    co2:    { art: "wirkungslos", hinweis: "CO₂ ist nicht für Glutbrände (Klasse A) geeignet: Die Flammen gehen kurz aus, aber die Glut flammt wieder auf. Nimm Schaum oder Pulver." },
    fett:   { art: "gut" },
  },
  B: {
    schaum: { art: "gut" },
    pulver: { art: "gut" },
    co2:    { art: "gut" },
    fett:   { art: "geht", hinweis: "Fettbrandlöscher sind für Speiseöl und -fett gedacht. Für brennende Flüssigkeiten wie Lack besser Schaum, Pulver oder CO₂." },
  },
  F: {
    schaum: { art: "gefaehrlich", hinweis: "Schaum enthält Wasser und ist bei Fettbränden gefährlich: Das Wasser verdampft schlagartig und reißt brennendes Fett mit. Nimm den Fettbrandlöscher oder einen Deckel." },
    pulver: { art: "wirkungslos", hinweis: "Pulver ist für Fettbrände nicht gedacht: Das heiße Fett entzündet sich wieder. Nimm den Fettbrandlöscher oder einen Deckel." },
    co2:    { art: "gefaehrlich", hinweis: "Der kräftige CO₂-Strahl kann brennendes Fett herausschleudern. Nimm den Fettbrandlöscher oder einen Deckel." },
    fett:   { art: "gut" },
  },
  Elektro: {
    schaum: { art: "geht", hinweis: "Schaum enthält Wasser. An Elektrogeräten nur, wenn auf dem Etikett „bis 1000 V“ steht, und nur mit mindestens 1 m Abstand. Besser: CO₂." },
    pulver: { art: "geht", hinweis: "Gelöscht, aber das Pulver verschmutzt und beschädigt die Elektronik. Besser: CO₂." },
    co2:    { art: "gut" },
    fett:   { art: "geht", hinweis: "Fettbrandlöscher sind für Speisefett gedacht. An Elektrogeräten besser CO₂." },
  },
};


// ---------------------------------------------------------------------
// WAS BRENNEN KANN – bei jedem Einsatz wird eins davon ausgelost
// etage      = auf welcher Etage (id aus ETAGEN in karte.js: eg, og1, og2)
// raum       = in welchem Raum (id aus den Räumen dieser Etage)
// x, y, z    = Ort des Brandherds in Metern (y = Höhe über dem Boden)
// groesse    = wie breit der Brandherd ist (Meter)
// wind       = in diese Richtung zieht der Rauch (zum gekippten Fenster);
//              [0, 0] = Raum ohne Fenster, der Rauch steigt nur nach oben
// deckel     = true: Man kann einen Deckel drauflegen
// hinweis    = wird nach dem Löschen gezeigt (z. B. bei CO₂ im kleinen Raum)
// notruf     = was man der Leitstelle sagen sollte
// kollegeSagt= was ein Kollege sagt, wenn er den Rauch bemerkt
// ---------------------------------------------------------------------
const SZENARIEN = [
  // ----- 2. Obergeschoss -----
  {
    id: "papierkorb", name: "Papierkorb", klasse: "A", etage: "og2", raum: "buero",
    x: 10.6, y: 0.25, z: 6.2, groesse: 0.35, wind: [0, -1],
    notruf: "Im Großraumbüro brennt ein Papierkorb, es qualmt stark.",
    kollegeSagt: "Da hinten qualmt es! Bei den Schreibtischen!",
  },
  {
    id: "steckdose", name: "Mehrfachsteckdose", klasse: "Elektro", etage: "og2", raum: "buero",
    x: 6.15, y: 0.05, z: 5.75, groesse: 0.3, wind: [0, -1],
    notruf: "Im Großraumbüro brennt eine Mehrfachsteckdose am Boden, es qualmt stark.",
    kollegeSagt: "Riechst du das? Da hinten am Boden qualmt was!",
  },
  {
    id: "pfanne", name: "Pfanne auf dem Herd", klasse: "F", etage: "og2", raum: "kueche",
    x: 15.95, y: 0.95, z: 3.3, groesse: 0.25, wind: [0, -1], deckel: true,
    notruf: "In der Teeküche brennt Fett in einer Pfanne auf dem Herd.",
    kollegeSagt: "Da kommt Rauch aus der Teeküche! Hat da jemand was auf dem Herd vergessen?",
  },
  {
    id: "kopierer", name: "Kopierer", klasse: "Elektro", etage: "og2", raum: "kopie",
    x: 25.0, y: 0.7, z: 0.93, groesse: 0.4, wind: [0, -1],
    notruf: "Im Kopierraum brennt der Kopierer.",
    kollegeSagt: "Aus dem Kopierraum kommt Rauch!",
  },
  {
    id: "kartons", name: "Kartons", klasse: "A", etage: "og2", raum: "kopie",
    x: 26.75, y: 0.3, z: 6.5, groesse: 0.45, wind: [0, -1],
    notruf: "Im Kopierraum brennen Kartons mit Papier.",
    kollegeSagt: "Aus dem Kopierraum kommt Rauch!",
  },
  // ----- 1. Obergeschoss -----
  {
    id: "server", name: "Serverschrank", klasse: "Elektro", etage: "og1", raum: "server",
    x: 16.5, y: 1.0, z: 1.25, groesse: 0.35, wind: [0, 0],
    hinweis: "co2Raum",
    notruf: "Im Serverraum brennt ein Serverschrank.",
    kollegeSagt: "Riechst du das? Das kommt aus dem Serverraum!",
  },
  {
    id: "papierkorb_og1", name: "Papierkorb", klasse: "A", etage: "og1", raum: "buero_b",
    x: 12.35, y: 0.25, z: 6.2, groesse: 0.35, wind: [0, -1],
    notruf: "In einem Büro brennt ein Papierkorb, es qualmt stark.",
    kollegeSagt: "Da drüben in Büro B qualmt es!",
  },
  {
    id: "drucker", name: "Kopierer", klasse: "Elektro", etage: "og1", raum: "drucker",
    x: 15.5, y: 0.7, z: 13.93, groesse: 0.4, wind: [0, 0],
    notruf: "Im Druckerraum brennt der Kopierer.",
    kollegeSagt: "Aus dem Druckerraum kommt Rauch!",
  },
  {
    id: "steckdose_og1", name: "Mehrfachsteckdose", klasse: "Elektro", etage: "og1", raum: "buero_c",
    x: 6.3, y: 0.05, z: 17.6, groesse: 0.3, wind: [-1, 0],
    notruf: "In einem Büro brennt eine Mehrfachsteckdose am Boden.",
    kollegeSagt: "Da unten am Boden qualmt was!",
  },
  // ----- Erdgeschoss -----
  {
    id: "fritteuse", name: "Fritteuse", klasse: "F", etage: "eg", raum: "kueche",
    x: 15.5, y: 0.9, z: 0.93, groesse: 0.3, wind: [0, -1],
    notruf: "In der Großküche brennt das Fett in einer Fritteuse.",
    kollegeSagt: "Die Fritteuse in der Küche brennt!",
  },
  {
    id: "lackdosen", name: "Lackdosen", klasse: "B", etage: "eg", raum: "werkstatt",
    x: 24.0, y: 0.2, z: 6.5, groesse: 0.45, wind: [0, -1],
    notruf: "In der Werkstatt brennen Lackdosen.",
    kollegeSagt: "In der Werkstatt brennt was! Da stehen doch die Lackdosen!",
  },
  {
    id: "kartons_eg", name: "Kartons", klasse: "A", etage: "eg", raum: "lager",
    x: 15.0, y: 0.3, z: 18.9, groesse: 0.45, wind: [0, 0],
    notruf: "Im Lager brennen Kartons.",
    kollegeSagt: "Aus dem Lager kommt Rauch!",
  },
];

// Startplätze beim Zufallseinsatz: man beginnt auf der Etage, auf der es brennt
const STARTPLAETZE = {
  eg:  { x: 6.6, z: 6.9, blick: 0, sitzt: true },     // Kantine, am Tisch
  og1: { x: 2.6, z: 3.8, blick: 0, sitzt: true },     // Büro A, am Schreibtisch
  og2: { x: 7.2, z: 3.8, blick: 0, sitzt: true },     // Großraumbüro, am Schreibtisch
};


// ---------------------------------------------------------------------
// DER NOTRUF
// art bei den Antworten:
//   richtig          = stimmt
//   ok               = ehrlich, aber ungenau (zählt als richtig)
//   falsch           = stimmt nicht (Fehler in der Auswertung)
//   unklar           = die Leitstelle fragt nach (folge = ihre Nachfrage)
//   wennGewarnt      = stimmt nur, wenn alle gewarnt sind
//   wennNichtGewarnt = stimmt nur, wenn noch nicht alle gewarnt sind
// {notruf} = Satz des Szenarios, {falschNotruf} = Satz eines anderen Szenarios
// ---------------------------------------------------------------------
const NOTRUF = {
  nummer: "112",
  leitstelle: "Leitstelle Feuerwehr",
  polizei: "Polizei-Notruf. Für Brände ist die Feuerwehr unter der 112 zuständig. Ich verbinde Sie, einen Moment bitte …",
  keinAnschluss: "Kein Anschluss unter dieser Nummer.",
  begruessung: "Notruf Feuerwehr und Rettungsdienst.",
  fragen: [
    {
      frage: "Wo genau ist der Notfallort? Ich brauche Straße, Hausnummer, Ort und Stockwerk.",
      antworten: [
        { text: "{firma}, {adresse}, {etage}.", art: "richtig" },
        { text: "{firma}, {adresse}, {falscheEtage}.", art: "falsch", folge: "{falscheEtage}, verstanden." },
        { text: "Bei uns in der Firma, im Büro!", art: "unklar", folge: "Das reicht mir nicht. Wie lautet die genaue Adresse mit Stockwerk?" },
      ],
    },
    {
      frage: "Was ist passiert? Was brennt?",
      antworten: [
        { text: "{notruf}", art: "richtig" },
        { text: "Es riecht verbrannt und raucht stark. Was genau brennt, weiß ich noch nicht.", art: "ok" },
        { text: "{falschNotruf}", art: "falsch" },
      ],
    },
    {
      frage: "Sind Menschen verletzt oder noch in Gefahr?",
      antworten: [
        { text: "Niemand ist verletzt. Alle sind gewarnt und verlassen das Gebäude.", art: "wennGewarnt" },
        { text: "Niemand ist verletzt, aber es sind noch Kollegen im Büro.", art: "wennNichtGewarnt" },
        { text: "Weiß ich nicht.", art: "unklar", folge: "Dann warnen Sie bitte alle im Gebäude, zum Beispiel mit dem Hausalarm. Sind gerade noch Leute drin?" },
      ],
    },
    {
      frage: "Wie heißen Sie, und erreichen wir Sie unter dieser Nummer?",
      antworten: [
        { text: "Ich bin Azubi bei der {firma}. Sie erreichen mich unter dieser Handynummer.", art: "richtig" },
        { text: "Ist doch egal, kommen Sie einfach schnell!", art: "falsch", folge: "Ihr Name und Ihre Nummer helfen uns, falls wir Rückfragen haben." },
      ],
    },
  ],
  verstanden: "Verstanden.",
  schluss: "Die Feuerwehr ist alarmiert und unterwegs. Bringen Sie sich in Sicherheit, schließen Sie die Türen hinter sich und gehen Sie zur Sammelstelle. Ich beende jetzt das Gespräch.",
  beendet: "Die Leitstelle hat das Gespräch beendet.",
  zuFrueh: "Du hast aufgelegt, bevor die Leitstelle fertig war. Immer warten, bis die Leitstelle das Gespräch beendet – sie hat vielleicht noch Fragen.",
  ich: "Ich",
};


// ---------------------------------------------------------------------
// AUSWERTUNG
// punkte = so viel zählt dieser Punkt. {platzhalter} setzt das Spiel ein.
// ---------------------------------------------------------------------
const AUSWERTUNG = {
  warnen: { titel: "Alle gewarnt", punkte: 15,
    gut: "Du hast alle gewarnt ({wie}).",
    schlecht: "Nicht alle wurden gewarnt. Lös den Hausalarm aus oder sag den Kollegen Bescheid, damit alle rauskommen." },
  notruf: { titel: "Notruf 112", punkte: 20,
    gut: "Du hast die 112 gewählt.",
    halb: "Du hast die 110 gewählt. Das ist die Polizei – für Feuer und Rettungsdienst ist die 112 richtig.",
    schlecht: "Du hast die Feuerwehr nicht gerufen. Auch wenn das Feuer aus ist: immer 112 wählen, die Feuerwehr muss kontrollieren." },
  adresse: { titel: "Genaue Adresse", punkte: 10,
    gut: "Die Feuerwehr hatte die richtige Adresse mit Stockwerk.",
    schlecht: "Die Feuerwehr hatte keine oder eine falsche Adresse. Sie steht zum Beispiel auf dem Fluchtplan." },
  gespraech: { titel: "Notruf-Gespräch", punkte: 10,
    gut: "Du hast alle Fragen richtig beantwortet und gewartet, bis die Leitstelle aufgelegt hat.",
    schlecht: "{grund}" },
  feuer: { titel: "Brand bekämpft", punkte: 15,
    gut: "Das Feuer ist aus.",
    gutRaus: "Das Feuer war zu groß – richtig, dass du dich nicht in Gefahr gebracht hast.",
    halb: "Du hast keinen Löschversuch gemacht, obwohl das Feuer noch klein war. Ein Entstehungsbrand lässt sich oft mit einem Feuerlöscher löschen – wenn du dich dabei nicht in Gefahr bringst.",
    schlecht: "Das Feuer brennt noch." },
  loescher: { titel: "Passender Löscher", punkte: 15,
    gut: "Du hast das passende Löschmittel benutzt.",
    halb: "Das hat gewirkt, war aber nicht ideal: {hinweis}",
    schlecht: "{hinweis}" },
  ruecken: { titel: "Fluchtweg im Rücken", punkte: 10,
    gut: "Beim Löschen war der Ausgang hinter dir.",
    schlecht: "Beim Löschen war der Ausgang nicht hinter dir. Stell dich immer so hin, dass du schnell raus kannst." },
  rauch: { titel: "Raus aus dem Rauch", punkte: 10,
    gut: "Du warst kaum im Rauch.",
    schlecht: "Du warst {sekunden} Sekunden im Rauch. Rauch ist giftig: Stell dich nicht in die Rauchfahne und bleib unten (ducken)." },
  ziel: { titel: "Auf den Brandherd gezielt", punkte: 5,
    gut: "Du hast auf die Glut am Brandherd gezielt.",
    schlecht: "Du hast vor allem in die Flammen gesprüht. Ziel auf die Glut am Brandherd, sonst flammt es wieder auf." },
  stoss: { titel: "In Stößen gelöscht", punkte: 5,
    gut: "Du hast in kurzen Stößen gesprüht.",
    schlecht: "Du hast lange am Stück gesprüht. Kurze Stöße sparen Löschmittel, und du siehst, ob es wirkt." },
  abstand: { titel: "Sicherheitsabstand", punkte: 5,
    gut: "Du hast genug Abstand gehalten.",
    schlecht: "Du warst zu nah dran. Bei Elektro- und Fettbränden mindestens 1 m Abstand halten." },
  aufhaengen: { titel: "Benutzten Löscher nicht zurückgehängt", punkte: 5,
    gut: "Du hast den benutzten Löscher nicht zurückgehängt.",
    schlecht: "Du hast einen benutzten Löscher zurück an die Wand gehängt. Der Nächste verlässt sich darauf, dass er voll ist." },
  tuer: { titel: "Tür zum Brandraum geschlossen", punkte: 10,
    gut: "Die Tür zum Brandraum war zu. So bleiben Rauch und Feuer drin.",
    schlecht: "Die Tür zum Brandraum ({raum}) blieb offen. Eine geschlossene Tür hält Rauch und Feuer auf." },
  aufzug: { titel: "Keinen Aufzug benutzt", punkte: 5,
    gut: "Du hast nicht versucht, den Aufzug zu nehmen.",
    schlecht: "Du wolltest den Aufzug nehmen. Im Brandfall immer die Treppe!" },
  sammelstelle: { titel: "Sammelstelle", punkte: 10,
    gut: "Du bist über das Treppenhaus zur Sammelstelle ({sammelstelle}) gegangen.",
    schlecht: "Du bist nicht zur Sammelstelle gekommen." },
};

// Note nach Prozent (von oben nach unten geprüft)
const NOTEN = [
  { ab: 90, titel: "Vorbildlich!" },
  { ab: 70, titel: "Gut gemacht" },
  { ab: 50, titel: "Da geht noch was" },
  { ab: 0,  titel: "Das war gefährlich" },
];


// ---------------------------------------------------------------------
// SPIELWERTE
// ---------------------------------------------------------------------
const SPIELWERTE = {
  brandBeginn:     5,       // Sekunden bis das Feuer anfängt
  riechenNach:     14,      // Sekunden bis „Riechst du das?“
  kollegeNach:     24,      // Sekunden bis Jana etwas sagt
  brandStart:      8,       // Stärke am Anfang (0 bis 100)
  brandWachstum:   0.0105,  // je größer, desto schneller wächst das Feuer
  zuGross:         60,      // ab dieser Stärke hilft ein Feuerlöscher kaum noch
  deckelBis:       50,      // bis zu dieser Stärke hilft der Deckel
  loeschenGut:     12,      // so viel Glut pro Sekunde löscht der passende Löscher
  loeschenGeht:    6,       // … ein nicht idealer Löscher
  sprungGefahr:    25,      // so viel wächst das Feuer bei einem gefährlichen Löscher
  schadenGefahr:   30,      // so viel Gesundheit kostet das
  rauchSchaden:    4,       // Gesundheit pro Sekunde im leichten Rauch …
  rauchSchadenDicht: 8,     // … zusätzlich im dichten Rauch
  hitzeSchaden:    12,      // Gesundheit pro Sekunde, wenn man zu nah am Feuer steht
  erholung:        3,       // Gesundheit pro Sekunde außerhalb vom Rauch
  rauchProduktion: 3.5,     // Kubikmeter Rauch pro Sekunde bei voller Stärke
  feuerwehrSekunden: 150,   // so lange braucht die Feuerwehr nach dem Notruf (im Spiel verkürzt)
  maxSekunden:     420,     // spätestens dann ist der Einsatz vorbei
  tempo:           2.6,     // Meter pro Sekunde beim Gehen
  tempoSprint:     4.3,     // … beim Sprinten (Shift)
  tempoGeduckt:    1.2,     // … geduckt
};
