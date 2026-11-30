/* =====================================================================
   daten.js  –  ALLE TEXTE, LÖSCHER, BRÄNDE UND SPIELREGELN
   =====================================================================
   Hier könnt ihr alles ändern, ohne etwas vom Programm zu verstehen.

   SO GEHT NICHTS KAPUTT:
   1. Texte stehen zwischen geraden Anführungszeichen: "so"
   2. Im Text selbst keine geraden " benutzen, sondern „so“ oder 'so'.
   3. Hinter jedem Eintrag steht ein Komma.
   4. Speichern, dann im Browser F5 drücken.
   ===================================================================== */


// ---------------------------------------------------------------------
// CREDITS (stehen unten auf dem Startbildschirm, jede Zeile einzeln)
// Achtung: Auf GitHub Pages kann das jeder lesen.
// ---------------------------------------------------------------------
const CREDITS = [
  "Ein Spiel von Niclas Rosenmüller und Marvin Sandtel",
  "Klasse Eit25-2, BBS-Lingen TG",
  "Programmiert mit Unterstützung von Claude Code",
  "Beitrag zum JWSL-Kreativwettbewerb „Lass nichts anbrennen!“ 2026/27",
];


// ---------------------------------------------------------------------
// TEXTE
// ---------------------------------------------------------------------
const TEXTE = {
  titel:      "Stadt-Einsatz",
  untertitel: "Lösch die Brände – mit dem richtigen Feuerlöscher",
  anleitung:  "In der Stadt brechen immer wieder Brände aus. Lauf hin, hol dir den passenden Feuerlöscher von der Wand und lösch das Feuer, bevor es außer Kontrolle gerät. Aber Vorsicht: Nicht jeder Löscher passt zu jedem Brand, und jeder Löscher wird irgendwann leer.",
  steuerung:  "PC: Laufen mit Pfeiltasten oder WASD, Sprühen mit der Leertaste (gedrückt halten), Löscher nehmen, tauschen oder auffüllen mit E, Brandklassen-Tafel mit T. Handy: Steuerkreuz und Knöpfe unter dem Spielfeld.",
  startButton: "Einsatz starten",

  leben:      "Leben",
  punkte:     "Punkte",
  zeit:       "Schicht",
  keinLoescher: "Kein Löscher – hol dir einen von der Wand (Taste E oder Knopf „Nehmen“)",
  leer:       "leer",
  nehmen:     "Nehmen / Füllen",
  spruehen:   "Sprühen",
  tafel:      "Brandklassen",
  tafelTitel: "Welcher Löscher passt?",
  weiter:     "Weiter",
  tonAus:     "Ton aus",
  tonAn:      "Ton an",

  // Meldungen ({brand}, {loescher} und {punkte} werden ersetzt)
  neuerBrand:      "Feuer! {brand} brennt.",
  geloescht:       "Gelöscht: {brand} (+{punkte})",
  ausserKontrolle: "{brand} brennt außer Kontrolle! Ein Leben weniger.",
  genommen:        "Du trägst jetzt: {loescher}",
  aufgefuellt:     "Aufgefüllt: {loescher}",
  istLeer:         "Dein Löscher ist leer! Tausch ihn an einem Wandhalter oder füll ihn an der Füllstation auf.",
  halterLeer:      "Hier hängt nur ein leerer Löscher.",
  verletzt:        "Ein Leben weniger!",

  // Ende
  endeGeschafft:   "Schicht geschafft!",
  endeVerloren:    "Einsatz abgebrochen",
  endeVerlorenText:"Keine Leben mehr. Merk dir die Hinweise unten und versuch es noch einmal.",
  statistik:       "{anzahl} Brände gelöscht",
  gelerntTitel:    "Das hast du gelernt:",
  rekord:          "Dein Rekord:",
  neuerRekord:     "Neuer Rekord!",
  nochmal:         "Nochmal",
};


// ---------------------------------------------------------------------
// SPIELWERTE (zum Ausprobieren und Feinabstimmen)
// ---------------------------------------------------------------------
const SPIELWERTE = {
  schichtSekunden: 180,   // so lange dauert eine Schicht
  leben:           3,
  brandStart:      20,    // so stark ist ein neuer Brand (Prozent)
  brandWachstum:   2.2,   // so viel Prozent pro Sekunde wächst ein Brand
  ersterBrand:     4,     // nach so vielen Sekunden bricht der erste Brand aus
  abstandStart:    10,    // Sekunden zwischen zwei Bränden am Anfang …
  abstandMin:      4,     // … und am Ende der Schicht
  maxBraende:      4,     // höchstens so viele Brände gleichzeitig
  verbrauch:       12.5,  // so viel Prozent Löschmittel pro Sekunde Sprühen (8 Sekunden)
  reichweite:      3.5,   // so weit sprüht ein Löscher (in Feldern)
  wirkungGut:      30,    // so schnell löscht der passende Löscher (Prozent pro Sekunde)
  wirkungGeht:     18,    // so schnell löscht ein Löscher, der „geht“
  sprungGefahr:    35,    // so viel wächst ein Brand bei einem gefährlichen Löscher
  punkteBrand:     10,    // Punkte pro gelöschtem Brand
  punkteBonus:     5,     // zusätzlich, wenn nur der passende Löscher benutzt wurde
  abzugGeht:       5,     // Abzug, wenn ein Löscher benutzt wurde, der nur „geht“
  punkteLeben:     20,    // am Ende der Schicht pro übrigem Leben
};


