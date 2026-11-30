/* =====================================================================
   karte.js  –  DAS BÜRO (2. OBERGESCHOSS) VON OBEN
   =====================================================================
   Jedes Zeichen ist ein Feld von 1 m × 1 m. Oben ist Norden.
   Spalten zählen von links ab 0 (x), Zeilen von oben ab 0 (z).

     #  Wand                  =  Wand mit Fenster      .  Boden
     D  Tür (offen)           d  Tür (zu)
     R  Rauchschutztür zum Treppenhaus (fällt von selbst zu)
     L  Aufzug                v  Treppe nach unten (Ausgang zur Sammelstelle)

   Regeln: Alle Zeilen gleich lang. Türen und Fenster brauchen links und
   rechts (oder oben und unten) eine Wand. Wände werden im Spiel dünn
   (20 cm) gezeichnet, genau durch die Mitte der Felder.
   ===================================================================== */

"use strict";

const KARTE = [
  "##==#==#==#==####==#=###==##",
  "#..............#......#....#",
  "=..............#......#....#",
  "=..............#......#....#",
  "#..............#......#....#",
  "=..............#......#....#",
  "=..............#......#....#",
  "#..............#......#....#",
  "=..............#......#....#",
  "#..............#......#....#",
  "###D########D#####D#####D###",
  "#..........................=",
  "#..........................=",
  "######d#########d#####R##L##",
  "#...........#......#.....###",
  "=...........#......#.....###",
  "=...........#......#...vvvv#",
  "=...........#......#...vvvv#",
  "#...........#......#...vvvv#",
  "############################",
];


// ---------------------------------------------------------------------
// RÄUME: von [Spalte, Zeile] bis [Spalte, Zeile], Bodenbelag
// boden: teppich, fliesen, linoleum oder beton
// ---------------------------------------------------------------------
const RAEUME = [
  { id: "buero",  name: "Großraumbüro",     von: [1, 1],   bis: [14, 9],  boden: "teppich" },
  { id: "kueche", name: "Teeküche",         von: [16, 1],  bis: [21, 9],  boden: "fliesen" },
  { id: "kopie",  name: "Kopierraum",       von: [23, 1],  bis: [26, 9],  boden: "linoleum" },
  { id: "flur",   name: "Flur",             von: [1, 11],  bis: [26, 12], boden: "linoleum" },
  { id: "bespr",  name: "Besprechungsraum", von: [1, 14],  bis: [11, 18], boden: "teppich" },
  { id: "archiv", name: "Archiv",           von: [13, 14], bis: [18, 18], boden: "linoleum" },
  { id: "treppe", name: "Treppenhaus",      von: [20, 14], bis: [26, 18], boden: "beton" },
];


// ---------------------------------------------------------------------
// DINGE AN DEN WÄNDEN
// x, z  = Feld der Wand (oder Tür)
// seite = an welcher Seite der Wand: N, S, O oder W
// art:  loescher (mit loescher: schaum, co2, pulver, fett),
//       alarm (Hausalarm-Knopf), plan (Fluchtplan),
//       ausgang (grünes Notausgang-Schild, pfeil: gerade, links, rechts)
// ---------------------------------------------------------------------
const WANDDINGE = [
  { art: "loescher", loescher: "schaum", x: 13, z: 10, seite: "S" },
  { art: "loescher", loescher: "co2",    x: 25, z: 10, seite: "S" },
  { art: "loescher", loescher: "fett",   x: 17, z: 10, seite: "N" },
  { art: "loescher", loescher: "pulver", x: 23, z: 13, seite: "N" },

  { art: "alarm", x: 2,  z: 10, seite: "S" },
  { art: "alarm", x: 21, z: 13, seite: "N" },

  { art: "plan", x: 8, z: 10, seite: "N" },
  { art: "plan", x: 9, z: 13, seite: "N" },

  { art: "ausgang", x: 3,  z: 10, seite: "N", pfeil: "gerade" },
  { art: "ausgang", x: 12, z: 10, seite: "N", pfeil: "gerade" },
  { art: "ausgang", x: 18, z: 10, seite: "N", pfeil: "gerade" },
  { art: "ausgang", x: 24, z: 10, seite: "N", pfeil: "gerade" },
  { art: "ausgang", x: 22, z: 13, seite: "N", pfeil: "gerade" },
  { art: "ausgang", x: 10, z: 10, seite: "S", pfeil: "rechts" },
  { art: "ausgang", x: 16, z: 10, seite: "S", pfeil: "rechts" },
  { art: "ausgang", x: 26, z: 13, seite: "N", pfeil: "rechts" },
];


