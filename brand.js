/* =====================================================================
   brand.js  –  FEUER, RAUCH UND LÖSCHEN
   =====================================================================
   Das Feuer hat zwei Werte (0 bis 100):
     glut    = die Glut am Brandherd. Sie wächst von allein immer schneller.
     flammen = die sichtbaren Flammen. Sie wachsen der Glut hinterher.
   Wer nur in die Flammen sprüht, macht sie kurz kleiner – aber aus der
   Glut kommen sie wieder („Rückzündung“). Aus ist das Feuer erst, wenn
   auch die Glut aus ist.

   Rauch: Jeder Raum hat eine Rauchschicht unter der Decke. Sie wird
   dicker, solange es brennt, und zieht durch offene Türen in andere
   Räume. Geschlossene Türen halten den Rauch fast ganz auf.
   Direkt am Feuer gibt es zusätzlich die Rauchfahne: Sie zieht zum
   gekippten Fenster (Richtung „wind“ im Szenario).
   ===================================================================== */

"use strict";

let brand = null;
let rauch = [];                  // pro Raum: { volumen, dicke, unten, dichte }
let partikel = [];
let partikelRest = { flamme: 0, funke: 0, rauch: 0, spray: 0 };
let spruehtGerade = false;
let stossDauer = 0;
let pausenDauer = 0;
let spruehSperreBis = 0;
const letzteMeldung = {};

const SPRUEH_ART = {
  schaum: { rate: 70, tempo: 7.5, streu: 0.05, leben: 1.3, g0: 0.07, g1: 0.22, schwer: 5,   farbe: [0.97, 0.97, 0.94, 0.9] },
  co2:    { rate: 90, tempo: 9,   streu: 0.17, leben: 0.55, g0: 0.15, g1: 0.9, schwer: -0.4, farbe: [0.95, 0.97, 1, 0.42] },
  pulver: { rate: 90, tempo: 8,   streu: 0.15, leben: 2.4, g0: 0.2,  g1: 1.5, schwer: 0.15, farbe: [0.94, 0.9, 0.95, 0.42] },
  fett:   { rate: 70, tempo: 5.5, streu: 0.11, leben: 0.9, g0: 0.08, g1: 0.42, schwer: 1.5, farbe: [0.95, 0.98, 0.95, 0.55] },
};

// Meldung höchstens alle „abstand“ Sekunden zeigen
function meldeEinmal(schluessel, text, abstand, art) {
  if (letzteMeldung[schluessel] !== undefined && zeit - letzteMeldung[schluessel] < abstand) return;
  letzteMeldung[schluessel] = zeit;
  zeigeMeldung(text, art || "schlecht", 6000);
}

function setzeBrandZurueck() {
  brand = null;
  partikel = [];
  spruehtGerade = false;
  stossDauer = 0;
  pausenDauer = 0;
  spruehSperreBis = 0;
  for (const k of Object.keys(letzteMeldung)) delete letzteMeldung[k];
}

function starteBrand(szenario) {
  const etage = etageNachId(szenario.etage);
  brand = {
    sz: szenario, x: szenario.x, y: szenario.y, z: szenario.z,
    etage: etage,
    zone: etagen[etage].zonen.findIndex(function (q) { return q.id === szenario.raum; }),
    glut: SPIELWERTE.brandStart, flammen: SPIELWERTE.brandStart,
    aus: false, vollbrand: false, niedrig: false, zuGrossGemeldet: false, maxFlammen: 0,
  };
}

function abstandZumBrand() {
  if (!brand || brand.etage !== W.idx) return 99;
  return Math.hypot(spieler.x - brand.x, spieler.z - brand.z);
}

// Der Raum, in dem es brennt (Zonen-Objekt)
function brandRaum() {
  return brand && brand.zone >= 0 ? etagen[brand.etage].zonen[brand.zone] : null;
}