// ---------------------------------------------------------------------
// FEUERLÖSCHER
// zeichen = Buchstabe auf der Karte (karte.js) und auf dem Löscher
// farbe   = Farbe des Etiketts im Spiel (echte Löscher sind alle rot,
//           die Farbe hilft nur beim Unterscheiden)
// ---------------------------------------------------------------------
const LOESCHER = {
  wasser: { zeichen: "W", name: "Wasserlöscher",      etikett: "W",   farbe: "#1e88e5", nebel: "rgba(120, 180, 255, 0.8)" },
  schaum: { zeichen: "S", name: "Schaumlöscher",      etikett: "S",   farbe: "#f9a825", nebel: "rgba(255, 250, 235, 0.9)" },
  pulver: { zeichen: "P", name: "Pulverlöscher (ABC)", etikett: "P",  farbe: "#8e24aa", nebel: "rgba(240, 235, 250, 0.85)" },
  co2:    { zeichen: "C", name: "CO₂-Löscher",        etikett: "CO₂", farbe: "#263238", nebel: "rgba(230, 240, 245, 0.85)" },
  fett:   { zeichen: "F", name: "Fettbrandlöscher",   etikett: "F",   farbe: "#2e7d32", nebel: "rgba(235, 250, 235, 0.9)" },
};


// ---------------------------------------------------------------------
// WAS BRENNEN KANN
// zeichen = Buchstabe auf der Karte (karte.js)
// klasse  = Brandklasse: A (feste Stoffe), B (Flüssigkeiten),
//           F (Speiseöl und -fett) oder Elektro (Elektrogeräte)
// ---------------------------------------------------------------------
const BRAENDE = {
  f: { name: "Fritteuse",     klasse: "F" },
  k: { name: "Papierkorb",    klasse: "A" },
  o: { name: "Sofa",          klasse: "A" },
  a: { name: "Kartons",       klasse: "A" },
  l: { name: "Lackdosen",     klasse: "B" },
  c: { name: "Computer",      klasse: "Elektro" },
  r: { name: "Serverschrank", klasse: "Elektro" },
};


// ---------------------------------------------------------------------
// WELCHER LÖSCHER PASST ZU WELCHEM BRAND?
//   gut         = löscht schnell
//   geht        = löscht, aber nicht ideal (Punktabzug, Hinweis)
//   wirkungslos = löscht nicht (Hinweis)
//   gefaehrlich = das Feuer springt hoch, ein Leben weniger (Hinweis)
// Quellen: ADAC, DGUV, Weka (Brandschutz), Stand 11/2026.
// Vereinfacht für das Spiel: Was ein Löscher wirklich kann, steht immer
// auf seinem Etikett.
// ---------------------------------------------------------------------
const WIRKUNG = {
  A: {
    wasser: { art: "gut" },
    schaum: { art: "gut" },
    pulver: { art: "gut" },
    co2:    { art: "wirkungslos", hinweis: "CO₂ ist nicht für Glutbrände (Klasse A) geeignet: Die Glut flammt wieder auf. Nimm Wasser, Schaum oder Pulver." },
    fett:   { art: "gut" },
  },
  B: {
    wasser: { art: "gefaehrlich", hinweis: "Wasser auf brennender Flüssigkeit: Sie spritzt und das Feuer breitet sich aus! Für Lack und Benzin: Schaum, Pulver oder CO₂." },
    schaum: { art: "gut" },
    pulver: { art: "gut" },
    co2:    { art: "gut" },
    fett:   { art: "geht", hinweis: "Fettbrandlöscher sind für Speiseöl und -fett gedacht. Für brennende Flüssigkeiten wie Lack besser Schaum, Pulver oder CO₂." },
  },
  F: {
    wasser: { art: "gefaehrlich", hinweis: "Fettexplosion! Wasser verdampft schlagartig und reißt das brennende Fett mit. Bei Fettbrand nur den Fettbrandlöscher (oder einen Deckel)." },
    schaum: { art: "gefaehrlich", hinweis: "Schaum enthält Wasser und ist bei Fettbränden nicht erlaubt. Nimm den Fettbrandlöscher." },
    pulver: { art: "wirkungslos", hinweis: "Pulver ist für Fettbrände nicht gedacht: Das heiße Fett entzündet sich wieder. Nimm den Fettbrandlöscher." },
    co2:    { art: "gefaehrlich", hinweis: "Der kräftige CO₂-Strahl kann brennendes Fett herausschleudern. Nimm den Fettbrandlöscher." },
    fett:   { art: "gut" },
  },
  Elektro: {
    wasser: { art: "gefaehrlich", hinweis: "Kein Wasser an Elektrogeräten: Stromschlag-Gefahr! Am besten ist CO₂: Es leitet keinen Strom und hinterlässt keine Rückstände." },
    schaum: { art: "geht", hinweis: "Schaum enthält Wasser. An Elektrogeräten nur, wenn der Löscher dafür geprüft ist, und mit Abstand. Besser: CO₂." },
    pulver: { art: "geht", hinweis: "Gelöscht, aber das Pulver verschmutzt und beschädigt die Elektronik. Besser: CO₂." },
    co2:    { art: "gut" },
    fett:   { art: "geht", hinweis: "Fettbrandlöscher sind für Speisefett gedacht. An Elektrogeräten besser CO₂." },
  },
};

// Für die Brandklassen-Tafel
const KLASSEN_NAMEN = {
  A: "A – feste Stoffe (Papier, Holz, Stoff)",
  B: "B – Flüssigkeiten (Lack, Benzin)",
  F: "F – Speiseöl und -fett (Fritteuse)",
  Elektro: "Elektrogeräte (Computer, Server)",
};
const ART_TEXTE = { gut: "gut", geht: "geht, nicht ideal", wirkungslos: "wirkt nicht", gefaehrlich: "gefährlich!" };
