/* =====================================================================
   welt.js  –  DAS GEBÄUDE AUS DER KARTE BAUEN
   =====================================================================
   Liest karte.js und baut daraus für jede Etage eine eigene 3D-Welt:
   - Wände (20 cm dünn, genau durch die Mitte der Felder), Fenster,
     Türen, Ausgänge, Aufzug, Treppen, Böden und Decken
   - Möbel, Hausalarm, Fluchtpläne, Notausgang-Schilder
   - Plätze für Feuerlöscher (bei jedem Einsatz neu bestückt)
   - Deckenlampen; ihr Licht wird in die Farben eingerechnet
   - Kollisionskästen, damit man nicht durch Wände und Möbel läuft
   Gezeichnet wird immer nur die Etage, auf der man gerade ist („W“).
   Außerdem stehen hier die Zeichenfunktionen für alles, was sich
   bewegt: Türen, Feuerlöscher, Kollegen, Topfdeckel.
   ===================================================================== */

"use strict";

const WAND_HOEHE = 2.8;
const WAND_HALB = 0.1;
const TUER_OBEN = 2.1;
const BODEN_MASS = { teppich: 1, fliesen: 1.6, linoleum: 2, beton: 2 };

let etagen = [];           // alle Etagen
let W = null;              // die Etage, auf der man gerade ist
// Abkürzungen auf die aktuelle Etage (werden von setzeAktiveEtage umgestellt)
let zellen = [];
let kartenBreite = 0;
let kartenTiefe = 0;
let zonen = [];            // Räume: { id, name, x0, z0, x1, z1, flaeche, boden, fenster, rauch }
let tueren = [];
let halter = [];           // Plätze für Feuerlöscher
let wandTeile = [];        // Hausalarm, Fluchtplan, Aufzug
let kollisionen = [];      // feste Kästen { x0, z0, x1, z1 }
let wandKaesten = {};      // Wandkästen nach Feld (für Sichtprüfung und Licht)
let lampen = [];
let abgestellt = [];       // Löscher, die auf dem Boden stehen
let deckel = null;
let weltGebaut = false;

const FARBE = {
  metall:   [0.55, 0.57, 0.6],
  edelstahl:[0.78, 0.8, 0.83],
  dunkel:   [0.17, 0.17, 0.19],
  schwarz:  [0.07, 0.07, 0.08],
  weiss:    [0.96, 0.96, 0.95],
  hellgrau: [0.82, 0.83, 0.85],
  stuhl:    [0.2, 0.23, 0.29],
  zarge:    [0.62, 0.63, 0.66],
  leiste:   [0.42, 0.42, 0.43],
  rot:      [0.74, 0.07, 0.07],
};