function loescheBrand(wie) {
  if (!brand || brand.aus) return;
  brand.aus = true;
  brand.flammen = 0;
  brand.glut = 0;
  protokoll.geloescht = wie;
  protokoll.geloeschtUm = zeit;
  spieleRichtig();
  const extra = brand.sz.hinweis && MELDUNGEN[brand.sz.hinweis] ? " " + MELDUNGEN[brand.sz.hinweis] : "";
  zeigeMeldung(MELDUNGEN.geloescht + extra, "gut", extra ? 12000 : 9000);
}

// Wie weit ist eine Tür offen? (1 = ganz offen, 0,03 = zu, ein bisschen zieht immer durch)
function tuerOffenAnteil(t) {
  return Math.max(0.03, Math.min(1, Math.abs(t.winkel - t.zu) / (Math.PI / 2)));
}


// ---------------------------------------------------------------------
// 1. FEUER UND RAUCH JEDES BILD WEITERRECHNEN
// ---------------------------------------------------------------------
function aktualisiereBrand(dt) {
  if (brand && !brand.aus) {
    brand.glut = Math.min(100, brand.glut + SPIELWERTE.brandWachstum * brand.glut * dt);
    brand.flammen = Math.max(0, brand.flammen + (brand.glut - brand.flammen) * 0.35 * dt);
    brand.maxFlammen = Math.max(brand.maxFlammen, brand.flammen);
    if (brand.flammen < 3 && brand.glut > 4) brand.niedrig = true;
    if (brand.niedrig && brand.flammen > 10) {
      brand.niedrig = false;
      meldeEinmal("rueckzuendung", MELDUNGEN.rueckzuendung, 8, "gefahr");
    }
    if (brand.glut >= 99.5 && !brand.vollbrand) {
      brand.vollbrand = true;
      zeigeMeldung(MELDUNGEN.vollbrand, "gefahr", 6000);
    }
    if (brand.flammen > SPIELWERTE.zuGross && !brand.zuGrossGemeldet && abstandZumBrand() < 7) {
      brand.zuGrossGemeldet = true;
      zeigeMeldung(MELDUNGEN.zuGross, "gefahr", 7000);
    }
    const raum = brandRaum();
    if (raum) {
      const staerke = Math.max(brand.flammen, brand.glut * 0.6) / 100;
      raum.rauch.volumen += SPIELWERTE.rauchProduktion * staerke * (brand.vollbrand ? 3 : 1) * dt;
    }
  }
  // Rauch zieht durch Türen (auf allen Etagen)
  for (const e of etagen) {
    for (const t of e.tueren) {
      if (t.zoneA < 0 || t.zoneB < 0) continue;
      fliesse(e.zonen[t.zoneA].rauch, e.zonen[t.zoneB].rauch, 1.4 * tuerOffenAnteil(t), 0.7, 0.7, dt);
    }
  }
  // Im Treppenhaus steigt Rauch von Etage zu Etage nach oben
  for (let i = 0; i + 1 < etagen.length; i++) {
    const unten = etagen[i].zonen.find(function (q) { return q.id === "treppe"; });
    const oben = etagen[i + 1].zonen.find(function (q) { return q.id === "treppe"; });
    if (unten && oben) fliesse(unten.rauch, oben.rauch, 0.9, 0.3, 0.9, dt);
  }
  for (const e of etagen) {
    for (const q of e.zonen) {
      const r = q.rauch;
      if (!brand || brand.aus) r.volumen *= Math.exp(-0.012 * dt);
      r.dicke = Math.min(2.5, r.volumen / q.flaeche);
      r.unten = WAND_HOEHE - r.dicke;
      r.dichte = Math.min(1, r.dicke / 1.0) * 0.9;
    }
  }
  erzeugeFeuerPartikel(dt);
  bewegePartikel(dt);
}

// Rauch fließt von a nach b, wenn er in a weiter herunterreicht (schwelle = ab welcher Dicke)
function fliesse(a, b, staerke, schwelleA, schwelleB, dt) {
  let q = staerke * (Math.max(0, a.dicke - schwelleA) - Math.max(0, b.dicke - schwelleB)) * dt;
  if (q > 0) q = Math.min(q, a.volumen);
  else q = -Math.min(-q, b.volumen);
  a.volumen -= q;
  b.volumen += q;
}

