/* =====================================================================
   zeichnen.js  –  ALLES, WAS MAN SIEHT
   =====================================================================
   Gezeichnet wird auf einer Zeichenfläche (Canvas) von 640 × 448 Pixeln.
   Die „Kamera“ folgt der Spielfigur: Gezeichnet wird nur der Ausschnitt
   der Stadt um sie herum. Alles ist selbst mit Code gezeichnet –
   keine fremden Bilder.
   ===================================================================== */

"use strict";

let ctx = null;   // der „Pinsel“ der Zeichenfläche (wird in spiel.js eingerichtet)

const FARBE = {
  gras: "#7cb342", grasDunkel: "#6fa63a",
  strasse: "#8d949b", strassenLinie: "#c9ced3",
  wand: "#5f5f66", wandOben: "#77777f",
  boden1: "#efe6d6", boden2: "#e7dcc7",
  tuer: "#8d6e63",
  holz: "#a1764f", holzDunkel: "#7d5a3a",
};


// Kamera: linke obere Ecke des sichtbaren Ausschnitts (in Feldern)
function kamera() {
  const breite = felder[0].length;
  const hoehe = felder.length;
  return {
    x: Math.min(Math.max(spieler.x - SICHT_BREITE / 2, 0), breite - SICHT_BREITE),
    y: Math.min(Math.max(spieler.y - SICHT_HOEHE / 2, 0), hoehe - SICHT_HOEHE),
  };
}

function rundesRechteck(x, y, b, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + b, y, x + b, y + h, r);
  ctx.arcTo(x + b, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + b, y, r);
  ctx.closePath();
}

function kreis(x, y, r, farbe) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = farbe;
  ctx.fill();
}


