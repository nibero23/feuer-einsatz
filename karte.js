/* =====================================================================
   karte.js  –  DAS GEBÄUDE MIT DREI ETAGEN
   =====================================================================
   Jede Etage ist eine Karte von oben. Jedes Zeichen ist ein Feld von
   1 m × 1 m. Oben ist Norden. Spalten zählen von links ab 0 (x),
   Zeilen von oben ab 0 (z).

     #  Wand                  =  Wand mit Fenster      .  Boden
     D  Tür (offen)           d  Tür (zu)
     R  Rauchschutztür zum Treppenhaus (fällt von selbst zu)
     L  Aufzug
     ^  Treppe nach oben      v  Treppe nach unten
     A  Ausgang ins Freie (Haupteingang, Notausgang, Außentreppe)

   Regeln: Alle Zeilen gleich lang. Türen, Ausgänge und Fenster brauchen
   links und rechts (oder oben und unten) eine Wand. Das Treppenhaus
   liegt auf allen Etagen an derselben Stelle. Wände werden im Spiel dünn
   (20 cm) gezeichnet, genau durch die Mitte der Felder.

   Pro Etage:
     raeume          Räume mit Bodenbelag (höchstens 8 pro Etage)
     wanddinge       Hausalarm, Fluchtpläne, Notausgang-Schilder
     loescherPlaetze mögliche Plätze für Feuerlöscher (x, z, Wandseite)
     loescherVorrat  diese Löscher werden bei jedem Einsatz zufällig auf
                     die Plätze verteilt
     moebel          Möbel (Mitte in Metern, drehung = Blickrichtung der
                     Person, die es benutzt: 0 Nord, 90 Ost, 180 Süd, 270 West)
     fluchtwege      grüne Pfeile auf dem Fluchtplan [x1, z1, x2, z2]
   ===================================================================== */

"use strict";