// Wie dicht ist der Rauch an einem Punkt der aktuellen Etage? (0 = klar, 1 = sehr dicht)
function rauchAm(x, y, z) {
  let d = 0;
  const hier = [];
  const zi = zoneAn(x, z);
  if (zi >= 0) hier.push(zi);
  else for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) { const k = zoneAn(x + dx, z + dz); if (k >= 0) hier.push(k); }
  for (const k of hier) {
    const r = zonen[k].rauch;
    if (y > r.unten) d = Math.max(d, klemme((y - r.unten) / 0.5, 0, 1) * r.dichte);
  }
  return Math.max(d, rauchfahneAm(x, y, z));
}

function rauchfahneAm(x, y, z) {
  if (!brand || brand.aus || brand.etage !== W.idx) return 0;
  const F = Math.max(brand.flammen, brand.glut * 0.5);
  if (F < 6 || zoneAn(x, z) !== brand.zone) return 0;
  const w = brand.sz.wind;
  const rx = x - brand.x, rz = z - brand.z;
  const entlang = rx * w[0] + rz * w[1];
  const quer = Math.abs(rx * w[1] - rz * w[0]);
  const staerke = klemme(F / 45, 0, 1);
  if (Math.hypot(rx, rz) < 0.45 + F / 200 && y > brand.y + 0.3) return staerke;
  const laenge = 1.5 + F / 25;
  if (entlang > 0 && entlang < laenge && quer < 0.5 + entlang * 0.4) {
    const unten = Math.max(0.7, 1.9 - F / 100 * 1.2 - entlang * 0.1);
    if (y > unten) return staerke * (1 - entlang / laenge * 0.5) * klemme((y - unten) / 0.4, 0, 1);
  }
  return 0;
}

// Licht des Feuers für den Shader: [x, y, z, Stärke]
function feuerLicht() {
  if (!brand || brand.aus || brand.etage !== W.idx) return [0, -50, 0, 0];
  const flackern = 0.82 + 0.12 * Math.sin(zeit * 23) * Math.sin(zeit * 7.3) + 0.06 * Math.random();
  const w = (brand.flammen / 100 * 2.4 + brand.glut / 100 * 0.35) * flackern;
  return [brand.x, brand.y + 0.35 + brand.flammen / 100 * 0.6, brand.z, w];
}


// ---------------------------------------------------------------------
// 2. PARTIKEL
// ---------------------------------------------------------------------
function anzahlNeu(art, rate, dt) {
  partikelRest[art] += rate * dt;
  const n = Math.floor(partikelRest[art]);
  partikelRest[art] -= n;
  return n;
}

function zaehle(art) {
  let n = 0;
  for (const p of partikel) if (p.art === art) n++;
  return n;
}