// ---------------------------------------------------------------------
// BODEN UND WÄNDE
// ---------------------------------------------------------------------
function zeichneFeld(art, zeile, spalte, x, y) {
  const F = FELD;
  if (art === "gras") {
    ctx.fillStyle = FARBE.gras;
    ctx.fillRect(x, y, F, F);
    if ((zeile * 7 + spalte * 13) % 5 === 0) kreis(x + 10, y + 12, 3, FARBE.grasDunkel);
    if ((zeile * 11 + spalte * 3) % 7 === 0) kreis(x + 22, y + 24, 2.5, FARBE.grasDunkel);
  } else if (art === "strasse" || art === "station") {
    ctx.fillStyle = FARBE.strasse;
    ctx.fillRect(x, y, F, F);
  } else if (art === "wand" || art === "halter") {
    ctx.fillStyle = FARBE.wand;
    ctx.fillRect(x, y, F, F);
    ctx.fillStyle = FARBE.wandOben;
    ctx.fillRect(x + 2, y + 2, F - 4, F - 4);
  } else {
    // Boden im Haus (auch unter Tür, Tisch und Dingen): Fliesen im Schachbrettmuster
    ctx.fillStyle = (zeile + spalte) % 2 === 0 ? FARBE.boden1 : FARBE.boden2;
    ctx.fillRect(x, y, F, F);
    if (art === "tuer") {
      ctx.fillStyle = FARBE.tuer;
      ctx.fillRect(x + 4, y + 12, F - 8, 8);
    }
    if (art === "tisch") {
      rundesRechteck(x + 3, y + 5, F - 6, F - 10, 4);
      ctx.fillStyle = FARBE.holz;
      ctx.fill();
      ctx.strokeStyle = FARBE.holzDunkel;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}


// ---------------------------------------------------------------------
// DINGE, DIE BRENNEN KÖNNEN (von oben gesehen)
// ---------------------------------------------------------------------
function zeichneDing(ding, x, y) {
  const F = FELD;
  const mx = x + F / 2, my = y + F / 2;
  if (ding.verbrannt) {
    rundesRechteck(x + 4, y + 4, F - 8, F - 8, 6);
    ctx.fillStyle = "#2b2b2b";
    ctx.fill();
    kreis(mx - 5, my - 3, 5, "#444");
    kreis(mx + 6, my + 4, 4, "#3a3a3a");
    return;
  }
  switch (ding.zeichen) {
    case "f": // Fritteuse: Stahlwanne mit Öl
      rundesRechteck(x + 3, y + 3, F - 6, F - 6, 4);
      ctx.fillStyle = "#b0b7bf"; ctx.fill();
      rundesRechteck(x + 7, y + 7, F - 14, F - 14, 3);
      ctx.fillStyle = "#c79a2e"; ctx.fill();
      ctx.strokeStyle = "#555"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(mx, y + 7); ctx.lineTo(mx, y + 1); ctx.stroke();
      break;
    case "k": // Papierkorb mit Papier
      kreis(mx, my, 10, "#8a9097");
      kreis(mx, my, 7, "#6d737a");
      kreis(mx - 2, my - 1, 3, "#f5f5f5");
      kreis(mx + 3, my + 2, 2.5, "#eeeeee");
      break;
    case "o": // Sofa
      rundesRechteck(x + 1, y + 6, F - 2, F - 10, 6);
      ctx.fillStyle = "#8e3b46"; ctx.fill();
      rundesRechteck(x + 5, y + 10, F - 10, F - 18, 4);
      ctx.fillStyle = "#a8505c"; ctx.fill();
      break;
    case "a": // Kartons
      ctx.fillStyle = "#c79a63"; ctx.fillRect(x + 3, y + 4, 16, 14);
      ctx.fillStyle = "#b88a55"; ctx.fillRect(x + 13, y + 14, 16, 14);
      ctx.fillStyle = "#e3c992"; ctx.fillRect(x + 9, y + 4, 4, 14); ctx.fillRect(x + 19, y + 14, 4, 14);
      break;
    case "l": // Lackdosen (von oben: runde Deckel)
      kreis(x + 10, y + 11, 7, "#d32f2f"); kreis(x + 10, y + 11, 4, "#b71c1c");
      kreis(x + 22, y + 13, 7, "#1565c0"); kreis(x + 22, y + 13, 4, "#0d47a1");
      kreis(x + 15, y + 23, 7, "#f9a825"); kreis(x + 15, y + 23, 4, "#f57f17");
      break;
    case "c": // Computer auf dem Schreibtisch
      rundesRechteck(x + 2, y + 6, F - 4, F - 10, 3);
      ctx.fillStyle = FARBE.holz; ctx.fill();
      ctx.fillStyle = "#2b2f36"; ctx.fillRect(x + 8, y + 8, F - 16, 9);
      ctx.fillStyle = "#5b9bd5"; ctx.fillRect(x + 10, y + 9, F - 20, 6);
      ctx.fillStyle = "#444"; ctx.fillRect(x + 9, y + 20, F - 18, 4);
      break;
    case "r": // Serverschrank mit Lämpchen
      rundesRechteck(x + 3, y + 2, F - 6, F - 4, 3);
      ctx.fillStyle = "#263238"; ctx.fill();
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = "#37474f"; ctx.fillRect(x + 6, y + 5 + i * 6, F - 12, 4);
        kreis(x + F - 9, y + 7 + i * 6, 1.5, i % 2 ? "#66bb6a" : "#42a5f5");
      }
      break;
  }
}


// ---------------------------------------------------------------------
// FEUERLÖSCHER AN DER WAND
// ---------------------------------------------------------------------
function zeichneLoescher(loescher, mx, my, groesse) {
  const leer = loescher.fuellung <= 0;
  const b = 14 * groesse, h = 24 * groesse;
  rundesRechteck(mx - b / 2, my - h / 2, b, h, 5 * groesse);
  ctx.fillStyle = leer ? "#9e9e9e" : "#d32f2f";
  ctx.fill();
  ctx.fillStyle = "#333";
  ctx.fillRect(mx - 3 * groesse, my - h / 2 - 4 * groesse, 6 * groesse, 5 * groesse);
  // Etikett mit Farbe und Buchstaben
  const typ = LOESCHER[loescher.art];
  ctx.fillStyle = leer ? "#bdbdbd" : typ.farbe;
  ctx.fillRect(mx - b / 2 - 2 * groesse, my - 4 * groesse, b + 4 * groesse, 11 * groesse);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 " + (typ.etikett.length > 1 ? 7 : 9) * groesse + "px system-ui, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(typ.etikett, mx, my + 1.5 * groesse);
}

function zeichneHalter(h, x, y) {
  // Halterung
  ctx.strokeStyle = "#cfd8dc";
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 6, y + 3, FELD - 12, FELD - 6);
  if (h.loescher) {
    zeichneLoescher(h.loescher, x + FELD / 2, y + FELD / 2 + 1, 1);
    if (h.loescher.fuellung <= 0) {
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 7px system-ui, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(TEXTE.leer, x + FELD / 2, y + FELD - 2);
    }
  }
}