function hexFarbe(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function setzeAktiveEtage(i) {
  W = etagen[i];
  zellen = W.zellen;
  kartenBreite = W.breite;
  kartenTiefe = W.tiefe;
  zonen = W.zonen;
  tueren = W.tueren;
  halter = W.halter;
  wandTeile = W.wandTeile;
  kollisionen = W.kollisionen;
  wandKaesten = W.wandKaesten;
  lampen = W.lampen;
  abgestellt = W.abgestellt;
}

function etageNachId(id) {
  return etagen.findIndex(function (e) { return e.id === id; });
}


// ---------------------------------------------------------------------
// 1. NACHSCHLAGEN (immer auf der aktuellen Etage)
// ---------------------------------------------------------------------
function zeichenAn(s, z) {
  if (z < 0 || z >= kartenTiefe || s < 0 || s >= kartenBreite) return "";
  return zellen[z][s];
}
function istWandZeichen(c) { return c === "#" || c === "=" || c === "L"; }
function istTuerZeichen(c) { return c === "D" || c === "d" || c === "R" || c === "A"; }
function istTreppe(c) { return c === "v" || c === "^"; }

function zoneAn(x, z) {
  for (let i = 0; i < zonen.length; i++) {
    const q = zonen[i];
    if (x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1) return i;
  }
  return -1;
}
function zoneNachId(id) {
  return zonen.findIndex(function (q) { return q.id === id; });
}

function kastenTrifft(k, x, z, r) {
  const nx = klemme(x, k.x0, k.x1), nz = klemme(z, k.z0, k.z1);
  const dx = x - nx, dz = z - nz;
  return dx * dx + dz * dz < r * r;
}

function wandKastenAn(x, z, rand) {
  const s = Math.floor(x), zz = Math.floor(z);
  for (let a = -1; a <= 1; a++) {
    for (let b = -1; b <= 1; b++) {
      const liste = wandKaesten[(zz + b) * 1000 + (s + a)];
      if (!liste) continue;
      for (const k of liste) {
        if (x >= k.x0 - rand && x <= k.x1 + rand && z >= k.z0 - rand && z <= k.z1 + rand) return true;
      }
    }
  }
  return false;
}

// Aktueller Kollisionskasten einer Tür (zu: über die Öffnung, offen: am Türblatt)
function tuerKasten(t) {
  const ex = t.scharnier[0] + Math.cos(t.winkel) * 0.88, ez = t.scharnier[1] + Math.sin(t.winkel) * 0.88;
  return {
    x0: Math.min(t.scharnier[0], ex) - 0.04, z0: Math.min(t.scharnier[1], ez) - 0.04,
    x1: Math.max(t.scharnier[0], ex) + 0.04, z1: Math.max(t.scharnier[1], ez) + 0.04,
  };
}

// Ist zwischen zwei Punkten (von oben gesehen) keine Wand und keine geschlossene Tür?
function sichtFrei(x0, z0, x1, z1) {
  const laenge = Math.hypot(x1 - x0, z1 - z0);
  const schritte = Math.ceil(laenge / 0.08);
  for (let i = 1; i < schritte - 1; i++) {
    const x = x0 + (x1 - x0) * i / schritte, z = z0 + (z1 - z0) * i / schritte;
    if (wandKastenAn(x, z, -0.01)) return false;
    for (const t of tueren) {
      if (Math.abs(t.winkel - t.zu) > 0.25) continue;
      const k = tuerKasten(t);
      if (x >= k.x0 && x <= k.x1 && z >= k.z0 && z <= k.z1) return false;
    }
  }
  return true;
}

// Kann man (Radius r) an dieser Stelle stehen?
function platzFrei(x, z, r) {
  if (zeichenAn(Math.floor(x), Math.floor(z)) === "") return false;
  const s = Math.floor(x), zz = Math.floor(z);
  for (let a = -1; a <= 1; a++) {
    for (let b = -1; b <= 1; b++) {
      const liste = wandKaesten[(zz + b) * 1000 + (s + a)];
      if (liste) for (const k of liste) if (kastenTrifft(k, x, z, r)) return false;
    }
  }
  for (const k of kollisionen) if (kastenTrifft(k, x, z, r)) return false;
  for (const t of tueren) if (kastenTrifft(tuerKasten(t), x, z, r)) return false;
  return true;
}

// Wo kommt man an, wenn man über die Treppe auf eine Etage wechselt?
// Vor der Treppe mit dem Zeichen „zeichen“ (nördlich davon, Blick nach Norden)
function treppenAnkunft(etagenIndex, zeichen) {
  const e = etagen[etagenIndex];
  let x0 = 99, x1 = -1, z0 = 99;
  e.zellen.forEach(function (zeile, z) {
    zeile.forEach(function (c, s) {
      if (c !== zeichen) return;
      x0 = Math.min(x0, s); x1 = Math.max(x1, s + 1); z0 = Math.min(z0, z);
    });
  });
  if (x1 < 0) return null;
  return { x: (x0 + x1) / 2, z: z0 - 0.7, blick: 0 };
}


// ---------------------------------------------------------------------
// 2. LICHT (wird beim Bauen in die Farben eingerechnet)
// ---------------------------------------------------------------------
function lichtAn(x, y, z, nx, ny, nz) {
  let zi = zoneAn(x + nx * 0.12, z + nz * 0.12);
  if (zi < 0) zi = zoneAn(x + nx * 0.45, z + nz * 0.45);
  if (zi < 0) zi = zoneAn(x, z);
  let h = 0.26;
  if (zi < 0) {
    h = 0.58;
  } else {
    for (const l of lampen) {
      if (l.zone !== zi) continue;
      const dx = l.x - x, dy = 2.74 - y, dz = l.z - z;
      const d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1;
      const lam = Math.max(0, (dx * nx + dy * ny + dz * nz) / d);
      h += 0.6 * (0.25 + 0.75 * lam) / (1 + 0.35 * d2);
    }
    if (zonen[zi].fenster) h += 0.06;
    if (ny < -0.5) h += 0.14;
  }
  if (Math.abs(ny) < 0.5 && y < 0.05) h *= 0.78;
  if (Math.abs(ny) < 0.5 && y > 2.75) h *= 0.9;
  if (ny > 0.5 && y < 0.05 && wandKastenAn(x, z, 0.06)) h *= 0.75;
  if (ny < -0.5 && y > 2.7 && wandKastenAn(x, z, 0.06)) h *= 0.82;
  if (y < -0.01) h *= Math.max(0.18, 1 + y * 0.45);
  if (y > WAND_HOEHE + 0.05) h *= 0.35;
  return Math.min(h, 1.08);
}


// ---------------------------------------------------------------------
// 3. BAUEN
// ---------------------------------------------------------------------
function merkeWandKasten(k) {
  const s0 = Math.floor(k.x0 + 0.001), s1 = Math.floor(k.x1 - 0.001);
  const z0 = Math.floor(k.z0 + 0.001), z1 = Math.floor(k.z1 - 0.001);
  for (let z = z0; z <= z1; z++) {
    for (let s = s0; s <= s1; s++) {
      const schluessel = z * 1000 + s;
      (wandKaesten[schluessel] || (wandKaesten[schluessel] = [])).push(k);
    }
  }
}

function wandStueck(x0, y0, z0, x1, y1, z1, mitLeiste, ohne, baender) {
  bauQuader("wand", x0, y0, z0, x1, y1, z1, [1, 1, 1], { uvMass: 2, baender: baender || 3, ohne: ohne === undefined ? "ou" : ohne });
  if (y0 < 0.5) merkeWandKasten({ x0: x0, z0: z0, x1: x1, z1: z1 });
  if (mitLeiste) bauQuader("weiss", x0 - 0.012, 0, z0 - 0.012, x1 + 0.012, 0.07, z1 + 0.012, FARBE.leiste, { ohne: "u" });
}

function baueWand(s, z) {
  const c = zeichenAn(s, z);
  const cx = s + 0.5, cz = z + 0.5, h = WAND_HALB, H = WAND_HOEHE;
  const verbunden = function (a, b) { const k = zeichenAn(a, b); return istWandZeichen(k) || istTuerZeichen(k); };
  const N = verbunden(s, z - 1), S = verbunden(s, z + 1), Wst = verbunden(s - 1, z), O = verbunden(s + 1, z);
  if (c === "=") {
    baueFenster(s, z, Wst || O);
    return;
  }
  if (Wst && O && !N && !S) {
    wandStueck(s, 0, cz - h, s + 1, H, cz + h, true);
  } else if (N && S && !Wst && !O) {
    wandStueck(cx - h, 0, z, cx + h, H, z + 1, true);
  } else {
    wandStueck(cx - h, 0, cz - h, cx + h, H, cz + h, true);
    if (N) wandStueck(cx - h, 0, z, cx + h, H, cz - h, true);
    if (S) wandStueck(cx - h, 0, cz + h, cx + h, H, z + 1, true);
    if (Wst) wandStueck(s, 0, cz - h, cx - h, H, cz + h, true);
    if (O) wandStueck(cx + h, 0, cz - h, s + 1, H, cz + h, true);
  }
  if (c === "L") {
    for (const [dx, dz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const nachbar = zeichenAn(s + dx, z + dz);
      if (nachbar === "" || istWandZeichen(nachbar)) continue;
      const fx = cx + dx * (h + 0.004), fz = cz + dz * (h + 0.004);
      bauBild("aufzug", fx, 1.2, fz, [dx, 0, dz], 1.0, 2.4);
      wandTeile.push({ art: "aufzug", x: fx, y: 1.5, z: fz, n: [dx, dz] });
      break;
    }
  }
}

function baueFenster(s, z, waagerecht) {
  const cx = s + 0.5, cz = z + 0.5, h = WAND_HALB, H = WAND_HOEHE;
  const u0 = ((s * 0.37 + z * 0.61) % 1 + 1) % 1;
  if (waagerecht) {
    wandStueck(s, 0, cz - h, s + 1, 0.9, cz + h, false, "u", 1);
    wandStueck(s, 2.3, cz - h, s + 1, H, cz + h, false, "o", 1);
  } else {
    wandStueck(cx - h, 0, z, cx + h, 0.9, z + 1, false, "u", 1);
    wandStueck(cx - h, 2.3, z, cx + h, H, z + 1, false, "o", 1);
  }
  const seiten = waagerecht ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]];
  for (const [dx, dz] of seiten) {
    if (zoneAn(cx + dx * 0.6, cz + dz * 0.6) < 0) continue;
    const n = [dx, 0, dz];
    bauBild("fenster", cx + dx * 0.002, 1.6, cz + dz * 0.002, n, 1.0, 1.4, [1, 1, 1], [u0, 0.08, u0 + 0.2, 0.95]);
    const flaeche = waagerecht ? cz + dz * h : cx + dx * h;
    const rahmen = function (a0, y0, a1, y1, t0, t1) {
      if (waagerecht) bauQuader("weiss", a0, y0, Math.min(t0, t1), a1, y1, Math.max(t0, t1), FARBE.weiss);
      else bauQuader("weiss", Math.min(t0, t1), y0, a0, Math.max(t0, t1), y1, a1, FARBE.weiss);
    };
    const a0 = waagerecht ? s : z;
    const t0 = (waagerecht ? cz : cx) + (waagerecht ? dz : dx) * 0.005;
    const t1 = (waagerecht ? cz : cx) + (waagerecht ? dz : dx) * 0.05;
    rahmen(a0, 0.9, a0 + 1, 0.96, t0, t1);
    rahmen(a0, 2.24, a0 + 1, 2.3, t0, t1);
    rahmen(a0, 0.9, a0 + 0.05, 2.3, t0, t1);
    rahmen(a0 + 0.95, 0.9, a0 + 1, 2.3, t0, t1);
    rahmen(a0 + 0.47, 0.96, a0 + 0.53, 2.24, t0, t1);
    const r = waagerecht ? dz : dx;
    rahmen(a0 + 0.02, 0.88, a0 + 0.98, 0.92, flaeche, flaeche + r * 0.17);
    if (waagerecht) bauQuader("weiss", a0 + 0.12, 0.16, Math.min(flaeche + r * 0.04, flaeche + r * 0.12), a0 + 0.88, 0.72, Math.max(flaeche + r * 0.04, flaeche + r * 0.12), [0.95, 0.95, 0.94]);
    else bauQuader("weiss", Math.min(flaeche + r * 0.04, flaeche + r * 0.12), 0.16, a0 + 0.12, Math.max(flaeche + r * 0.04, flaeche + r * 0.12), 0.72, a0 + 0.88, [0.95, 0.95, 0.94]);
  }
}