const ETAGEN = [
  // ===================================================================
  // ERDGESCHOSS
  // ===================================================================
  {
    id: "eg", name: "Erdgeschoss", kurz: "EG",
    karte: [
      "##==#==#==#=###==#=###==#=##",
      "#............#......#......#",
      "=............#......#......=",
      "=............#......#......=",
      "#............#......#......#",
      "=............D......#......=",
      "=............#......#......=",
      "#............#......#......#",
      "=............#......#......#",
      "#............#......#......#",
      "###D######D#####D######D####",
      "A..........................=",
      "#..........................=",
      "######D#########d#####R##L##",
      "#...........#......#.....###",
      "=...........#......#.....###",
      "=...........#......#^^^....#",
      "=...........#......#^^^....#",
      "#...........#......#^^^....#",
      "#####AA#################A###",
    ],
    raeume: [
      { id: "kantine",  name: "Kantine",     von: [1, 1],   bis: [12, 9],  boden: "linoleum" },
      { id: "kueche",   name: "Großküche",   von: [14, 1],  bis: [19, 9],  boden: "fliesen" },
      { id: "werkstatt",name: "Werkstatt",   von: [21, 1],  bis: [26, 9],  boden: "beton" },
      { id: "flur",     name: "Flur",        von: [1, 11],  bis: [26, 12], boden: "linoleum" },
      { id: "foyer",    name: "Empfang",     von: [1, 14],  bis: [11, 18], boden: "fliesen" },
      { id: "lager",    name: "Lager",       von: [13, 14], bis: [18, 18], boden: "beton" },
      { id: "treppe",   name: "Treppenhaus", von: [20, 14], bis: [26, 18], boden: "beton" },
    ],
    wanddinge: [
      { art: "alarm", x: 2,  z: 10, seite: "S" },
      { art: "alarm", x: 21, z: 13, seite: "N" },
      { art: "plan", x: 7, z: 10, seite: "N" },
      { art: "plan", x: 9, z: 13, seite: "S" },
      { art: "ausgang", x: 3,  z: 10, seite: "N", pfeil: "gerade" },
      { art: "ausgang", x: 10, z: 10, seite: "N", pfeil: "gerade" },
      { art: "ausgang", x: 16, z: 10, seite: "N", pfeil: "gerade" },
      { art: "ausgang", x: 23, z: 10, seite: "N", pfeil: "gerade" },
      { art: "ausgang", x: 22, z: 13, seite: "N", pfeil: "gerade" },
      { art: "ausgang", x: 0,  z: 11, seite: "O", pfeil: "gerade" },
      { art: "ausgang", x: 5,  z: 19, seite: "N", pfeil: "gerade" },
      { art: "ausgang", x: 24, z: 19, seite: "N", pfeil: "gerade" },
    ],
    loescherPlaetze: [
      { x: 12, z: 10, seite: "S" }, { x: 15, z: 10, seite: "N" }, { x: 19, z: 10, seite: "S" },
      { x: 22, z: 10, seite: "N" }, { x: 5,  z: 10, seite: "N" }, { x: 14, z: 13, seite: "N" },
      { x: 4,  z: 13, seite: "S" }, { x: 23, z: 13, seite: "N" }, { x: 20, z: 6,  seite: "O" },
      { x: 13, z: 8,  seite: "W" },
    ],
    loescherVorrat: ["schaum", "schaum", "fett", "pulver", "co2", "schaum"],
    moebel: [
      // Kantine: sechs Tische mit je vier Stühlen
      { typ: "tisch", x: 3.0,  z: 2.8, breite: 1.6, tiefe: 0.8 },
      { typ: "tisch", x: 7.0,  z: 2.8, breite: 1.6, tiefe: 0.8 },
      { typ: "tisch", x: 11.0, z: 2.8, breite: 1.6, tiefe: 0.8 },
      { typ: "tisch", x: 3.0,  z: 6.2, breite: 1.6, tiefe: 0.8 },
      { typ: "tisch", x: 7.0,  z: 6.2, breite: 1.6, tiefe: 0.8 },
      { typ: "tisch", x: 11.0, z: 6.2, breite: 1.6, tiefe: 0.8 },
      { typ: "stuhlreihe", x: 3.0,  z: 2.8 }, { typ: "stuhlreihe", x: 7.0,  z: 2.8 }, { typ: "stuhlreihe", x: 11.0, z: 2.8 },
      { typ: "stuhlreihe", x: 3.0,  z: 6.2 }, { typ: "stuhlreihe", x: 7.0,  z: 6.2 }, { typ: "stuhlreihe", x: 11.0, z: 6.2 },
      { typ: "pflanze", x: 1.0, z: 9.3 },
      { typ: "pflanze", x: 12.9, z: 1.0 },
      // Großküche: Edelstahl, Fritteuse und Herd an der Nordwand
      { typ: "edelstahl", x: 14.4, z: 0.95, drehung: 0, laenge: 1.6 },
      { typ: "fritteuse", x: 15.5, z: 0.95, drehung: 0 },
      { typ: "herd",      x: 16.1, z: 0.9,  drehung: 0 },
      { typ: "edelstahl", x: 17.4, z: 0.95, drehung: 0, laenge: 2.0 },
      { typ: "kuehlschrank", x: 19.1, z: 0.91, drehung: 0 },
      { typ: "edelstahl", x: 17.0, z: 5.0, drehung: 0, laenge: 2.0, insel: true },
      // Werkstatt
      { typ: "werkbank", x: 22.6, z: 1.0, drehung: 0 },
      { typ: "werkbank", x: 25.4, z: 1.0, drehung: 0 },
      { typ: "regal", x: 27.22, z: 8.3, drehung: 90 },
      { typ: "lackdosen", x: 24.0, z: 6.5 },
      { typ: "kartons", x: 21.5, z: 8.8 },
      // Empfang
      { typ: "empfang", x: 8.5, z: 15.6, drehung: 180 },
      { typ: "sofa", x: 2.6, z: 18.95, drehung: 0 },
      { typ: "pflanze", x: 1.0, z: 14.1 },
      { typ: "pflanze", x: 11.9, z: 18.9 },
      // Lager
      { typ: "regal", x: 14.5, z: 14.9, drehung: 0 },
      { typ: "regal", x: 16.6, z: 14.9, drehung: 0 },
      { typ: "kartons", x: 15.0, z: 18.9 },
    ],
    fluchtwege: [
      [3.5, 8.0, 3.5, 10.8], [10.5, 8.0, 10.5, 10.8], [16.5, 8.0, 16.5, 10.8], [23.5, 8.0, 23.5, 10.8],
      [5.5, 11.6, 0.6, 11.6], [7.0, 11.8, 21.8, 11.8], [26.5, 11.8, 23.2, 11.8],
      [22.5, 12.0, 22.5, 14.8], [23.0, 15.6, 24.5, 18.9], [6.5, 12.2, 6.0, 18.9],
    ],
  },

  // ===================================================================
  // 1. OBERGESCHOSS
  // ===================================================================
  {
    id: "og1", name: "1. Obergeschoss", kurz: "1. OG",
    karte: [
      "##==#=###==#=#########==#=##",
      "#......#......#.....#......#",
      "=......#......#.....#......=",
      "=......#......#.....#......=",
      "#......#......#.....#......#",
      "=......#......#.....#......=",
      "=......#......#.....#......=",
      "#......#......#.....#......#",
      "=......#......#.....#......#",
      "#......#......#.....#......#",
      "####D######D#####d#####D####",
      "A..........................=",
      "#..........................=",
      "######D#########D#####R##L##",
      "#...........#......#.....###",
      "=...........#......#.....###",
      "=...........#......#^^^vvvv#",
      "=...........#......#^^^vvvv#",
      "#...........#......#^^^vvvv#",
      "############################",
    ],
    raeume: [
      { id: "buero_a", name: "Büro A",         von: [1, 1],   bis: [6, 9],   boden: "teppich" },
      { id: "buero_b", name: "Büro B",         von: [8, 1],   bis: [13, 9],  boden: "teppich" },
      { id: "server",  name: "Serverraum",     von: [15, 1],  bis: [19, 9],  boden: "linoleum" },
      { id: "bespr1",  name: "Besprechung",    von: [21, 1],  bis: [26, 9],  boden: "teppich" },
      { id: "flur",    name: "Flur",           von: [1, 11],  bis: [26, 12], boden: "linoleum" },
      { id: "buero_c", name: "Büro C",         von: [1, 14],  bis: [11, 18], boden: "teppich" },
      { id: "drucker", name: "Druckerraum",    von: [13, 14], bis: [18, 18], boden: "linoleum" },
      { id: "treppe",  name: "Treppenhaus",    von: [20, 14], bis: [26, 18], boden: "beton" },
    ],
    wanddinge: [
      { art: "alarm", x: 2,  z: 10, seite: "S" },
      { art: "alarm", x: 21, z: 13, seite: "N" },
      { art: "plan", x: 9, z: 13, seite: "N" },
      { art: "plan", x: 3, z: 13, seite: "S" },
      { art: "ausgang", x: 4,  z: 10, seite: "N", pfeil: "gerade" },
      { art: "ausgang", x: 11, z: 10, seite: "N", pfeil: "gerade" },
      { art: "ausgang", x: 23, z: 10, seite: "N", pfeil: "gerade" },
      { art: "ausgang", x: 6,  z: 13, seite: "S", pfeil: "gerade" },
      { art: "ausgang", x: 16, z: 13, seite: "S", pfeil: "gerade" },
      { art: "ausgang", x: 22, z: 13, seite: "N", pfeil: "gerade" },
      { art: "ausgang", x: 0,  z: 11, seite: "O", pfeil: "gerade" },
      { art: "ausgang", x: 10, z: 10, seite: "S", pfeil: "rechts" },
      { art: "ausgang", x: 26, z: 13, seite: "N", pfeil: "rechts" },
    ],
    loescherPlaetze: [
      { x: 6,  z: 10, seite: "S" }, { x: 13, z: 10, seite: "S" }, { x: 19, z: 10, seite: "S" },
      { x: 14, z: 4,  seite: "W" }, { x: 20, z: 5,  seite: "W" }, { x: 14, z: 13, seite: "N" },
      { x: 23, z: 13, seite: "N" }, { x: 7,  z: 5,  seite: "W" }, { x: 12, z: 15, seite: "O" },
      { x: 25, z: 10, seite: "S" },
    ],
    loescherVorrat: ["schaum", "co2", "co2", "schaum", "pulver"],
    moebel: [
      // Büro A und B
      { typ: "schreibtisch", x: 2.6,  z: 3.0, drehung: 0 },
      { typ: "schreibtisch", x: 4.2,  z: 3.0, drehung: 0 },
      { typ: "schreibtisch", x: 2.6,  z: 6.0, drehung: 0 },
      { typ: "schreibtisch", x: 4.2,  z: 6.0, drehung: 0 },
      { typ: "schrank", x: 7.19, z: 8.2, drehung: 90 },
      { typ: "schreibtisch", x: 9.6,  z: 3.0, drehung: 0 },
      { typ: "schreibtisch", x: 11.2, z: 3.0, drehung: 0 },
      { typ: "schreibtisch", x: 9.6,  z: 6.0, drehung: 0 },
      { typ: "schreibtisch", x: 11.2, z: 6.0, drehung: 0 },
      { typ: "papierkorb", x: 12.35, z: 6.2 },
      { typ: "pflanze", x: 13.9, z: 1.1 },
      // Serverraum
      { typ: "serverschrank", x: 15.9, z: 1.0, drehung: 0 },
      { typ: "serverschrank", x: 16.5, z: 1.0, drehung: 0 },
      { typ: "serverschrank", x: 17.1, z: 1.0, drehung: 0 },
      { typ: "serverschrank", x: 18.6, z: 1.0, drehung: 0 },
      // Besprechung
      { typ: "tisch", x: 24.0, z: 5.0, breite: 3.0, tiefe: 1.2 },
      { typ: "stuhl", x: 23.0, z: 4.1, drehung: 180 },
      { typ: "stuhl", x: 24.0, z: 4.1, drehung: 180 },
      { typ: "stuhl", x: 25.0, z: 4.1, drehung: 180 },
      { typ: "stuhl", x: 23.0, z: 5.9, drehung: 0 },
      { typ: "stuhl", x: 24.0, z: 5.9, drehung: 0 },
      { typ: "stuhl", x: 25.0, z: 5.9, drehung: 0 },
      // Büro C
      { typ: "schreibtisch", x: 3.0,  z: 15.6, drehung: 0 },
      { typ: "schreibtisch", x: 4.6,  z: 15.6, drehung: 0 },
      { typ: "schreibtisch", x: 8.0,  z: 15.6, drehung: 0 },
      { typ: "schreibtisch", x: 9.6,  z: 15.6, drehung: 0 },
      { typ: "steckdose", x: 6.3, z: 17.6, drehung: 90 },
      { typ: "pflanze", x: 1.0, z: 18.9 },
      // Druckerraum
      { typ: "kopierer", x: 15.5, z: 13.93, drehung: 0 },
      { typ: "regal", x: 19.22, z: 16.5, drehung: 90 },
      { typ: "kartons", x: 13.6, z: 18.6 },
    ],
    fluchtwege: [
      [4.5, 8.0, 4.5, 10.8], [11.5, 8.0, 11.5, 10.8], [17.5, 8.0, 17.5, 10.8], [23.5, 8.0, 23.5, 10.8],
      [6.5, 15.2, 6.5, 12.2], [16.5, 15.2, 16.5, 12.2],
      [5.5, 11.6, 0.6, 11.6], [7.0, 11.8, 21.8, 11.8], [26.5, 11.8, 23.2, 11.8],
      [22.5, 12.0, 22.5, 14.8], [21.5, 15.3, 21.5, 16.6],
    ],
  },

  // ===================================================================
  // 2. OBERGESCHOSS (das Großraumbüro)
  // ===================================================================
  {
    id: "og2", name: "2. Obergeschoss", kurz: "2. OG",
    karte: [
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
      "A..........................=",
      "#..........................=",
      "######d#########d#####R##L##",
      "#...........#......#.....###",
      "=...........#......#.....###",
      "=...........#......#...vvvv#",
      "=...........#......#...vvvv#",
      "#...........#......#...vvvv#",
      "############################",
    ],
    raeume: [
      { id: "buero",  name: "Großraumbüro",     von: [1, 1],   bis: [14, 9],  boden: "teppich" },
      { id: "kueche", name: "Teeküche",         von: [16, 1],  bis: [21, 9],  boden: "fliesen" },
      { id: "kopie",  name: "Kopierraum",       von: [23, 1],  bis: [26, 9],  boden: "linoleum" },
      { id: "flur",   name: "Flur",             von: [1, 11],  bis: [26, 12], boden: "linoleum" },
      { id: "bespr",  name: "Besprechungsraum", von: [1, 14],  bis: [11, 18], boden: "teppich" },
      { id: "archiv", name: "Archiv",           von: [13, 14], bis: [18, 18], boden: "linoleum" },
      { id: "treppe", name: "Treppenhaus",      von: [20, 14], bis: [26, 18], boden: "beton" },
    ],
    wanddinge: [
      { art: "alarm", x: 2,  z: 10, seite: "S" },
      { art: "alarm", x: 21, z: 13, seite: "N" },
      { art: "plan", x: 8, z: 10, seite: "N" },
      { art: "plan", x: 9, z: 13, seite: "N" },
      { art: "ausgang", x: 3,  z: 10, seite: "N", pfeil: "gerade" },
      { art: "ausgang", x: 12, z: 10, seite: "N", pfeil: "gerade" },
      { art: "ausgang", x: 18, z: 10, seite: "N", pfeil: "gerade" },
      { art: "ausgang", x: 24, z: 10, seite: "N", pfeil: "gerade" },
      { art: "ausgang", x: 22, z: 13, seite: "N", pfeil: "gerade" },
      { art: "ausgang", x: 0,  z: 11, seite: "O", pfeil: "gerade" },
      { art: "ausgang", x: 10, z: 10, seite: "S", pfeil: "rechts" },
      { art: "ausgang", x: 16, z: 10, seite: "S", pfeil: "rechts" },
      { art: "ausgang", x: 26, z: 13, seite: "N", pfeil: "rechts" },
    ],
    loescherPlaetze: [
      { x: 13, z: 10, seite: "S" }, { x: 25, z: 10, seite: "S" }, { x: 17, z: 10, seite: "N" },
      { x: 23, z: 13, seite: "N" }, { x: 5,  z: 10, seite: "N" }, { x: 20, z: 10, seite: "S" },
      { x: 14, z: 13, seite: "N" }, { x: 15, z: 4,  seite: "W" }, { x: 22, z: 7,  seite: "O" },
      { x: 4,  z: 13, seite: "N" },
    ],
    loescherVorrat: ["schaum", "schaum", "co2", "pulver", "fett"],
    moebel: [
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
      // Teeküche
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
      { typ: "pflanze", x: 1.0, z: 12.6 },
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
    ],
    fluchtwege: [
      [3.5, 8.0, 3.5, 10.8], [12.5, 8.0, 12.5, 10.8], [18.5, 8.0, 18.5, 10.8], [24.5, 8.0, 24.5, 10.8],
      [6.5, 15.2, 6.5, 12.2],
      [5.5, 11.6, 0.6, 11.6], [7.0, 11.8, 21.8, 11.8], [26.5, 11.8, 23.2, 11.8],
      [22.5, 12.0, 22.5, 14.8], [22.8, 15.3, 24.6, 16.8],
    ],
  },
];