function erzeugeFeuerPartikel(dt) {
  if (!brand || brand.aus) return;
  const F = brand.flammen, G = brand.glut, gr = brand.sz.groesse, w = brand.sz.wind;
  const viel = brand.vollbrand ? 2.2 : 1;
  const flammen = F > 0.8 ? anzahlNeu("flamme", (18 + F * 2.4) * viel, dt) : 0;
  const flammenDa = zaehle("flamme");
  for (let i = 0; i < flammen && flammenDa + i < 520; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * gr * 0.55 * (brand.vollbrand ? 2.5 : 1);
    partikel.push({
      art: "flamme", alter: 0, leben: (0.4 + Math.random() * 0.4) * (0.7 + F / 150),
      x: brand.x + Math.cos(a) * r, y: brand.y + Math.random() * 0.05, z: brand.z + Math.sin(a) * r,
      vx: (Math.random() - 0.5) * 0.25 + w[0] * 0.12, vy: 0.45 + F / 100 * 1.5 + Math.random() * 0.3, vz: (Math.random() - 0.5) * 0.25 + w[1] * 0.12,
      g0: 0.1 + F / 100 * 0.5 + gr * 0.25, w: Math.random() * 6.3, dw: (Math.random() - 0.5) * 2,
    });
  }
  const funken = anzahlNeu("funke", F / 12, dt);
  for (let i = 0; i < funken; i++) {
    partikel.push({
      art: "funke", alter: 0, leben: 0.6 + Math.random() * 0.6,
      x: brand.x + (Math.random() - 0.5) * gr * 0.5, y: brand.y + 0.1, z: brand.z + (Math.random() - 0.5) * gr * 0.5,
      vx: (Math.random() - 0.5) * 0.6, vy: 1.2 + Math.random() * 1.4, vz: (Math.random() - 0.5) * 0.6, g0: 0.025, w: 0, dw: 0,
    });
  }
  const neuRauch = anzahlNeu("rauch", 3 + Math.max(F, G * 0.5) * 0.28, dt);
  const rauchDa = zaehle("rauch");
  for (let i = 0; i < neuRauch && rauchDa + i < 300; i++) {
    partikel.push({
      art: "rauch", alter: 0, leben: 7 + Math.random() * 3,
      x: brand.x + (Math.random() - 0.5) * gr * 0.5, y: brand.y + 0.3 + F / 100 * 0.7, z: brand.z + (Math.random() - 0.5) * gr * 0.5,
      vx: w[0] * 0.15 + (Math.random() - 0.5) * 0.3, vy: 0.6 + F / 200 + Math.random() * 0.3, vz: w[1] * 0.15 + (Math.random() - 0.5) * 0.3,
      sx: (Math.random() - 0.5) * 0.45, sz: (Math.random() - 0.5) * 0.45,
      g0: 0.35 + gr * 0.5, g1: 1.4 + F / 100 * 0.9, grau: 0.18 + Math.random() * 0.1, w: Math.random() * 6.3, dw: (Math.random() - 0.5) * 0.4,
    });
  }
}

function erzeugeSpruehPartikel(art, dt) {
  const e = SPRUEH_ART[art];
  const duese = duesenPunkt(), vor = blickVektor();
  const n = anzahlNeu("spray", e.rate, dt);
  for (let i = 0; i < n && partikel.length < 1600; i++) {
    const rx = (Math.random() - 0.5) * 2 * e.streu, ry = (Math.random() - 0.5) * 2 * e.streu, rz = (Math.random() - 0.5) * 2 * e.streu;
    let dx = vor[0] + rx, dy = vor[1] + ry, dz = vor[2] + rz;
    const l = Math.hypot(dx, dy, dz);
    const tempo = e.tempo * (0.8 + Math.random() * 0.4);
    dx /= l; dy /= l; dz /= l;
    partikel.push({
      art: "spray", sorte: art, alter: 0, leben: e.leben * (0.7 + Math.random() * 0.6),
      x: duese[0], y: duese[1], z: duese[2], vx: dx * tempo, vy: dy * tempo, vz: dz * tempo,
      g0: e.g0, g1: e.g1, schwer: e.schwer, farbe: e.farbe, w: Math.random() * 6.3, dw: (Math.random() - 0.5) * 1.5,
    });
  }
}

// Stichflamme bei einem gefährlichen Löscher
function stichflamme() {
  for (let i = 0; i < 90; i++) {
    const a = Math.random() * Math.PI * 2;
    partikel.push({
      art: "flamme", alter: 0, leben: 0.6 + Math.random() * 0.6,
      x: brand.x, y: brand.y + 0.05, z: brand.z,
      vx: Math.cos(a) * (0.5 + Math.random() * 1.5), vy: 2 + Math.random() * 2.5, vz: Math.sin(a) * (0.5 + Math.random() * 1.5),
      g0: 0.35 + Math.random() * 0.4, w: Math.random() * 6.3, dw: (Math.random() - 0.5) * 3,
    });
  }
}