function baueTuer(s, z) {
  const c = zeichenAn(s, z);
  const cx = s + 0.5, cz = z + 0.5, h = WAND_HALB;
  const waagerecht = istWandZeichen(zeichenAn(s - 1, z)) || istWandZeichen(zeichenAn(s + 1, z)) || zeichenAn(s - 1, z) === "A" || zeichenAn(s + 1, z) === "A";
  let t;
  if (waagerecht) {
    wandStueck(s, TUER_OBEN, cz - h, s + 1, WAND_HOEHE, cz + h, false, "o", 1);
    bauQuader("weiss", s, 0, cz - 0.12, s + 0.06, TUER_OBEN, cz + 0.12, FARBE.zarge);
    bauQuader("weiss", s + 0.94, 0, cz - 0.12, s + 1, TUER_OBEN, cz + 0.12, FARBE.zarge);
    bauQuader("weiss", s, 2.04, cz - 0.12, s + 1, TUER_OBEN, cz + 0.12, FARBE.zarge);
    kollisionen.push({ x0: s, z0: cz - 0.12, x1: s + 0.06, z1: cz + 0.12 }, { x0: s + 0.94, z0: cz - 0.12, x1: s + 1, z1: cz + 0.12 });
    const a = zoneAn(cx, cz - 0.6), b = zoneAn(cx, cz + 0.6);
    if (c === "A") { baueAusgang(cx, cz, a >= 0 ? [0, 1] : [0, -1], true); return; }
    const nachNorden = b >= 0 && zonen[b].id === "flur";
    t = { s: s, z: z, art: c, zoneA: a, zoneB: b, mitte: [cx, cz], scharnier: [s + 0.06, cz], zu: 0, auf: nachNorden ? -Math.PI / 2 : Math.PI / 2 };
  } else {
    wandStueck(cx - h, TUER_OBEN, z, cx + h, WAND_HOEHE, z + 1, false, "o", 1);
    bauQuader("weiss", cx - 0.12, 0, z, cx + 0.12, TUER_OBEN, z + 0.06, FARBE.zarge);
    bauQuader("weiss", cx - 0.12, 0, z + 0.94, cx + 0.12, TUER_OBEN, z + 1, FARBE.zarge);
    bauQuader("weiss", cx - 0.12, 2.04, z, cx + 0.12, TUER_OBEN, z + 1, FARBE.zarge);
    kollisionen.push({ x0: cx - 0.12, z0: z, x1: cx + 0.12, z1: z + 0.06 }, { x0: cx - 0.12, z0: z + 0.94, x1: cx + 0.12, z1: z + 1 });
    const a = zoneAn(cx - 0.6, cz), b = zoneAn(cx + 0.6, cz);
    if (c === "A") { baueAusgang(cx, cz, a >= 0 ? [1, 0] : [-1, 0], false); return; }
    const nachWesten = b >= 0 && zonen[b].id === "flur";
    t = { s: s, z: z, art: c, zoneA: a, zoneB: b, mitte: [cx, cz], scharnier: [cx, z + 0.06], zu: Math.PI / 2, auf: nachWesten ? Math.PI : 0 };
  }
  t.waagerecht = waagerecht;
  t.anfangOffen = (c === "D");
  t.offen = t.anfangOffen;
  t.winkel = t.offen ? t.auf : t.zu;
  t.leerSeit = 0;
  tueren.push(t);
}

// Ausgang ins Freie: Türrahmen ohne Blatt, dahinter heller Ausblick nach draußen.
// raus = Richtung nach draußen [dx, dz]
function baueAusgang(cx, cz, raus, waagerecht) {
  const fx = cx + raus[0] * 0.45, fz = cz + raus[1] * 0.45;
  const n = [-raus[0], 0, -raus[1]];
  bauBild("fenster", fx, 1.02, fz, n, 0.88, 2.04, [1, 1, 1], [0.3, 0.35, 0.5, 1]);
  // Laibung (Seiten der Öffnung zum Freien hin)
  if (waagerecht) {
    bauQuader("weiss", cx - 0.5, 0, Math.min(cz, fz), cx - 0.44, TUER_OBEN, Math.max(cz, fz), FARBE.zarge);
    bauQuader("weiss", cx + 0.44, 0, Math.min(cz, fz), cx + 0.5, TUER_OBEN, Math.max(cz, fz), FARBE.zarge);
  } else {
    bauQuader("weiss", Math.min(cx, fx), 0, cz - 0.5, Math.max(cx, fx), TUER_OBEN, cz - 0.44, FARBE.zarge);
    bauQuader("weiss", Math.min(cx, fx), 0, cz + 0.44, Math.max(cx, fx), TUER_OBEN, cz + 0.5, FARBE.zarge);
  }
  bauQuader("weiss", cx - 0.45, 0, cz - 0.45, cx + 0.45, 0.01, cz + 0.45, [0.55, 0.55, 0.57], { ohne: "u" });
}

function baueTreppen() {
  const ersteZeile = {};
  for (let z = 0; z < kartenTiefe; z++) {
    for (let s = 0; s < kartenBreite; s++) {
      const c = zeichenAn(s, z);
      if (istTreppe(c) && ersteZeile[s] === undefined) ersteZeile[s] = z;
    }
  }
  const grau = [0.85, 0.85, 0.85], gelaender = [0.7, 0.72, 0.75];
  for (let z = 0; z < kartenTiefe; z++) {
    for (let s = 0; s < kartenBreite; s++) {
      const c = zeichenAn(s, z);
      if (!istTreppe(c)) continue;
      const k = z - ersteZeile[s];
      const runter = c === "v";
      for (let i = 0; i < 3; i++) {
        const hoehe = 0.17 * (3 * k + i + 1);
        if (runter) {
          bauQuader("beton", s, -2.4, z + i / 3, s + 1, -hoehe, z + (i + 1) / 3, [0.95, 0.95, 0.95], { uvMass: 2, ohne: "u" });
          bauQuader("weiss", s, -hoehe, z + i / 3, s + 1, -hoehe + 0.012, z + i / 3 + 0.04, [0.3, 0.3, 0.3]);
        } else {
          bauQuader("beton", s, 0, z + i / 3, s + 1, hoehe, z + (i + 1) / 3, [0.95, 0.95, 0.95], { uvMass: 2, ohne: "u" });
          bauQuader("weiss", s, hoehe, z + i / 3, s + 1, hoehe + 0.012, z + i / 3 + 0.04, [0.3, 0.3, 0.3]);
        }
      }
      if (runter) {
        if (zeichenAn(s - 1, z) !== "v") bauSenkrecht("beton", s, z + 1, s, z, -2.4, 0, [1, 0, 0], grau, 2, 2);
        if (zeichenAn(s + 1, z) !== "v") bauSenkrecht("beton", s + 1, z, s + 1, z + 1, -2.4, 0, [-1, 0, 0], grau, 2, 2);
        if (zeichenAn(s, z + 1) !== "v") bauSenkrecht("beton", s + 1, z + 1, s, z + 1, -2.4, 0, [0, 0, -1], grau, 2, 2);
      } else {
        // Über der Treppe nach oben: Öffnung in der Decke
        bauQuader("weiss", s, WAND_HOEHE, z, s + 1, WAND_HOEHE + 1.6, z + 1, [0.5, 0.5, 0.5], { ohne: "u" });
      }
      // Geländer an Kanten zu normalem Boden oder zur anderen Treppe
      for (const dx of [-1, 1]) {
        const n = zeichenAn(s + dx, z);
        if (n === c || istWandZeichen(n) || n === "") continue;
        if (dx === -1 && n === "^") continue;      // zwischen zwei Treppen nur ein Geländer
        const gx = dx === -1 ? s : s + 1;
        for (let p = 0; p < 3; p++) bauQuader("metall", gx - 0.03, 0, z + p * 0.33 + 0.05, gx + 0.03, runter ? 0.95 : 0.95 + 0.17 * (3 * k + p), z + p * 0.33 + 0.09, gelaender);
        bauQuader("metall", gx - 0.04, 0.95, z, gx + 0.04, 1.0, z + 1, gelaender);
        kollisionen.push({ x0: gx - 0.05, z0: z, x1: gx + 0.05, z1: z + 1 });
      }
    }
  }
}

