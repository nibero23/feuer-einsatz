/* =====================================================================
   spiel.js  –  DER SPIELABLAUF
   =====================================================================
   Die Stadt besteht aus Feldern (karte.js). Die Spielfigur läuft frei
   darüber, nimmt Feuerlöscher von den Wänden und löscht Brände.

   Etwa 60-mal pro Sekunde rechnet die Spielschleife neu:
     1. Figur bewegen (nicht durch Wände)
     2. Sprühen: Welche Brände liegen im Sprühkegel? Wie wirkt dieser
        Löscher auf diese Brandklasse? (Tabelle WIRKUNG in daten.js)
     3. Brände wachsen lassen, neue Brände entfachen
     4. Alles neu zeichnen (zeichnen.js)
   Alle Positionen werden in Feldern gerechnet: x = Spalte, y = Zeile.
   ===================================================================== */

"use strict";

// ----- Feste Werte -----
const FELD = 32;               // Pixel pro Feld auf der Zeichenfläche
let SICHT_BREITE = 20;         // so viele Felder sieht man nebeneinander …
let SICHT_HOEHE = 14;          // … und untereinander (am PC 640 × 448, am Handy weniger, dafür größer)
const TEMPO = 4.2;             // Felder pro Sekunde
const RADIUS = 0.32;           // halbe Breite der Spielfigur in Feldern
const KEGEL = 0.8;             // Sprühkegel: cos des halben Winkels (0.8 ≈ ±37°)
const NAEHE = 1.6;             // so nah muss man an Wandhalter oder Füllstation stehen

// ----- Die Welt (wird aus der Karte gebaut) -----
let felder = [];               // felder[zeile][spalte] = Art des Feldes
let dinge = [];                // alles, was brennen kann
let halter = [];               // Feuerlöscher an den Wänden
let stationen = [];            // Felder der Füllstation
let startPunkt = { x: 1, y: 1 };

// ----- Spielstand -----
let spieler = { x: 0, y: 0, richtung: { x: 0, y: 1 }, loescher: null };
let leben = 0;
let punkte = 0;
let zeitRest = 0;              // Sekunden bis Schichtende
let vergangen = 0;             // Sekunden seit Schichtbeginn
let naechsterBrand = 0;
let geloeschtAnzahl = 0;
let gelernt = [];              // Hinweise, die man im Spiel bekommen hat
let partikel = [];             // Sprühnebel
let laeuft = false;
let pausiert = false;
let letzteZeit = 0;
let spruehtGerade = false;
let gefahrSperreBis = 0;       // nach einem gefährlichen Löscher kurz nicht sprühen
let verletztBis = 0;           // roter Blitz, wenn man ein Leben verliert
let meldungsUhr = null;


// ---------------------------------------------------------------------
// 1. KARTE UND DATEN PRÜFEN
// Gibt eine Liste mit Fehlern zurück (leer = alles in Ordnung)
// ---------------------------------------------------------------------
function pruefeDaten() {
  const fehler = [];
  const breite = KARTE[0].length;
  KARTE.forEach(function (zeile, i) {
    if (zeile.length !== breite) {
      fehler.push("karte.js, Zeile " + (i + 1) + " der Karte ist " + zeile.length + " Zeichen lang, die erste " + breite + ".");
    }
  });
  const loescherZeichen = Object.values(LOESCHER).map(function (l) { return l.zeichen; });
  const erlaubt = [",", " ", "#", ".", "D", "t", "R", "@"].concat(loescherZeichen, Object.keys(BRAENDE));
  let starts = 0;
  KARTE.forEach(function (zeile, z) {
    [...zeile].forEach(function (zeichen, s) {
      if (!erlaubt.includes(zeichen)) fehler.push("karte.js: Unbekanntes Zeichen „" + zeichen + "“ in Zeile " + (z + 1) + ", Spalte " + (s + 1) + ".");
      if (zeichen === "@") starts++;
    });
  });
  if (starts !== 1) fehler.push("karte.js: Es muss genau einen Startplatz @ geben (gefunden: " + starts + ").");

  for (const brand of Object.values(BRAENDE)) {
    if (!WIRKUNG[brand.klasse]) fehler.push("daten.js: Für die Brandklasse „" + brand.klasse + "“ fehlt die Tabelle in WIRKUNG.");
  }
  for (const klasse of Object.keys(WIRKUNG)) {
    for (const art of Object.keys(LOESCHER)) {
      const eintrag = WIRKUNG[klasse][art];
      if (!eintrag || !["gut", "geht", "wirkungslos", "gefaehrlich"].includes(eintrag.art)) {
        fehler.push("daten.js: Bei WIRKUNG → " + klasse + " → " + art + " fehlt die Art (gut, geht, wirkungslos oder gefaehrlich).");
      }
    }
  }
  return fehler;
}