function bewegePartikel(dt) {
  const zone = brandRaum();
  for (const p of partikel) {
    p.alter += dt;
    p.w += p.dw * dt;
    if (p.art === "flamme") {
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.vy += 0.6 * dt;
    } else if (p.art === "funke") {
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.vy -= 0.8 * dt;
    } else if (p.art === "rauch") {
      const F = brand ? Math.max(brand.flammen, brand.glut * 0.5) : 0;
      const decke = WAND_HOEHE - 0.3;
      if (p.y < decke && p.alter < 3.5) {
        p.y += p.vy * dt;
        p.x += p.vx * dt; p.z += p.vz * dt;
      } else {
        const w = brand ? brand.sz.wind : [0, 0];
        p.x += (w[0] * 0.45 + p.sx) * dt;
        p.z += (w[1] * 0.45 + p.sz) * dt;
        const ziel = Math.max(1.1, decke - F / 100 * 0.9 - p.alter * 0.04);
        p.y += (ziel - p.y) * 0.25 * dt;
      }
      if (zone) {
        p.x = klemme(p.x, zone.x0 + 0.3, zone.x1 - 0.3);
        p.z = klemme(p.z, zone.z0 + 0.3, zone.z1 - 0.3);
      }
    } else if (p.art === "spray") {
      const bremse = Math.exp(-2.2 * dt);
      p.vx *= bremse; p.vy *= bremse; p.vz *= bremse;
      p.vy -= p.schwer * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.02) { p.y = 0.02; p.vy = 0; p.vx *= 0.5; p.vz *= 0.5; }
      if (wandKastenAn(p.x, p.z, 0)) { p.vx *= -0.2; p.vz *= -0.2; }
    }
  }
  partikel = partikel.filter(function (p) { return p.alter < p.leben; });
}

// Rauchschicht, Rauch, Löschmittel und Flammen zeichnen
function zeichneEffekte(auge) {
  const schichten = [];
  for (const q of zonen) {
    const r = q.rauch;
    if (r.dicke < 0.03) continue;
    const a = Math.min(0.85, r.dicke * 0.75);
    for (const [y, alpha, versatz, tempo] of [[r.unten, a, 0, 0.02], [r.unten + Math.min(0.3, r.dicke * 0.45), a * 0.75, 0.37, -0.013]]) {
      const u = zeit * tempo + versatz;
      schichten.push({ x0: q.x0, z0: q.z0, x1: q.x1, z1: q.z1, y: y, uv: [q.x0 / 3 + u, q.z0 / 3 + u * 0.6, q.x1 / 3 + u, q.z1 / 3 + u * 0.6], f: [0.24, 0.24, 0.25, alpha] });
    }
  }
  zeichneSchichten(schichten, "rauchschicht");

  const weich = [], leuchten = [];
  const brandHier = brand && brand.etage === W.idx;
  for (const p of partikel) {
    if (p.art !== "spray" && !brandHier) continue;   // Feuer und Rauch einer anderen Etage
    const t = p.alter / p.leben;
    const dx = p.x - auge[0], dy = p.y - auge[1], dz = p.z - auge[2];
    if (p.art === "rauch") {
      const g = p.g0 + (p.g1 - p.g0) * Math.sqrt(t);
      const a = Math.min(1, p.alter / 0.8) * (1 - Math.max(0, (t - 0.65) / 0.35)) * 0.36;
      weich.push({ x: p.x, y: p.y, z: p.z, g: g, f: [p.grau, p.grau, p.grau + 0.01, a], w: p.w, d: dx * dx + dy * dy + dz * dz });
    } else if (p.art === "spray") {
      const g = p.g0 + (p.g1 - p.g0) * Math.sqrt(t);
      weich.push({ x: p.x, y: p.y, z: p.z, g: g, f: [p.farbe[0], p.farbe[1], p.farbe[2], p.farbe[3] * (1 - t)], w: p.w, d: dx * dx + dy * dy + dz * dz });
    } else if (p.art === "flamme") {
      const g = p.g0 * (1 - t * 0.55);
      let f;
      if (t < 0.3) f = [1, 0.85 - t * 0.6, 0.45 - t, 0.9];
      else f = [1 - (t - 0.3) * 0.4, 0.55 - (t - 0.3) * 0.6, 0.12, 0.9 * (1 - t)];
      leuchten.push({ x: p.x, y: p.y, z: p.z, g: g, f: f, w: p.w });
    } else if (p.art === "funke") {
      leuchten.push({ x: p.x, y: p.y, z: p.z, g: p.g0, f: [1, 0.75, 0.3, 1 - t], w: 0 });
    }
  }
  if (brandHier && !brand.aus) {
    const F = brand.flammen, G = brand.glut;
    leuchten.push({ x: brand.x, y: brand.y + 0.08 + F / 300, z: brand.z, g: 0.35 + F / 45 + G / 200, f: [1, 0.42, 0.12, 0.2 + G / 350], w: 0 });
    if (G > 1) leuchten.push({ x: brand.x, y: brand.y + 0.03, z: brand.z, g: brand.sz.groesse * 1.3, f: [1, 0.25, 0.05, Math.min(0.8, 0.2 + G / 80)], w: 0 });
  }
  weich.sort(function (a, b) { return b.d - a.d; });
  zeichneBillboards(weich, "wolke", false);
  zeichneBillboards(leuchten, "rund", true);
}