// Kasten an einer Wand: Mitte der Wandoberfläche (fx, fz), n zeigt in den Raum
function wandKasten(fx, fz, nx, nz, breite, y0, y1, tiefe, material, farbe) {
  const ax = Math.abs(nz) > 0.5 ? breite / 2 : 0, az = Math.abs(nx) > 0.5 ? breite / 2 : 0;
  const ex = fx + nx * tiefe, ez = fz + nz * tiefe;
  bauQuader(material, Math.min(fx, ex) - ax, y0, Math.min(fz, ez) - az, Math.max(fx, ex) + ax, y1, Math.max(fz, ez) + az, farbe);
}

const SEITEN = { N: [0, -1], S: [0, 1], W: [-1, 0], O: [1, 0] };

function baueWandDinge(daten) {
  let planNummer = 0;
  for (const d of daten.wanddinge) {
    const [nx, nz] = SEITEN[d.seite];
    const fx = d.x + 0.5 + nx * WAND_HALB, fz = d.z + 0.5 + nz * WAND_HALB;
    const n = [nx, 0, nz];
    if (d.art === "alarm") {
      wandKasten(fx, fz, nx, nz, 0.13, 1.33, 1.46, 0.05, "weiss", [0.08, 0.36, 0.75]);
      bauBild("hausalarm", fx + nx * 0.0505, 1.395, fz + nz * 0.0505, n, 0.125, 0.125);
      wandTeile.push({ art: "alarm", x: fx + nx * 0.05, y: 1.4, z: fz + nz * 0.05, n: [nx, nz] });
    } else if (d.art === "plan") {
      const standort = [fx + nx * 0.7, fz + nz * 0.7];
      const name = "plan_" + daten.id + "_" + planNummer++;
      W.plaene.push({ name: name, standort: standort });
      wandKasten(fx, fz, nx, nz, 0.66, 1.25, 1.75, 0.015, "weiss", [0.97, 0.97, 0.97]);
      bauBild(name, fx + nx * 0.017, 1.5, fz + nz * 0.017, n, 0.62, 0.465, [1, 1, 1], [0, 0, 1, 0.75]);
      wandTeile.push({ art: "plan", x: fx + nx * 0.02, y: 1.5, z: fz + nz * 0.02, n: [nx, nz], standort: standort });
    } else if (d.art === "ausgang") {
      wandKasten(fx, fz, nx, nz, 0.42, 2.17, 2.41, 0.03, "weiss", [0.9, 0.9, 0.9]);
      bauBild("ausgang_" + (d.pfeil || "gerade"), fx + nx * 0.032, 2.29, fz + nz * 0.032, n, 0.4, 0.2);
    }
  }
  for (const p of daten.loescherPlaetze) {
    const [nx, nz] = SEITEN[p.seite];
    const fx = p.x + 0.5 + nx * WAND_HALB, fz = p.z + 0.5 + nz * WAND_HALB;
    halter.push({ x: fx + nx * 0.1, z: fz + nz * 0.1, wand: [fx, fz], n: [nx, nz], art: null, loescher: null, bestueckt: false });
  }
}