function zeigeFehler(meldungen) {
  const kasten = element("fehler");
  const titel = document.createElement("h2");
  titel.textContent = "Fehler in den Daten";
  const liste = document.createElement("ul");
  for (const m of meldungen) {
    const punkt = document.createElement("li");
    punkt.textContent = m;
    liste.appendChild(punkt);
  }
  kasten.replaceChildren(titel, liste);
  kasten.hidden = false;
}


// ---------------------------------------------------------------------
// 2. WELT AUS DER KARTE BAUEN
// ---------------------------------------------------------------------
function baueWelt() {
  const loescherVonZeichen = {};
  for (const [art, l] of Object.entries(LOESCHER)) loescherVonZeichen[l.zeichen] = art;

  dinge = [];
  halter = [];
  stationen = [];
  felder = KARTE.map(function (zeile, z) {
    return [...zeile].map(function (zeichen, s) {
      if (zeichen === ",") return "gras";
      if (zeichen === " ") return "strasse";
      if (zeichen === "#") return "wand";
      if (zeichen === ".") return "boden";
      if (zeichen === "D") return "tuer";
      if (zeichen === "t") return "tisch";
      if (zeichen === "@") { startPunkt = { x: s + 0.5, y: z + 0.5 }; return "strasse"; }
      if (zeichen === "R") { stationen.push({ zeile: z, spalte: s }); return "station"; }
      if (loescherVonZeichen[zeichen]) {
        halter.push({ zeile: z, spalte: s, loescher: { art: loescherVonZeichen[zeichen], fuellung: 100 } });
        return "halter";
      }
      // alles andere: ein Ding, das brennen kann
      dinge.push({ zeile: z, spalte: s, zeichen: zeichen, brand: null, verbrannt: false, rauchBis: 0 });
      return "ding";
    });
  });
}

// Darf man auf diesem Feld laufen?
function begehbar(spalte, zeile) {
  if (zeile < 0 || zeile >= felder.length || spalte < 0 || spalte >= felder[0].length) return false;
  const art = felder[zeile][spalte];
  return art === "gras" || art === "strasse" || art === "boden" || art === "tuer";
}

// Passt die Spielfigur an diese Stelle? (alle vier Ecken prüfen)
function istFrei(x, y) {
  return begehbar(Math.floor(x - RADIUS), Math.floor(y - RADIUS)) &&
         begehbar(Math.floor(x + RADIUS), Math.floor(y - RADIUS)) &&
         begehbar(Math.floor(x - RADIUS), Math.floor(y + RADIUS)) &&
         begehbar(Math.floor(x + RADIUS), Math.floor(y + RADIUS));
}

// In welchem Haus liegt ein Feld? (für Meldungen)
function hausVon(zeile, spalte) {
  const haus = HAEUSER.find(function (h) {
    return zeile >= h.von[0] && zeile <= h.bis[0] && spalte >= h.von[1] && spalte <= h.bis[1];
  });
  return haus ? haus.name : "";
}

