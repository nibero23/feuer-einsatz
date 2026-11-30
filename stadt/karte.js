/* =====================================================================
   karte.js  –  DIE STADT
   =====================================================================
   Jede Zeile ist eine Reihe Felder, jedes Zeichen ein Feld (32 × 22).
   Ihr könnt die Stadt hier umbauen. Wichtig: Alle Zeilen müssen gleich
   lang bleiben (32 Zeichen), sonst zeigt das Spiel einen Fehler an.

   ZEICHEN:
     ,   Gras                    .   Boden im Haus
         (Leerzeichen) Straße    D   Tür
     #   Wand                    t   Tisch (brennt nicht)
     R   Füllstation (Löscher auffüllen)
     @   Startplatz der Spielfigur (genau einmal)

   FEUERLÖSCHER AN DER WAND (nur in Wänden, Buchstaben aus daten.js):
     W  Wasser    S  Schaum    P  Pulver    C  CO₂    F  Fettbrand

   DINGE, DIE BRENNEN KÖNNEN (Buchstaben aus daten.js):
     f  Fritteuse (F)     k  Papierkorb (A)    o  Sofa (A)
     a  Kartons (A)       l  Lackdosen (B)     c  Computer (Elektro)
     r  Serverschrank (Elektro)

   Die Häuser: oben links Wohnhaus, oben rechts Büro,
               unten links Werkstatt, unten rechts Imbiss.
   ===================================================================== */

"use strict";

const KARTE = [
  ",,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,",
  ",##F#####W###,,,,,,###C####W###,",
  ",#f..#.....k#,,,,,,#c.c..#..rr#,",
  ",#t..#......#,,,,,,#.....#....#,",
  ",#..........#,,,,,,#.....#....#,",
  ",#...#..oo..#,,,,,,#k.........#,",
  ",P...#......#,,,,,,#.....#....P,",
  ",#...#......#,,,,,,#.....#....#,",
  ",#####D######,,,,,,#####D######,",
  ",                              ,",
  ",              @               ,",
  ",              RR              ,",
  ",                              ,",
  ",#####D######,,,,,,#####D######,",
  ",#..........#,,,,,,#..........#,",
  ",#ll.....aa.#,,,,,,#ff..t..k..#,",
  ",S..........#,,,,,,W..........#,",
  ",#..t...t...C,,,,,,#.t..t..t..F,",
  ",#..........#,,,,,,#..........#,",
  ",#l........a#,,,,,,#c.......ff#,",
  ",#####P######,,,,,,######C#####,",
  ",,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,",
];

// Namen der Häuser (nur für Meldungen): Zeile/Spalte-Bereiche
const HAEUSER = [
  { name: "Wohnhaus",  von: [1, 1],  bis: [8, 12] },
  { name: "Büro",      von: [1, 19], bis: [8, 30] },
  { name: "Werkstatt", von: [13, 1], bis: [20, 12] },
  { name: "Imbiss",    von: [13, 19], bis: [20, 30] },
];