// ---------------------------------------------------------------------
// 4. MÖBEL
// ---------------------------------------------------------------------
function baueMoebelStueck(m, zufall) {
  const r = (m.drehung || 0) * Math.PI / 180;
  const f = [Math.sin(r), -Math.cos(r)], rt = [Math.cos(r), Math.sin(r)];
  const quer = Math.abs(f[0]) > 0.5;
  function ort(vor, rechts) {
    return [m.x + f[0] * vor + rt[0] * rechts, m.z + f[1] * vor + rt[1] * rechts];
  }
  // Quader: vor/rechts = Mitte, breite entlang „rechts“, tiefe entlang „vor“
  function teil(mat, vor, rechts, breite, tiefe, y0, y1, farbe, opt) {
    const [cx, cz] = ort(vor, rechts);
    const wx = quer ? tiefe : breite, wz = quer ? breite : tiefe;
    const k = { x0: cx - wx / 2, z0: cz - wz / 2, x1: cx + wx / 2, z1: cz + wz / 2 };
    bauQuader(mat, k.x0, y0, k.z0, k.x1, y1, k.z1, farbe, opt);
    return k;
  }
  function bild(mat, vor, rechts, y, breite, hoehe, zurPerson, uv) {
    const [cx, cz] = ort(vor, rechts);
    const s = zurPerson ? -1 : 1;
    bauBild(mat, cx, y, cz, [f[0] * s, 0, f[1] * s], breite, hoehe, [1, 1, 1], uv);
  }
  function oben(mat, vor, rechts, breite, tiefe, y) {
    const [cx, cz] = ort(vor, rechts);
    const wx = quer ? tiefe : breite, wz = quer ? breite : tiefe;
    bauWaagerecht(mat, cx - wx / 2, cz - wz / 2, cx + wx / 2, cz + wz / 2, y, true, [1, 1, 1], 1, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  function stoss(k) { kollisionen.push(k); }
  function buerostuhl(v) {
    teil("stoff", v, 0, 0.48, 0.46, 0.44, 0.5, FARBE.stuhl);
    teil("stoff", v - 0.24, 0, 0.44, 0.05, 0.56, 1.0, FARBE.stuhl);
    teil("weiss", v - 0.21, 0, 0.04, 0.03, 0.47, 0.6, FARBE.dunkel);
    teil("weiss", v, 0, 0.05, 0.05, 0.1, 0.44, FARBE.dunkel);
    teil("weiss", v, 0, 0.56, 0.05, 0.05, 0.09, FARBE.dunkel);
    teil("weiss", v, 0, 0.05, 0.56, 0.05, 0.09, FARBE.dunkel);
  }
  function einfacherStuhl(vor, rechts, blickNachVorn, farbe) {
    const s = blickNachVorn ? 1 : -1;
    teil("stoff", vor, rechts, 0.44, 0.44, 0.44, 0.48, farbe);
    teil("stoff", vor - 0.2 * s, rechts, 0.42, 0.04, 0.48, 0.9, farbe);
    for (const [a, b] of [[-0.19, -0.19], [-0.19, 0.19], [0.19, -0.19], [0.19, 0.19]]) teil("weiss", vor + a, rechts + b, 0.03, 0.03, 0, 0.44, FARBE.metall);
  }
  function unterschrank(L, oberschrank) {
    stoss(teil("weiss", 0, 0, L, 0.6, 0.1, 0.86, FARBE.weiss));
    teil("weiss", 0.03, 0, L, 0.54, 0, 0.1, [0.3, 0.3, 0.31]);
    teil("weiss", -0.01, 0, L, 0.62, 0.86, 0.9, [0.42, 0.42, 0.44]);
    const fronten = Math.round(L / 0.6);
    for (let i = 0; i < fronten; i++) {
      if (i > 0) teil("weiss", -0.301, -L / 2 + i * 0.6, 0.006, 0.004, 0.12, 0.84, [0.75, 0.75, 0.74]);
      teil("weiss", -0.306, -L / 2 + (i + 0.5) * 0.6, 0.16, 0.012, 0.77, 0.79, FARBE.metall);
    }
    teil("fliesen", 0.297, 0, L, 0.006, 0.9, 1.45, [1, 1, 1], { uvMass: 1 });
    if (oberschrank) {
      teil("weiss", 0.125, 0, L, 0.35, 1.45, 2.15, FARBE.weiss);
      for (let i = 0; i < fronten; i++) {
        if (i > 0) teil("weiss", -0.051, -L / 2 + i * 0.6, 0.006, 0.004, 1.47, 2.13, [0.75, 0.75, 0.74]);
        teil("weiss", -0.056, -L / 2 + (i + 0.5) * 0.6, 0.16, 0.012, 1.5, 1.52, FARBE.metall);
      }
    }
  }

  switch (m.typ) {
    case "schreibtisch":
      stoss(teil("holz", 0, 0, 1.6, 0.8, 0.72, 0.75, [1, 1, 1]));
      teil("weiss", 0, -0.77, 0.04, 0.72, 0, 0.72, FARBE.metall);
      teil("weiss", 0, 0.77, 0.04, 0.72, 0, 0.72, FARBE.metall);
      teil("weiss", 0.37, 0, 1.5, 0.02, 0.32, 0.72, FARBE.metall);
      teil("weiss", 0.25, 0, 0.22, 0.16, 0.75, 0.765, FARBE.schwarz);
      teil("weiss", 0.27, 0, 0.05, 0.04, 0.765, 0.9, FARBE.schwarz);
      teil("weiss", 0.24, 0, 0.56, 0.03, 0.86, 1.2, FARBE.schwarz);
      bild("bildschirm", 0.2245, 0, 1.03, 0.52, 0.31, true);
      teil("weiss", -0.12, 0, 0.44, 0.15, 0.75, 0.77, [0.22, 0.22, 0.24]);
      teil("weiss", -0.1, 0.34, 0.06, 0.1, 0.75, 0.775, [0.22, 0.22, 0.24]);
      teil("weiss", -0.02, -0.52, 0.21, 0.297, 0.75, 0.753, [0.97, 0.97, 0.96]);
      buerostuhl(-0.75);
      break;
    case "stuhl":
      einfacherStuhl(0, 0, true, [0.33, 0.4, 0.5]);
      break;
    case "stuhlreihe": {
      // vier Stühle um einen Tisch (1,6 × 0,8 m): zwei im Norden, zwei im Süden
      const farbe = [0.55, 0.22, 0.18];
      for (const b of [-0.4, 0.4]) {
        einfacherStuhl(0.65, b, false, farbe);
        einfacherStuhl(-0.65, b, true, farbe);
      }
      break;
    }
    case "schrank":
      stoss(teil("weiss", 0, 0, 0.8, 0.42, 0, 1.2, FARBE.hellgrau));
      for (const y of [0.4, 0.8]) teil("weiss", -0.211, 0, 0.78, 0.004, y - 0.005, y + 0.005, FARBE.dunkel);
      for (const y of [0.33, 0.73, 1.13]) teil("weiss", -0.216, 0, 0.14, 0.012, y, y + 0.02, FARBE.metall);
      break;
    case "regal": {
      stoss(teil("weiss", 0, 0, 1.0, 0.35, 0, 2.0, FARBE.hellgrau, { ohne: "NSWOou" }));
      teil("weiss", 0, -0.49, 0.02, 0.35, 0, 2.0, FARBE.hellgrau);
      teil("weiss", 0, 0.49, 0.02, 0.35, 0, 2.0, FARBE.hellgrau);
      teil("weiss", 0.165, 0, 1.0, 0.02, 0, 2.0, FARBE.hellgrau);
      const boeden = [0.02, 0.42, 0.82, 1.22, 1.62, 1.98];
      for (const y of boeden) teil("weiss", 0, 0, 0.96, 0.33, y - 0.02, y, FARBE.hellgrau);
      const farben = [[0.12, 0.28, 0.6], [0.6, 0.12, 0.12], [0.15, 0.45, 0.2], [0.85, 0.7, 0.15], [0.3, 0.3, 0.32]];
      for (let b = 0; b < 4; b++) {
        let x = -0.46;
        while (x < 0.4) {
          if (zufall() < 0.85) teil("weiss", 0.01, x + 0.035, 0.065, 0.28, boeden[b], boeden[b] + 0.32, farben[Math.floor(zufall() * farben.length)]);
          x += 0.075;
        }
      }
      break;
    }
    case "pflanze":
      stoss(teil("weiss", 0, 0, 0.34, 0.34, 0, 0.38, [0.92, 0.91, 0.88]));
      teil("weiss", 0, 0, 0.3, 0.3, 0.38, 0.385, [0.25, 0.18, 0.12]);
      bauBild("pflanze", m.x, 0.86, m.z, [1, 0, 0], 0.85, 0.96);
      bauBild("pflanze", m.x, 0.86, m.z, [0, 0, 1], 0.85, 0.96);
      break;
    case "papierkorb":
      stoss(teil("weiss", 0, 0, 0.28, 0.28, 0, 0.33, [0.25, 0.26, 0.28], { ohne: "o" }));
      teil("weiss", 0.03, -0.02, 0.18, 0.14, 0.18, 0.3, [0.95, 0.95, 0.93]);
      break;
    case "steckdose":
      teil("weiss", 0, 0, 0.36, 0.06, 0, 0.04, [0.95, 0.95, 0.94]);
      oben("steckdose", 0, 0, 0.34, 0.05, 0.0405);
      teil("weiss", 0, -0.08, 0.05, 0.05, 0.04, 0.085, FARBE.schwarz);
      teil("weiss", 0.4, 0.16, 0.012, 0.7, 0, 0.012, FARBE.schwarz);
      break;
    case "kueche":
      unterschrank(m.laenge || 0.6, m.oberschrank !== false);
      break;
    case "spuele":
      unterschrank(0.6, true);
      teil("metall", -0.02, 0, 0.45, 0.38, 0.86, 0.905, [0.85, 0.86, 0.88]);
      teil("metall", 0.22, 0, 0.04, 0.04, 0.9, 1.15, [0.8, 0.82, 0.85]);
      teil("metall", 0.13, 0, 0.03, 0.2, 1.12, 1.15, [0.8, 0.82, 0.85]);
      break;
    case "herd": {
      unterschrank(0.6, false);
      oben("herd", -0.01, 0, 0.6, 0.6, 0.903);
      teil("weiss", -0.301, 0, 0.5, 0.004, 0.2, 0.7, [0.1, 0.1, 0.11]);
      teil("weiss", -0.31, 0, 0.4, 0.015, 0.66, 0.68, FARBE.metall);
      teil("metall", 0.075, 0, 0.6, 0.45, 1.6, 1.72, [0.8, 0.81, 0.83]);
      teil("metall", 0.2, 0, 0.26, 0.2, 1.72, WAND_HOEHE, [0.8, 0.81, 0.83]);
      const [px, pz] = ort(-0.05, 0);
      bauZylinder("weiss", px, pz, 0.13, 0.905, 0.955, FARBE.dunkel, 20);
      bauZylinder("weiss", px, pz, 0.115, 0.95, 0.951, [0.45, 0.35, 0.15], 20);
      teil("weiss", -0.05, 0.24, 0.2, 0.03, 0.935, 0.95, FARBE.schwarz);
      break;
    }
    case "kuehlschrank":
      stoss(teil("weiss", 0, 0, 0.6, 0.62, 0, 1.8, [0.97, 0.97, 0.96]));
      teil("weiss", -0.311, 0, 0.58, 0.004, 1.2, 1.21, [0.7, 0.7, 0.7]);
      teil("weiss", -0.32, -0.24, 0.02, 0.02, 1.0, 1.5, FARBE.metall);
      break;
    case "tisch": {
      const B = m.breite || 1.2, T = m.tiefe || 0.8;
      stoss(teil("holz", 0, 0, B, T, 0.72, 0.75, [1, 1, 1]));
      for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) teil("weiss", a * (T / 2 - 0.06), b * (B / 2 - 0.06), 0.04, 0.04, 0, 0.72, FARBE.metall);
      break;
    }
    case "kopierer":
      stoss(teil("weiss", 0, 0, 1.0, 0.65, 0.1, 0.95, [0.88, 0.88, 0.86]));
      teil("weiss", 0.02, 0, 0.94, 0.6, 0, 0.1, FARBE.dunkel);
      teil("weiss", 0.03, 0, 0.9, 0.55, 0.95, 1.0, [0.72, 0.72, 0.7]);
      teil("weiss", -0.26, 0.3, 0.3, 0.12, 0.95, 0.99, [0.3, 0.3, 0.32]);
      oben("bildschirm", -0.26, 0.3, 0.12, 0.07, 0.991);
      for (const y of [0.35, 0.6]) teil("weiss", -0.326, 0, 0.9, 0.004, y, y + 0.01, [0.6, 0.6, 0.6]);
      teil("weiss", 0, -0.6, 0.2, 0.4, 0.7, 0.72, [0.75, 0.75, 0.74]);
      break;
    case "kartons":
      stoss(teil("karton", 0, -0.18, 0.6, 0.45, 0, 0.42, [1, 1, 1], { uvMass: 0.6 }));
      stoss(teil("karton", 0.02, -0.2, 0.56, 0.42, 0.42, 0.8, [0.96, 0.94, 0.9], { uvMass: 0.6 }));
      stoss(teil("karton", 0, 0.32, 0.45, 0.4, 0, 0.38, [0.93, 0.9, 0.86], { uvMass: 0.6 }));
      break;
    case "serverschrank":
      stoss(teil("weiss", 0, 0, 0.6, 0.8, 0, 2.0, [0.13, 0.13, 0.14]));
      teil("weiss", -0.401, 0, 0.56, 0.004, 0.05, 1.95, [0.2, 0.2, 0.22]);
      for (let i = 0; i < 8; i++) teil("led", -0.405, -0.2 + (i % 4) * 0.04, 0.012, 0.004, 0.9 + Math.floor(i / 4) * 0.3, 0.91 + Math.floor(i / 4) * 0.3, i % 3 === 0 ? [1, 0.7, 0.1] : [0.2, 1, 0.35]);
      break;
    case "edelstahl": {
      const L = m.laenge || 1.2;
      stoss(teil("metall", 0, 0, L, 0.7, 0.86, 0.9, FARBE.edelstahl));
      teil("metall", 0, 0, L - 0.06, 0.64, 0.14, 0.17, FARBE.edelstahl);
      for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) teil("metall", a * 0.3, b * (L / 2 - 0.04), 0.04, 0.04, 0, 0.86, FARBE.edelstahl);
      if (!m.insel) teil("metall", 0.34, 0, L, 0.02, 0.9, 1.05, FARBE.edelstahl);
      break;
    }
    case "fritteuse":
      stoss(teil("metall", 0, 0, 0.6, 0.7, 0, 0.86, FARBE.edelstahl));
      teil("metall", 0, 0, 0.6, 0.7, 0.86, 0.9, [0.68, 0.7, 0.73], { ohne: "o" });
      oben("weiss", 0.02, 0, 0.46, 0.5, 0.88);
      teil("weiss", 0.02, 0, 0.44, 0.48, 0.86, 0.885, [0.5, 0.37, 0.1]);
      teil("weiss", -0.33, 0, 0.5, 0.01, 0.55, 0.75, FARBE.dunkel);
      teil("metall", -0.2, 0, 0.04, 0.3, 0.9, 1.0, FARBE.dunkel);
      break;
    case "werkbank":
      stoss(teil("holz", 0, 0, 2.0, 0.7, 0.86, 0.92, [0.75, 0.62, 0.45]));
      for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) teil("metall", a * 0.3, b * 0.95, 0.05, 0.05, 0, 0.86, [0.25, 0.35, 0.55]);
      teil("metall", 0, 0, 1.9, 0.6, 0.2, 0.24, [0.25, 0.35, 0.55]);
      teil("metall", -0.2, 0.75, 0.18, 0.14, 0.92, 1.05, [0.2, 0.3, 0.5]);
      teil("weiss", 0.33, 0, 1.9, 0.02, 0.92, 1.8, [0.55, 0.5, 0.42]);
      teil("weiss", 0.1, -0.5, 0.3, 0.12, 0.92, 0.96, [0.8, 0.15, 0.1]);
      break;
    case "lackdosen": {
      stoss(teil("holz", 0, 0, 0.8, 0.6, 0, 0.12, [0.72, 0.58, 0.4]));
      const farben = [[0.8, 0.15, 0.12], [0.15, 0.35, 0.75], [0.95, 0.75, 0.1], [0.2, 0.55, 0.25], [0.9, 0.9, 0.9], [0.3, 0.3, 0.32]];
      let i = 0;
      for (const a of [-0.2, 0, 0.2]) {
        for (const b of [-0.13, 0.13]) {
          const [cx, cz] = ort(b, a);
          bauZylinder("metall", cx, cz, 0.085, 0.12, 0.32, [0.75, 0.76, 0.78], 14);
          bauZylinder("weiss", cx, cz, 0.087, 0.18, 0.28, farben[i++ % farben.length], 14);
        }
      }
      break;
    }
    case "empfang":
      stoss(teil("holz", 0, 0, 1.8, 0.6, 0, 1.1, [0.85, 0.75, 0.6]));
      teil("weiss", 0, 0, 1.84, 0.64, 1.08, 1.12, [0.95, 0.95, 0.94]);
      teil("weiss", 0.2, -0.3, 0.5, 0.04, 1.12, 1.45, FARBE.schwarz);
      teil("weiss", -0.32, 0.5, 0.2, 0.01, 0.4, 0.8, [0.15, 0.4, 0.75]);
      break;
    case "sofa":
      stoss(teil("stoff", 0, 0, 1.8, 0.8, 0.12, 0.42, [0.3, 0.45, 0.55]));
      teil("stoff", -0.32, 0, 1.8, 0.16, 0.42, 0.85, [0.3, 0.45, 0.55]);
      teil("stoff", 0, -0.82, 0.16, 0.8, 0.42, 0.62, [0.3, 0.45, 0.55]);
      teil("stoff", 0, 0.82, 0.16, 0.8, 0.42, 0.62, [0.3, 0.45, 0.55]);
      teil("weiss", 0, 0, 1.7, 0.7, 0, 0.12, FARBE.dunkel);
      break;
  }
}