function brandName(ding) {
  const haus = hausVon(ding.zeile, ding.spalte);
  return BRAENDE[ding.zeichen].name + (haus ? " (" + haus + ")" : "");
}


// ---------------------------------------------------------------------
// 3. START
// ---------------------------------------------------------------------
function zeigeBildschirm(id) {
  for (const b of document.querySelectorAll(".bildschirm")) b.hidden = (b.id !== id);
  const ueberschrift = element(id).querySelector("h1, h2");
  if (ueberschrift) ueberschrift.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function starteSchicht() {
  baueWelt();
  spieler = { x: startPunkt.x, y: startPunkt.y, richtung: { x: 0, y: 1 }, loescher: null };
  leben = SPIELWERTE.leben;
  punkte = 0;
  zeitRest = SPIELWERTE.schichtSekunden;
  vergangen = 0;
  naechsterBrand = SPIELWERTE.ersterBrand;
  geloeschtAnzahl = 0;
  gelernt = [];
  partikel = [];
  spruehtGerade = false;
  gefahrSperreBis = 0;
  verletztBis = 0;
  pausiert = false;
  zeigeMeldung(TEXTE.keinLoescher, "info", 6000);

  zeigeBildschirm("spiel");
  element("feld").focus({ preventScroll: true });
  laeuft = true;
  letzteZeit = performance.now();
  requestAnimationFrame(spielschleife);
}


// ---------------------------------------------------------------------
// 4. MELDUNGEN UND ANZEIGE
// ---------------------------------------------------------------------
function zeigeMeldung(text, art, dauer) {
  const meldung = element("meldung");
  meldung.textContent = text;
  meldung.className = "meldung " + art;
  clearTimeout(meldungsUhr);
  meldungsUhr = setTimeout(function () { meldung.textContent = ""; }, dauer || 3000);
}

function aktualisiereAnzeige() {
  element("anzeige-leben").textContent = leben;
  element("anzeige-punkte").textContent = punkte;
  element("anzeige-zeit").textContent = formatiereZeit(zeitRest);
  const l = spieler.loescher;
  element("anzeige-loescher").textContent = l ? LOESCHER[l.art].name + (l.fuellung <= 0 ? " (" + TEXTE.leer + ")" : "") : "–";
  element("loescher-fuellung").style.width = (l ? l.fuellung : 0) + "%";
  element("loescher-fuellung").style.background = l ? LOESCHER[l.art].farbe : "transparent";
}


// ---------------------------------------------------------------------
// 5. LAUFEN
// ---------------------------------------------------------------------
function bewege(dt) {
  const eingabe = holeRichtung();   // steuerung.js: { x, y }, Länge höchstens 1
  if (eingabe.x !== 0 || eingabe.y !== 0) {
    const laenge = Math.hypot(eingabe.x, eingabe.y);
    spieler.richtung = { x: eingabe.x / laenge, y: eingabe.y / laenge };
  }
  const dx = eingabe.x * TEMPO * dt;
  const dy = eingabe.y * TEMPO * dt;
  // waagerecht und senkrecht getrennt: so rutscht man an Wänden entlang
  if (istFrei(spieler.x + dx, spieler.y)) spieler.x += dx;
  if (istFrei(spieler.x, spieler.y + dy)) spieler.y += dy;
}


// ---------------------------------------------------------------------
// 6. NEHMEN, TAUSCHEN, AUFFÜLLEN (Taste E oder Knopf)
// ---------------------------------------------------------------------
function abstandZu(feld) {
  return Math.hypot(feld.spalte + 0.5 - spieler.x, feld.zeile + 0.5 - spieler.y);
}

function interagiere() {
  if (!laeuft || pausiert) return;

  // An der Füllstation: getragenen Löscher auffüllen
  if (stationen.some(function (st) { return abstandZu(st) <= NAEHE; })) {
    if (spieler.loescher) {
      spieler.loescher.fuellung = 100;
      spieleRichtig();
      zeigeMeldung(fuelle(TEXTE.aufgefuellt, { loescher: LOESCHER[spieler.loescher.art].name }), "gut");
    } else {
      zeigeMeldung(TEXTE.keinLoescher, "info");
    }
    return;
  }

  // Am Wandhalter: Löscher nehmen oder tauschen
  const naechster = halter
    .filter(function (h) { return abstandZu(h) <= NAEHE; })
    .sort(function (a, b) { return abstandZu(a) - abstandZu(b); })[0];
  if (!naechster) return;

  const getragen = spieler.loescher;
  spieler.loescher = naechster.loescher;   // tauschen: der eigene kommt an die Wand
  naechster.loescher = getragen;
  if (spieler.loescher) {
    const l = spieler.loescher;
    zeigeMeldung(fuelle(TEXTE.genommen, { loescher: LOESCHER[l.art].name + (l.fuellung <= 0 ? " (" + TEXTE.leer + ")" : "") }), "info");
  } else {
    zeigeMeldung(TEXTE.halterLeer, "info");
  }
}


// ---------------------------------------------------------------------
// 7. SPRÜHEN
// ---------------------------------------------------------------------
// Gibt es freie Sicht vom Spieler zum Ding? (keine Wand dazwischen)
function freieSicht(ding) {
  const zx = ding.spalte + 0.5;
  const zy = ding.zeile + 0.5;
  const schritte = Math.ceil(Math.hypot(zx - spieler.x, zy - spieler.y) / 0.2);
  for (let i = 1; i < schritte; i++) {
    const x = spieler.x + (zx - spieler.x) * i / schritte;
    const y = spieler.y + (zy - spieler.y) * i / schritte;
    const s = Math.floor(x);
    const z = Math.floor(y);
    if (s === ding.spalte && z === ding.zeile) return true;   // am Ziel angekommen
    const art = felder[z][s];
    if (art === "wand" || art === "halter") return false;
  }
  return true;
}

// Liegt das Ding im Sprühkegel (Blickrichtung, Reichweite, freie Sicht)?
function imSpruehkegel(ding) {
  const zx = ding.spalte + 0.5 - spieler.x;
  const zy = ding.zeile + 0.5 - spieler.y;
  const abstand = Math.hypot(zx, zy);
  if (abstand > SPIELWERTE.reichweite) return false;
  const richtungGleich = (zx * spieler.richtung.x + zy * spieler.richtung.y) / abstand;
  return richtungGleich >= KEGEL && freieSicht(ding);
}

function lerne(hinweis) {
  if (hinweis && !gelernt.includes(hinweis)) gelernt.push(hinweis);
}

function verliereLeben() {
  leben = leben - 1;
  verletztBis = performance.now() + 600;
  if (leben <= 0) beendeSchicht(false);
}

function spruehe(dt, jetzt) {
  const l = spieler.loescher;
  const darf = spruehWunsch && l && l.fuellung > 0 && jetzt >= gefahrSperreBis;   // spruehWunsch: steuerung.js

  if (!darf) {
    if (spruehtGerade) { spruehtGerade = false; stoppeSpruehen(); }
    if (spruehWunsch && !l) zeigeMeldung(TEXTE.keinLoescher, "info");
    if (spruehWunsch && l && l.fuellung <= 0) zeigeMeldung(TEXTE.istLeer, "schlecht");
    return;
  }
  if (!spruehtGerade) { spruehtGerade = true; starteSpruehen(); }

  l.fuellung = Math.max(0, l.fuellung - SPIELWERTE.verbrauch * dt);
  erzeugeNebel(l.art);

  for (const ding of dinge) {
    if (!ding.brand || !imSpruehkegel(ding)) continue;
    const wirkung = WIRKUNG[BRAENDE[ding.zeichen].klasse][l.art];
    const brand = ding.brand;

    if (wirkung.art === "gut") {
      brand.staerke -= SPIELWERTE.wirkungGut * dt;
    } else if (wirkung.art === "geht") {
      brand.staerke -= SPIELWERTE.wirkungGeht * dt;
      brand.nurGut = false;
      brand.gingNurSo = true;
    } else if (wirkung.art === "wirkungslos") {
      brand.nurGut = false;
    } else if (wirkung.art === "gefaehrlich") {
      brand.nurGut = false;
      brand.staerke = Math.min(99, brand.staerke + SPIELWERTE.sprungGefahr);
      gefahrSperreBis = jetzt + 1500;
      spieleKnall();
      lerne(wirkung.hinweis);
      zeigeMeldung(wirkung.hinweis + " " + TEXTE.verletzt, "gefahr", 7000);
      verliereLeben();
      return;
    }

    // Hinweis nur einmal pro Brand und Löscherart zeigen
    if (wirkung.hinweis && !brand.gezeigt.includes(l.art)) {
      brand.gezeigt.push(l.art);
      lerne(wirkung.hinweis);
      if (wirkung.art === "wirkungslos") spieleFalsch();
      zeigeMeldung(wirkung.hinweis, "schlecht", 6000);
    }

    if (brand.staerke <= 0) loesche(ding);
  }
}

function loesche(ding) {
  const brand = ding.brand;
  let gewinn = SPIELWERTE.punkteBrand;
  if (brand.nurGut) gewinn += SPIELWERTE.punkteBonus;
  if (brand.gingNurSo) gewinn -= SPIELWERTE.abzugGeht;
  punkte += gewinn;
  geloeschtAnzahl++;
  ding.brand = null;
  ding.rauchBis = performance.now() + 2500;
  spieleRichtig();
  zeigeMeldung(fuelle(TEXTE.geloescht, { brand: brandName(ding), punkte: gewinn }), "gut");
}

// Sprühnebel: kleine Punkte, die in Blickrichtung fliegen
function erzeugeNebel(art) {
  for (let i = 0; i < 4; i++) {
    const streuung = (Math.random() - 0.5) * 0.7;
    const cos = Math.cos(streuung), sin = Math.sin(streuung);
    const rx = spieler.richtung.x * cos - spieler.richtung.y * sin;
    const ry = spieler.richtung.x * sin + spieler.richtung.y * cos;
    const tempo = 6 + Math.random() * 3;
    partikel.push({ x: spieler.x + rx * 0.4, y: spieler.y + ry * 0.4, vx: rx * tempo, vy: ry * tempo, leben: 0.45, farbe: LOESCHER[art].nebel });
  }
}


// ---------------------------------------------------------------------
// 8. BRÄNDE
// ---------------------------------------------------------------------
function entfacheBrand() {
  const brennend = dinge.filter(function (d) { return d.brand; }).length;
  if (brennend >= SPIELWERTE.maxBraende) return;
  const moeglich = dinge.filter(function (d) { return !d.brand && !d.verbrannt; });
  if (moeglich.length === 0) return;
  const ding = moeglich[Math.floor(Math.random() * moeglich.length)];
  ding.brand = { staerke: SPIELWERTE.brandStart, nurGut: true, gingNurSo: false, gezeigt: [] };
  spieleFalsch();
  zeigeMeldung(fuelle(TEXTE.neuerBrand, { brand: brandName(ding) }), "gefahr", 3500);
}

function lasseBraendeWachsen(dt) {
  for (const ding of dinge) {
    if (!ding.brand) continue;
    ding.brand.staerke += SPIELWERTE.brandWachstum * dt;
    if (ding.brand.staerke >= 100) {
      // Außer Kontrolle: Das Ding brennt aus, ein Leben weniger
      ding.brand = null;
      ding.verbrannt = true;
      ding.rauchBis = performance.now() + 6000;
      spieleKnall();
      zeigeMeldung(fuelle(TEXTE.ausserKontrolle, { brand: brandName(ding) }), "gefahr", 4000);
      verliereLeben();
      if (!laeuft) return;
    }
  }
}


// ---------------------------------------------------------------------
// 9. SPIELSCHLEIFE
// ---------------------------------------------------------------------
function spielschleife(jetzt) {
  if (!laeuft) return;
  const dt = Math.min(0.1, (jetzt - letzteZeit) / 1000);
  letzteZeit = jetzt;

  if (!pausiert) {
    zeitRest -= dt;
    vergangen += dt;
    bewege(dt);
    spruehe(dt, jetzt);
    lasseBraendeWachsen(dt);

    // Partikel bewegen
    for (const p of partikel) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.leben -= dt;
    }
    partikel = partikel.filter(function (p) { return p.leben > 0; });

    // Neue Brände: der Abstand wird im Lauf der Schicht kürzer
    if (vergangen >= naechsterBrand) {
      entfacheBrand();
      const anteil = Math.min(1, vergangen / SPIELWERTE.schichtSekunden);
      naechsterBrand = vergangen + SPIELWERTE.abstandStart - (SPIELWERTE.abstandStart - SPIELWERTE.abstandMin) * anteil;
    }
    if (zeitRest <= 0 && laeuft) beendeSchicht(true);
  }

  if (!laeuft) return;
  zeichne(jetzt);          // zeichnen.js
  aktualisiereAnzeige();
  requestAnimationFrame(spielschleife);
}