// ---------------------------------------------------------------------
// FÜLLSTATION
// ---------------------------------------------------------------------
function zeichneStationen(kam) {
  if (stationen.length === 0) return;
  const links = Math.min.apply(null, stationen.map(function (s) { return s.spalte; }));
  const rechts = Math.max.apply(null, stationen.map(function (s) { return s.spalte; })) + 1;
  const zeile = stationen[0].zeile;
  const x = (links - kam.x) * FELD, y = (zeile - kam.y) * FELD;
  const b = (rechts - links) * FELD;
  rundesRechteck(x + 2, y + 2, b - 4, FELD - 4, 6);
  ctx.fillStyle = "#c62828";
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 11px system-ui, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FÜLLSTATION", x + b / 2, y + FELD / 2);
}


// ---------------------------------------------------------------------
// FEUER UND RAUCH
// ---------------------------------------------------------------------
function zeichneFeuer(ding, x, y, jetzt) {
  const s = ding.brand.staerke / 100;
  const mx = x + FELD / 2, my = y + FELD / 2;
  const radius = FELD * (0.35 + 0.75 * s);

  // Glühen
  const glut = ctx.createRadialGradient(mx, my, 2, mx, my, radius * 1.6);
  glut.addColorStop(0, "rgba(255, 160, 0, 0.55)");
  glut.addColorStop(1, "rgba(255, 90, 0, 0)");
  ctx.fillStyle = glut;
  ctx.beginPath();
  ctx.arc(mx, my, radius * 1.6, 0, Math.PI * 2);
  ctx.fill();

  // Flackernde Flammen: mehrere Kreise, deren Größe sich ständig ändert
  const flammen = 5 + Math.round(4 * s);
  for (let i = 0; i < flammen; i++) {
    const winkel = i * 2.4 + jetzt / 300;
    const abstand = radius * 0.45 * ((i % 3) / 2);
    const fx = mx + Math.cos(winkel) * abstand;
    const fy = my + Math.sin(winkel) * abstand;
    const flacker = 0.75 + 0.25 * Math.sin(jetzt / 90 + i * 1.7);
    kreis(fx, fy, radius * 0.5 * flacker, "rgba(230, 46, 0, 0.85)");
    kreis(fx, fy, radius * 0.34 * flacker, "rgba(255, 145, 0, 0.9)");
    kreis(fx, fy, radius * 0.16 * flacker, "rgba(255, 230, 110, 0.95)");
  }

  // Stärke-Balken über dem Feuer: so dringend ist es
  const balkenBreite = FELD;
  ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
  ctx.fillRect(x, y - 8, balkenBreite, 5);
  ctx.fillStyle = s > 0.7 ? "#ff1744" : "#ffab00";
  ctx.fillRect(x, y - 8, balkenBreite * s, 5);
}

function zeichneRauch(ding, x, y, jetzt) {
  const rest = (ding.rauchBis - jetzt) / 2500;
  if (rest <= 0) return;
  for (let i = 0; i < 3; i++) {
    const t = ((jetzt / 900 + i / 3) % 1);
    kreis(x + FELD / 2 + Math.sin(i * 2 + t * 3) * 6, y + FELD / 2 - t * 26, 6 + t * 10, "rgba(110, 110, 115, " + (0.4 * Math.min(1, rest) * (1 - t)) + ")");
  }
}