// ---------------------------------------------------------------------
// 5. ALLES ZUSAMMEN BAUEN (einmal) UND ZURÜCKSETZEN (jede Runde)
// ---------------------------------------------------------------------
function baueEtage(i, daten) {
  const e = {
    idx: i, id: daten.id, name: daten.name, kurz: daten.kurz, daten: daten,
    zellen: daten.karte.map(function (zeile) { return [...zeile]; }),
    breite: daten.karte[0].length, tiefe: daten.karte.length,
    zonen: [], tueren: [], halter: [], wandTeile: [], kollisionen: [], wandKaesten: {}, lampen: [],
    abgestellt: [], plaene: [], netze: [],
  };
  etagen[i] = e;
  setzeAktiveEtage(i);

  for (const r of daten.raeume) {
    const q = {
      id: r.id, name: r.name, boden: r.boden, etage: i,
      x0: r.von[0] - 0.4, z0: r.von[1] - 0.4, x1: r.bis[0] + 1.4, z1: r.bis[1] + 1.4,
      flaeche: (r.bis[0] - r.von[0] + 1) * (r.bis[1] - r.von[1] + 1),
      fenster: false, rauch: { volumen: 0, dicke: 0, unten: WAND_HOEHE, dichte: 0 },
    };
    for (let z = r.von[1] - 1; z <= r.bis[1] + 1; z++) {
      for (let s = r.von[0] - 1; s <= r.bis[0] + 1; s++) if (zeichenAn(s, z) === "=") q.fenster = true;
    }
    zonen.push(q);
  }

  // Lampen im Raster von etwa 3 m
  zonen.forEach(function (q, zi) {
    const r = daten.raeume[zi];
    const b = r.bis[0] - r.von[0] + 1, t = r.bis[1] - r.von[1] + 1;
    const nx = Math.max(1, Math.round(b / 3.2)), nz = Math.max(1, Math.round(t / 3.2));
    for (let a = 0; a < nx; a++) {
      for (let c = 0; c < nz; c++) {
        const x = r.von[0] + (a + 0.5) * b / nx, z = r.von[1] + (c + 0.5) * t / nz;
        const zeichen = zeichenAn(Math.floor(x), Math.floor(z));
        if (istWandZeichen(zeichen) || istTreppe(zeichen)) continue;
        lampen.push({ x: x, z: z, zone: zi });
        bauWaagerecht("lampe", x - 0.31, z - 0.31, x + 0.31, z + 0.31, WAND_HOEHE - 0.01, false, [1, 1, 0.97], 1);
        bauQuader("weiss", x - 0.33, WAND_HOEHE - 0.012, z - 0.33, x + 0.33, WAND_HOEHE, z + 0.33, [0.85, 0.85, 0.85], { ohne: "o" });
      }
    }
  });

  // Böden und Decken in Vierteln
  for (let z = 0; z < kartenTiefe; z++) {
    for (let s = 0; s < kartenBreite; s++) {
      const c = zeichenAn(s, z);
      for (const [qx, qz] of [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]]) {
        const x0 = s + qx, z0 = z + qz;
        const zi = zoneAn(x0 + 0.25, z0 + 0.25);
        const boden = zi >= 0 ? zonen[zi].boden : (istTuerZeichen(c) ? "linoleum" : null);
        if (!boden) continue;
        if (!istTreppe(c)) bauWaagerecht(boden, x0, z0, x0 + 0.5, z0 + 0.5, 0, true, [1, 1, 1], BODEN_MASS[boden]);
        if (c !== "^") bauWaagerecht("decke", x0, z0, x0 + 0.5, z0 + 0.5, WAND_HOEHE, false, [1, 1, 1], 1.25);
      }
    }
  }

  for (let z = 0; z < kartenTiefe; z++) {
    for (let s = 0; s < kartenBreite; s++) {
      const c = zeichenAn(s, z);
      if (istWandZeichen(c)) baueWand(s, z);
      else if (istTuerZeichen(c)) baueTuer(s, z);
    }
  }
  baueTreppen();
  baueWandDinge(daten);
  const zufall = zufallMitSaat(2027 + i);
  for (const m of daten.moebel) baueMoebelStueck(m, zufall);

  backeLicht(lichtAn);
  e.netze = baueStatischeNetze();
}