// ---------------------------------------------------------------------
// MÖBEL
// x, z    = Mitte in Metern
// drehung = in welche Richtung schaut, wer das Möbel benutzt
//           (0 Norden, 90 Osten, 180 Süden, 270 Westen)
// typ: schreibtisch, stuhl, schrank, regal, pflanze, papierkorb,
//      steckdose, kueche (mit laenge), spuele, herd, kuehlschrank,
//      tisch (mit breite, tiefe), kopierer, kartons, serverschrank
// ---------------------------------------------------------------------
const MOEBEL = [
  // Großraumbüro: zwei Reihen mit je drei Schreibtisch-Paaren
  { typ: "schreibtisch", x: 2.8,  z: 3.0, drehung: 0 },
  { typ: "schreibtisch", x: 4.4,  z: 3.0, drehung: 0 },
  { typ: "schreibtisch", x: 7.2,  z: 3.0, drehung: 0 },
  { typ: "schreibtisch", x: 8.8,  z: 3.0, drehung: 0 },
  { typ: "schreibtisch", x: 11.6, z: 3.0, drehung: 0 },
  { typ: "schreibtisch", x: 13.2, z: 3.0, drehung: 0 },
  { typ: "schreibtisch", x: 2.8,  z: 6.0, drehung: 0 },
  { typ: "schreibtisch", x: 4.4,  z: 6.0, drehung: 0 },
  { typ: "schreibtisch", x: 7.2,  z: 6.0, drehung: 0 },
  { typ: "schreibtisch", x: 8.8,  z: 6.0, drehung: 0 },
  { typ: "schreibtisch", x: 11.6, z: 6.0, drehung: 0 },
  { typ: "schreibtisch", x: 13.2, z: 6.0, drehung: 0 },
  { typ: "schrank", x: 15.19, z: 7.2, drehung: 90 },
  { typ: "schrank", x: 15.19, z: 8.0, drehung: 90 },
  { typ: "schrank", x: 15.19, z: 8.8, drehung: 90 },
  { typ: "pflanze", x: 1.0,  z: 9.2 },
  { typ: "pflanze", x: 14.9, z: 1.1 },
  { typ: "papierkorb", x: 10.6, z: 6.2 },
  { typ: "steckdose",  x: 6.15, z: 5.75, drehung: 90 },

  // Teeküche: Küchenzeile an der Westwand
  { typ: "kueche", x: 15.9, z: 1.2, drehung: 270, laenge: 1.2 },
  { typ: "spuele", x: 15.9, z: 2.1, drehung: 270 },
  { typ: "kueche", x: 15.9, z: 2.7, drehung: 270, laenge: 0.6 },
  { typ: "herd",   x: 15.9, z: 3.3, drehung: 270 },
  { typ: "kueche", x: 15.9, z: 4.2, drehung: 270, laenge: 1.2 },
  { typ: "kuehlschrank", x: 15.91, z: 5.11, drehung: 270 },
  { typ: "tisch", x: 19.5, z: 5.0, breite: 1.2, tiefe: 0.8 },
  { typ: "stuhl", x: 19.2, z: 4.35, drehung: 180 },
  { typ: "stuhl", x: 19.8, z: 4.35, drehung: 180 },
  { typ: "stuhl", x: 19.2, z: 5.65, drehung: 0 },
  { typ: "stuhl", x: 19.8, z: 5.65, drehung: 0 },

  // Kopierraum
  { typ: "kopierer", x: 25.0, z: 0.93, drehung: 0 },
  { typ: "kartons",  x: 26.75, z: 6.5 },
  { typ: "regal",    x: 22.78, z: 5.0, drehung: 270 },
  { typ: "serverschrank", x: 27.0, z: 3.0, drehung: 90 },

  // Flur
  { typ: "pflanze", x: 1.0, z: 11.5 },

  // Besprechungsraum
  { typ: "tisch", x: 6.0, z: 16.0, breite: 3.6, tiefe: 1.2 },
  { typ: "stuhl", x: 4.8, z: 15.1, drehung: 180 },
  { typ: "stuhl", x: 6.0, z: 15.1, drehung: 180 },
  { typ: "stuhl", x: 7.2, z: 15.1, drehung: 180 },
  { typ: "stuhl", x: 4.8, z: 16.9, drehung: 0 },
  { typ: "stuhl", x: 6.0, z: 16.9, drehung: 0 },
  { typ: "stuhl", x: 7.2, z: 16.9, drehung: 0 },

  // Archiv
  { typ: "regal", x: 14.5, z: 15.0, drehung: 0 },
  { typ: "regal", x: 16.5, z: 15.0, drehung: 0 },
  { typ: "regal", x: 15.5, z: 17.5, drehung: 180 },
];


// ---------------------------------------------------------------------
// DEIN PLATZ: Hier sitzt du am Anfang (blick: 0 = Norden)
// ---------------------------------------------------------------------
const START = { x: 7.2, z: 3.8, blick: 0 };


// ---------------------------------------------------------------------
// KOLLEGEN: sitzen am Platz, bis sie gewarnt werden (oder der Hausalarm
// losgeht). Dann gehen sie den Weg entlang bis zur Treppe.
// ---------------------------------------------------------------------
const KOLLEGEN = [
  { name: "Jana", x: 11.6, z: 3.75, blick: 0, hemd: "#5c6bc0", hose: "#37474f", haare: "#4e342e", haut: "#e0b48f",
    weg: [[10.2, 4.6], [10.2, 8.2], [12.5, 9.2], [12.5, 11.5], [22.5, 11.6], [22.5, 14.5], [23.5, 15.5], [24.5, 16.6]] },
  { name: "Tom", x: 2.8, z: 6.75, blick: 0, hemd: "#2e7d32", hose: "#263238", haare: "#d7b98e", haut: "#c99a76",
    weg: [[2.8, 8.2], [3.5, 8.6], [3.5, 11.5], [22.5, 11.7], [22.5, 14.5], [23.5, 15.5], [24.5, 16.6]] },
];


// ---------------------------------------------------------------------
// FLUCHTWEGE auf dem Fluchtplan: grüne Pfeile von [x, z] nach [x, z]
// ---------------------------------------------------------------------
const FLUCHTWEGE = [
  [3.5, 8.0, 3.5, 10.8],
  [12.5, 8.0, 12.5, 10.8],
  [18.5, 8.0, 18.5, 10.8],
  [24.5, 8.0, 24.5, 10.8],
  [6.5, 15.2, 6.5, 12.2],
  [2.0, 11.8, 21.8, 11.8],
  [26.5, 11.8, 23.2, 11.8],
  [22.5, 12.0, 22.5, 14.8],
  [22.8, 15.3, 24.6, 16.8],
];