// ---------------------------------------------------------------------
// 10. BRANDKLASSEN-TAFEL (pausiert das Spiel)
// ---------------------------------------------------------------------
function baueTafel() {
  const tabelle = element("tafel-tabelle");
  const kopf = document.createElement("tr");
  kopf.appendChild(document.createElement("th"));
  for (const l of Object.values(LOESCHER)) {
    const th = document.createElement("th");
    th.textContent = l.name;
    kopf.appendChild(th);
  }
  const thead = document.createElement("thead");
  thead.appendChild(kopf);
  const tbody = document.createElement("tbody");
  for (const klasse of Object.keys(WIRKUNG)) {
    const zeile = document.createElement("tr");
    const th = document.createElement("th");
    th.textContent = KLASSEN_NAMEN[klasse] || klasse;
    zeile.appendChild(th);
    for (const art of Object.keys(LOESCHER)) {
      const td = document.createElement("td");
      const w = WIRKUNG[klasse][art];
      td.textContent = ART_TEXTE[w.art];
      td.className = "wirkung-" + w.art;
      zeile.appendChild(td);
    }
    tbody.appendChild(zeile);
  }
  tabelle.replaceChildren(thead, tbody);
}

function zeigeTafel() {
  if (!laeuft) return;
  pausiert = true;
  if (spruehtGerade) { spruehtGerade = false; stoppeSpruehen(); }
  element("tafel").showModal();
}