function baueWelt() {
  etagen = [];
  ETAGEN.forEach(function (daten, i) { baueEtage(i, daten); });
  weltGebaut = true;
}

// Feuerlöscher auf die Plätze verteilen. Ein Löscher, der zum Brand passt,
// hängt nie näher als 4,5 m an einer Tür des Brandraums.
function verteileLoescher(sz) {
  const brandEtage = etageNachId(sz.etage);
  for (const e of etagen) {
    const ohneTuer = [];
    if (e.idx === brandEtage) {
      const zi = e.zonen.findIndex(function (q) { return q.id === sz.raum; });
      for (const t of e.tueren) if (t.zoneA === zi || t.zoneB === zi) ohneTuer.push(t.mitte);
    }
    const passt = function (art) { return WIRKUNG[sz.klasse][art].art === "gut"; };
    let versuch = 0, plaetze;
    do {
      plaetze = mische(e.halter);
      const vorrat = e.daten.loescherVorrat;
      let ok = true, passendeDa = 0;
      for (let i = 0; i < plaetze.length; i++) {
        const art = i < vorrat.length ? vorrat[i] : null;
        if (!art || e.idx !== brandEtage) continue;
        if (passt(art)) {
          passendeDa++;
          for (const m of ohneTuer) if (Math.hypot(plaetze[i].x - m[0], plaetze[i].z - m[1]) < 4.5) ok = false;
        }
      }
      if (e.idx === brandEtage && passendeDa === 0) ok = false;
      if (ok) break;
    } while (++versuch < 300);
    e.halter.forEach(function (h) { h.art = null; h.loescher = null; h.bestueckt = false; });
    plaetze.forEach(function (h, i) {
      const art = e.daten.loescherVorrat[i];
      if (!art) return;
      h.art = art;
      h.loescher = { art: art, fuellung: 1, gesichert: true, benutzt: false };
      h.bestueckt = true;
    });
  }
}

// Fluchtpläne neu zeichnen (zeigen die aktuelle Bestückung)
function zeichnePlaeneNeu() {
  for (const e of etagen) {
    for (const p of e.plaene) {
      const leinwand = neueLeinwand(512, 512);
      zeichnePlan(leinwand.getContext("2d"), 512, 384, p.standort, e);
      texturAus(p.name, leinwand, false);
    }
  }
}

function setzeWeltZurueck(sz) {
  for (const e of etagen) {
    for (const t of e.tueren) {
      t.offen = t.anfangOffen;
      t.winkel = t.offen ? t.auf : t.zu;
      t.leerSeit = 0;
    }
    e.abgestellt.length = 0;
    for (const q of e.zonen) q.rauch = { volumen: 0, dicke: 0, unten: WAND_HOEHE, dichte: 0 };
  }
  verteileLoescher(sz);
  zeichnePlaeneNeu();
  deckel = { etage: etageNachId("og2"), x: 15.95, y: 0.902, z: 2.72, aufPfanne: false };
}


// ---------------------------------------------------------------------
// 6. BEWEGLICHE DINGE ZEICHNEN
// ---------------------------------------------------------------------
// Feuerlöscher: Ursprung = Mitte unten am Behälter, Schlauch zeigt nach „vorn“ (−z)
function zeichneLoescherModell(basis, art, gesichert, licht) {
  const rot = FARBE.rot, schwarz = FARBE.schwarz;
  const etikett = hexFarbe(LOESCHER[art].farbe);
  zeichneRolle(basis, 0, 0, 0, 0.085, 0.5, rot, licht);
  zeichneRolle(basis, 0, 0.5, 0, 0.07, 0.53, [0.62, 0.05, 0.05], licht);
  zeichneRolle(basis, 0, 0.2, 0, 0.0868, 0.36, etikett, licht);
  zeichneRolle(basis, 0, 0.24, 0, 0.0872, 0.32, [0.95, 0.95, 0.93], licht);
  zeichneRolle(basis, 0, 0.53, 0, 0.025, 0.6, [0.35, 0.35, 0.37], licht);
  zeichneKasten(basis, -0.02, 0.6, -0.03, 0.02, 0.62, 0.11, schwarz, licht);
  zeichneKasten(basis, -0.018, 0.635, -0.02, 0.018, 0.65, 0.13, schwarz, licht);
  zeichneKasten(basis, -0.012, 0.2, -0.1, 0.012, 0.58, -0.085, schwarz, licht);
  if (art === "co2") zeichneRolle(basis, 0, 0.1, -0.095, 0.04, 0.24, schwarz, licht);
  else zeichneKasten(basis, -0.016, 0.14, -0.115, 0.016, 0.22, -0.07, schwarz, licht);
  if (gesichert) {
    zeichneKasten(basis, 0.02, 0.605, 0.0, 0.06, 0.615, 0.012, [1, 0.8, 0.1], licht);
    zeichneKasten(basis, 0.055, 0.59, -0.01, 0.065, 0.63, 0.02, [1, 0.8, 0.1], licht);
  }
}