// Roter Pfeil am Bildrand, wenn ein Brand außerhalb des Ausschnitts ist
function zeichneBrandPfeil(ding, kam) {
  const zx = ding.spalte + 0.5 - kam.x, zy = ding.zeile + 0.5 - kam.y;
  if (zx >= 0 && zx <= SICHT_BREITE && zy >= 0 && zy <= SICHT_HOEHE) return;
  const mx = SICHT_BREITE / 2, my = SICHT_HOEHE / 2;
  const winkel = Math.atan2(zy - my, zx - mx);
  const px = Math.min(Math.max((mx + Math.cos(winkel) * 40) * FELD, 18), SICHT_BREITE * FELD - 18);
  const py = Math.min(Math.max((my + Math.sin(winkel) * 40) * FELD, 18), SICHT_HOEHE * FELD - 18);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(winkel);
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, -10);
  ctx.lineTo(-8, 10);
  ctx.closePath();
  ctx.fillStyle = "#ff1744";
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}


// ---------------------------------------------------------------------
// SPIELFIGUR (von oben: Helm, Schultern, Löscher in den Händen)
// ---------------------------------------------------------------------
function zeichneSpieler(kam, jetzt) {
  const x = (spieler.x - kam.x) * FELD, y = (spieler.y - kam.y) * FELD;
  const winkel = Math.atan2(spieler.richtung.y, spieler.richtung.x);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(winkel);
  // Schatten
  ctx.beginPath(); ctx.ellipse(2, 2, 13, 11, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0, 0, 0, 0.2)"; ctx.fill();
  // Schultern / Jacke
  ctx.beginPath(); ctx.ellipse(0, 0, 9, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#1a237e"; ctx.fill();
  ctx.fillStyle = "#f2c94c";
  ctx.fillRect(-2, -13, 4, 26);   // Leuchtstreifen
  // Getragener Löscher vor der Figur
  if (spieler.loescher) {
    ctx.save();
    ctx.translate(13, 0);
    ctx.rotate(-winkel);
    zeichneLoescher(spieler.loescher, 0, 0, 0.6);
    ctx.restore();
  }
  // Helm
  kreis(0, 0, 7.5, "#fdd835");
  kreis(-1.5, 0, 3, "#fff176");
  ctx.restore();
}


// ---------------------------------------------------------------------
// ALLES ZEICHNEN
// ---------------------------------------------------------------------
function zeichne(jetzt) {
  const kam = kamera();
  const vonS = Math.floor(kam.x), bisS = Math.min(felder[0].length - 1, Math.ceil(kam.x + SICHT_BREITE));
  const vonZ = Math.floor(kam.y), bisZ = Math.min(felder.length - 1, Math.ceil(kam.y + SICHT_HOEHE));

  ctx.clearRect(0, 0, SICHT_BREITE * FELD, SICHT_HOEHE * FELD);
  for (let z = vonZ; z <= bisZ; z++) {
    for (let s = vonS; s <= bisS; s++) {
      zeichneFeld(felder[z][s], z, s, (s - kam.x) * FELD, (z - kam.y) * FELD);
    }
  }
  zeichneStationen(kam);
  for (const h of halter) zeichneHalter(h, (h.spalte - kam.x) * FELD, (h.zeile - kam.y) * FELD);
  for (const d of dinge) zeichneDing(d, (d.spalte - kam.x) * FELD, (d.zeile - kam.y) * FELD);
  for (const d of dinge) {
    const x = (d.spalte - kam.x) * FELD, y = (d.zeile - kam.y) * FELD;
    if (d.brand) zeichneFeuer(d, x, y, jetzt);
    zeichneRauch(d, x, y, jetzt);
  }

  // Sprühnebel
  for (const p of partikel) {
    kreis((p.x - kam.x) * FELD, (p.y - kam.y) * FELD, 3 + (0.45 - p.leben) * 14, p.farbe.replace(/[\d.]+\)$/, (p.leben * 1.8).toFixed(2) + ")"));
  }

  zeichneSpieler(kam, jetzt);
  for (const d of dinge) if (d.brand) zeichneBrandPfeil(d, kam);

  // Roter Blitz, wenn man ein Leben verloren hat
  if (jetzt < verletztBis) {
    ctx.fillStyle = "rgba(255, 0, 0, 0.25)";
    ctx.fillRect(0, 0, SICHT_BREITE * FELD, SICHT_HOEHE * FELD);
  }
  // Pause: abdunkeln
  if (pausiert) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.fillRect(0, 0, SICHT_BREITE * FELD, SICHT_HOEHE * FELD);
  }
}