function schliesseTafel() {
  pausiert = false;
  letzteZeit = performance.now();
}


// ---------------------------------------------------------------------
// 11. ENDE
// ---------------------------------------------------------------------
function beendeSchicht(geschafft) {
  if (!laeuft) return;
  laeuft = false;
  stoppeSpruehen();
  if (geschafft) punkte += leben * SPIELWERTE.punkteLeben;

  element("ende-titel").textContent = geschafft ? TEXTE.endeGeschafft : TEXTE.endeVerloren;
  zeigeText("ende-text", geschafft ? "" : TEXTE.endeVerlorenText);
  element("ende-punkte").textContent = punkte + " " + TEXTE.punkte;
  element("ende-statistik").textContent = fuelle(TEXTE.statistik, { anzahl: geloeschtAnzahl });
  const neu = speichereRekord(punkte);
  element("ende-rekord").textContent = neu ? TEXTE.neuerRekord : TEXTE.rekord + " " + ladeRekord() + " " + TEXTE.punkte;

  const liste = element("gelernt-liste");
  liste.replaceChildren();
  for (const hinweis of gelernt) {
    const punkt = document.createElement("li");
    punkt.textContent = hinweis;
    liste.appendChild(punkt);
  }
  element("gelernt").hidden = (gelernt.length === 0);

  setTimeout(function () { zeigeBildschirm("ende"); }, 600);
}