function zeichneMensch(k, licht) {
  const basis = m4mal(m4verschiebung(k.x, 0, k.z), m4gier(k.blick));
  const hemd = hexFarbe(k.daten.hemd), hose = hexFarbe(k.daten.hose), haare = hexFarbe(k.daten.haare), haut = hexFarbe(k.daten.haut);
  const schuh = [0.12, 0.1, 0.09];
  if (k.sitzt) {
    for (const x of [-0.1, 0.1]) {
      zeichneKasten(basis, x - 0.07, 0.47, -0.42, x + 0.07, 0.61, 0.05, hose, licht);
      zeichneKasten(basis, x - 0.06, 0.06, -0.48, x + 0.06, 0.5, -0.35, hose, licht);
      zeichneKasten(basis, x - 0.06, 0, -0.58, x + 0.06, 0.07, -0.34, schuh, licht);
    }
    zeichneKasten(basis, -0.2, 0.58, -0.07, 0.2, 1.16, 0.16, hemd, licht);
    for (const x of [-0.26, 0.26]) {
      zeichneKasten(basis, x - 0.05, 0.86, -0.04, x + 0.05, 1.13, 0.08, hemd, licht);
      zeichneKasten(basis, x - 0.045, 0.84, -0.42, x + 0.045, 0.92, -0.02, hemd, licht);
      zeichneKasten(basis, x - 0.04, 0.85, -0.52, x + 0.04, 0.91, -0.42, haut, licht);
    }
    zeichneKasten(basis, -0.05, 1.16, -0.02, 0.05, 1.22, 0.07, haut, licht);
    zeichneKasten(basis, -0.1, 1.21, -0.09, 0.1, 1.46, 0.13, haut, licht);
    zeichneKasten(basis, -0.11, 1.38, -0.07, 0.11, 1.49, 0.15, haare, licht);
    zeichneKasten(basis, -0.11, 1.25, 0.06, 0.11, 1.46, 0.15, haare, licht);
  } else {
    const schwung = Math.sin(k.schritt) * 0.45;
    for (const [x, s] of [[-0.1, 1], [0.1, -1]]) {
      const bein = m4kette(basis, m4verschiebung(x, 0.9, 0), m4kippX(schwung * s));
      zeichneKasten(bein, -0.07, -0.86, -0.08, 0.07, 0, 0.08, hose, licht);
      zeichneKasten(bein, -0.065, -0.9, -0.16, 0.065, -0.83, 0.08, schuh, licht);
      const arm = m4kette(basis, m4verschiebung(x * 2.6, 1.45, 0), m4kippX(-schwung * s * 0.7));
      zeichneKasten(arm, -0.05, -0.5, -0.06, 0.05, 0, 0.06, hemd, licht);
      zeichneKasten(arm, -0.04, -0.62, -0.05, 0.04, -0.5, 0.05, haut, licht);
    }
    zeichneKasten(basis, -0.2, 0.88, -0.11, 0.2, 1.5, 0.11, hemd, licht);
    zeichneKasten(basis, -0.05, 1.5, -0.04, 0.05, 1.56, 0.05, haut, licht);
    zeichneKasten(basis, -0.1, 1.55, -0.11, 0.1, 1.8, 0.11, haut, licht);
    zeichneKasten(basis, -0.11, 1.72, -0.09, 0.11, 1.83, 0.13, haare, licht);
    zeichneKasten(basis, -0.11, 1.58, 0.04, 0.11, 1.8, 0.13, haare, licht);
  }
}

function lichtFuer(x, z) {
  const zi = zoneAn(x, z);
  return zi >= 0 ? [0.82, 0.82, 0.8] : [0.66, 0.66, 0.65];
}

function zeichneBeweglicheDinge(kollegen) {
  benutzeHaupt();
  for (const t of tueren) {
    const licht = lichtFuer(t.mitte[0], t.mitte[1] - 0.6);
    const basis = m4mal(m4verschiebung(t.scharnier[0], 0, t.scharnier[1]), m4gier(t.winkel));
    const rauchtuer = t.art === "R";
    zeichneKasten(basis, 0, 0.005, -0.02, 0.88, 2.035, 0.02, rauchtuer ? [0.78, 0.8, 0.83] : [1, 1, 1], licht, rauchtuer ? "metall" : "tuer");
    zeichneKasten(basis, 0.73, 1.0, -0.065, 0.86, 1.03, 0.065, FARBE.metall, licht);
    zeichneKasten(basis, 0.8, 0.95, -0.03, 0.83, 1.08, 0.03, FARBE.metall, licht);
    if (rauchtuer) zeichneKasten(basis, 0.05, 1.95, -0.07, 0.5, 2.0, -0.02, [0.3, 0.3, 0.32], licht);
  }
  // Feuerlöscher-Plätze: Halterung und Schild nur, wo ein Löscher hingehört
  for (const h of halter) {
    if (!h.bestueckt) continue;
    const licht = lichtFuer(h.x, h.z);
    const [fx, fz] = h.wand, [nx, nz] = h.n;
    const quer = Math.abs(nz) > 0.5;
    const b = 0.11, tiefe = 0.006;
    const sx = quer ? b : tiefe, sz = quer ? tiefe : b;
    zeichneKasten(m4(), fx + nx * tiefe - sx, 1.75, fz + nz * tiefe - sz, fx + nx * tiefe + sx, 1.97, fz + nz * tiefe + sz, [1, 1, 1], licht, "schild_loescher");
    const hx = quer ? 0.04 : 0.025, hz = quer ? 0.025 : 0.04;
    zeichneKasten(m4(), fx + nx * 0.025 - hx, 1.02, fz + nz * 0.025 - hz, fx + nx * 0.025 + hx, 1.12, fz + nz * 0.025 + hz, FARBE.dunkel, licht);
    if (h.loescher) {
      const r = Math.atan2(h.n[0], -h.n[1]) + 0.6;
      zeichneLoescherModell(m4mal(m4verschiebung(h.x, 0.52, h.z), m4gier(r)), h.loescher.art, h.loescher.gesichert, licht);
    }
  }
  for (const a of abgestellt) {
    zeichneLoescherModell(m4mal(m4verschiebung(a.x, 0, a.z), m4gier(a.drehung)), a.loescher.art, a.loescher.gesichert, lichtFuer(a.x, a.z));
  }
  if (deckel && deckel.etage === W.idx) {
    const basis = m4verschiebung(deckel.x, deckel.y, deckel.z);
    const l = lichtFuer(deckel.x + 0.6, deckel.z);
    zeichneRolle(basis, 0, 0, 0, 0.14, 0.014, [0.72, 0.74, 0.77], l);
    zeichneRolle(basis, 0, 0.014, 0, 0.02, 0.05, FARBE.schwarz, l);
  }
  for (const k of kollegen) if (!k.draussen && k.etage === W.idx) zeichneMensch(k, lichtFuer(k.x, k.z));
}