// ---------------------------------------------------------------------
// DEIN PLATZ beim Zufallseinsatz: Hier sitzt du am Anfang (blick 0 = Norden)
// (Missionen in daten.js haben eigene Startplätze)
// ---------------------------------------------------------------------
const START = { etage: "og2", x: 7.2, z: 3.8, blick: 0, sitzt: true };


// ---------------------------------------------------------------------
// KOLLEGEN: sitzen am Platz, bis sie gewarnt werden (oder der Hausalarm
// losgeht). Dann gehen sie den Weg entlang bis zur Treppe bzw. zum Ausgang.
// ---------------------------------------------------------------------
const KOLLEGEN = [
  { name: "Jana", etage: "og2", x: 11.6, z: 3.75, blick: 0, hemd: "#5c6bc0", hose: "#37474f", haare: "#4e342e", haut: "#e0b48f",
    weg: [[10.2, 4.6], [10.2, 8.2], [12.5, 9.2], [12.5, 11.5], [22.5, 11.6], [22.5, 14.5], [23.5, 15.5], [24.5, 16.6]] },
  { name: "Tom", etage: "og2", x: 2.8, z: 6.75, blick: 0, hemd: "#2e7d32", hose: "#263238", haare: "#d7b98e", haut: "#c99a76",
    weg: [[2.8, 8.2], [3.5, 8.6], [3.5, 11.5], [22.5, 11.7], [22.5, 14.5], [23.5, 15.5], [24.5, 16.6]] },
];