// ---------------------------------------------------------------------
// 12. BEIM LADEN DER SEITE
// ---------------------------------------------------------------------
// Wie viel von der Stadt sieht man? Am PC 20 × 14 Felder.
// Auf schmalen Bildschirmen nur 11 Felder nebeneinander, damit alles groß
// genug bleibt; die Höhe richtet sich nach dem Platz über den Handy-Knöpfen.
function passeFeldAn() {
  if (window.innerWidth > 600) {
    SICHT_BREITE = 20;
    SICHT_HOEHE = 14;
  } else {
    SICHT_BREITE = 11;
    const feldPixel = (window.innerWidth - 32) / SICHT_BREITE;   // 32 = Rand links und rechts
    const platz = window.innerHeight - 340;                      // Anzeige, Meldung und Knöpfe
    SICHT_HOEHE = Math.max(9, Math.min(15, Math.floor(platz / feldPixel)));
  }
  // Zeichenfläche scharf machen (hohe Pixeldichte auf Handys)
  const feld = element("feld");
  const dichte = window.devicePixelRatio || 1;
  feld.width = SICHT_BREITE * FELD * dichte;
  feld.height = SICHT_HOEHE * FELD * dichte;
  feld.style.aspectRatio = SICHT_BREITE + " / " + SICHT_HOEHE;
  ctx = feld.getContext("2d");
  ctx.setTransform(dichte, 0, 0, dichte, 0, 0);
}