// ---------------------------------------------------------------------
// 3. SPRÜHEN
// ---------------------------------------------------------------------
function stoppeSpruehStrahl() {
  if (spruehtGerade) {
    spruehtGerade = false;
    stoppeSpruehen();
  }
}

// Steht der Ausgang des Brandraums hinter dem Spieler?
function rueckenZurTuer() {
  if (!brand) return false;
  const vor = [Math.sin(spieler.blick), -Math.cos(spieler.blick)];
  for (const t of tueren) {
    if (t.zoneA !== brand.zone && t.zoneB !== brand.zone) continue;
    const dx = t.mitte[0] - spieler.x, dz = t.mitte[1] - spieler.z, d = Math.hypot(dx, dz) || 1;
    if ((dx * vor[0] + dz * vor[1]) / d < -0.3) return true;
  }
  return false;
}

function winkelZu(auge, vor, ziel) {
  const v = [ziel[0] - auge[0], ziel[1] - auge[1], ziel[2] - auge[2]];
  const d = Math.hypot(v[0], v[1], v[2]) || 0.001;
  const c = (v[0] * vor[0] + v[1] * vor[1] + v[2] * vor[2]) / d;
  return { winkel: Math.acos(klemme(c, -1, 1)), abstand: d };
}

function spruehe(dt) {
  const l = spieler.loescher;
  const will = eingabe.sprueht && !!l && !spieler.sitzt && !planIstOffen();
  if (will && telefon.offen) {
    meldeEinmal("handy", MELDUNGEN.handySpruehen, 5, "info");
    stoppeSpruehStrahl();
    return;
  }
  if (!will) {
    stoppeSpruehStrahl();
    pausenDauer += dt;
    if (pausenDauer > 0.35) stossDauer = 0;
    return;
  }
  if (l.gesichert) {
    l.gesichert = false;
    spieleKlick();
    zeigeMeldung(MELDUNGEN.sicherung, "info", 4500);
    spruehSperreBis = zeit + 0.6;
    return;
  }
  if (zeit < spruehSperreBis) { stoppeSpruehStrahl(); return; }
  if (l.fuellung <= 0) {
    stoppeSpruehStrahl();
    meldeEinmal("leer", MELDUNGEN.leer, 6);
    return;
  }
  if (!spruehtGerade) { spruehtGerade = true; starteSpruehen(l.art); }
  l.benutzt = true;
  l.fuellung = Math.max(0, l.fuellung - dt / LOESCHER[l.art].sekunden);
  pausenDauer = 0;
  stossDauer += dt;
  if (stossDauer > 3.5 && !protokoll.dauerSpruehen) {
    protokoll.dauerSpruehen = true;
    zeigeMeldung(MELDUNGEN.stoss, "schlecht", 5000);
  }
  const eff = stossDauer < 2 ? 1 : Math.max(0.5, 1 - (stossDauer - 2) * 0.25);
  erzeugeSpruehPartikel(l.art, dt);
  if (!brand || brand.aus || brand.etage !== W.idx) return;

  // Trifft der Strahl den Brandherd (Glut) oder nur die Flammen?
  const auge = augenPunkt(), vor = blickVektor();
  const B = [brand.x, brand.y, brand.z];
  const glut = winkelZu(auge, vor, B);
  const glutTreffer = glut.winkel < Math.atan((brand.sz.groesse * 0.6 + 0.12) / glut.abstand) + 0.06;
  const F = brand.flammen;
  const flamme = winkelZu(auge, vor, [B[0], B[1] + 0.2 + F / 100 * 0.6, B[2]]);
  const flammenTreffer = !glutTreffer && flamme.winkel < Math.atan((0.25 + F / 100 * 0.4) / flamme.abstand) + 0.06;
  if (!glutTreffer && !flammenTreffer) return;
  if (!sichtFrei(auge[0], auge[2], B[0], B[2])) return;

  const loescher = LOESCHER[l.art];
  if (glut.abstand > loescher.reichweite + brand.sz.groesse * 0.5 + 0.3) {
    meldeEinmal("zuweit", fuelle(MELDUNGEN.zuWeit, { loescher: loescher.name, meter: String(loescher.reichweite).replace(".", ",") }), 6, "info");
    return;
  }
  protokoll.spruehZeit += dt;
  if (glutTreffer) protokoll.glutZeit += dt;
  if (rueckenZurTuer()) protokoll.rueckenZeit += dt;
  protokoll.arten[l.art] = true;

  const klasse = brand.sz.klasse;
  const waagerecht = Math.hypot(B[0] - auge[0], B[2] - auge[2]);
  if ((klasse === "Elektro" || klasse === "F") && waagerecht < 1.0) {
    protokoll.zuNah = true;
    meldeEinmal("zunah", klasse === "F" ? MELDUNGEN.zuNahFett : MELDUNGEN.zuNahElektro, 5);
    if (klasse === "F") verletze(5 * dt);
  }

  const wirkung = WIRKUNG[klasse][l.art];
  protokoll.wirkungen[wirkung.art] = true;
  if (wirkung.hinweis) protokoll.hinweise[wirkung.art] = wirkung.hinweis;
  const faktor = eff * (F > SPIELWERTE.zuGross ? 0.3 : 1);

  if (wirkung.art === "gefaehrlich") {
    brand.glut = Math.min(99, brand.glut + SPIELWERTE.sprungGefahr);
    brand.flammen = brand.glut;
    spruehSperreBis = zeit + 1.5;
    stoppeSpruehStrahl();
    spieleKnall();
    stichflamme();
    verletze(SPIELWERTE.schadenGefahr);
    zeigeMeldung(wirkung.hinweis, "gefahr", 9000);
    return;
  }
  if (wirkung.hinweis) meldeEinmal("wirkung-" + l.art, wirkung.hinweis, 15);
  if (wirkung.art === "gut" || wirkung.art === "geht") {
    const rate = (wirkung.art === "gut" ? SPIELWERTE.loeschenGut : SPIELWERTE.loeschenGeht) * faktor;
    if (glutTreffer) {
      brand.flammen -= rate * 1.3 * dt;
      brand.glut -= rate * dt;
    } else {
      brand.flammen -= rate * 0.9 * dt;
      meldeEinmal("flammen", MELDUNGEN.nurFlammen, 10, "info");
    }
  } else if (wirkung.art === "wirkungslos") {
    brand.flammen -= 8 * faktor * dt;
  }
  brand.flammen = Math.max(0, brand.flammen);
  brand.glut = Math.max(0, brand.glut);
  if (brand.glut <= 0.5 && brand.flammen <= 0.5) loescheBrand("loescher");
}