function initialisiere() {
  document.title = TEXTE.titel;
  element("titel").textContent = TEXTE.titel;
  element("untertitel").textContent = TEXTE.untertitel;
  element("anleitung").textContent = TEXTE.anleitung;
  element("steuerung-text").textContent = TEXTE.steuerung;
  element("start-button").textContent = TEXTE.startButton;
  element("text-leben").textContent = TEXTE.leben;
  element("text-punkte").textContent = TEXTE.punkte;
  element("text-zeit").textContent = TEXTE.zeit;
  element("tafel-button").textContent = TEXTE.tafel;
  element("tafel-titel").textContent = TEXTE.tafelTitel;
  element("tafel-weiter").textContent = TEXTE.weiter;
  element("knopf-nehmen").textContent = TEXTE.nehmen;
  element("knopf-spruehen").textContent = TEXTE.spruehen;
  element("gelernt-titel").textContent = TEXTE.gelerntTitel;
  element("nochmal").textContent = TEXTE.nochmal;
  const rekord = ladeRekord();
  zeigeText("start-rekord", rekord === null ? "" : TEXTE.rekord + " " + rekord + " " + TEXTE.punkte);
  for (const zeile of CREDITS) {
    const punkt = document.createElement("li");
    punkt.textContent = zeile;
    element("credits-liste").appendChild(punkt);
  }
  zeigeTonKnopf();
  baueTafel();
  passeFeldAn();
  window.addEventListener("resize", passeFeldAn);   // z. B. Handy gedreht

  element("start-button").addEventListener("click", starteSchicht);
  element("nochmal").addEventListener("click", starteSchicht);
  element("ton-button").addEventListener("click", schalteTon);
  element("tafel-button").addEventListener("click", zeigeTafel);
  element("tafel-weiter").addEventListener("click", function () { element("tafel").close(); });
  element("tafel").addEventListener("close", schliesseTafel);
  verbindeSteuerung();   // steuerung.js

  zeigeBildschirm("start");
}

const gefundeneFehler = pruefeDaten();
if (gefundeneFehler.length > 0) {
  zeigeFehler(gefundeneFehler);
} else {
  initialisiere();
}
