/* =====================================================================
   plan.js  –  DER FLUCHT- UND RETTUNGSPLAN
   =====================================================================
   Wird direkt aus karte.js gezeichnet: Grundriss, grüne Fluchtwege,
   Feuerlöscher, Hausalarm, „Sie befinden sich hier“ und das Verhalten
   im Brandfall. Er hängt als Bild an der Wand und lässt sich mit E groß
   ansehen.
   ===================================================================== */

"use strict";

const PLAN_GRUEN = "#14893e";
const PLAN_ROT = "#c62828";
const PLAN_BLAU = "#1565c0";

function umbrechen(ctx, text, maxBreite) {
  const woerter = text.split(" ");
  const zeilen = [];
  let zeile = "";
  for (const w of woerter) {
    const probe = zeile ? zeile + " " + w : w;
    if (ctx.measureText(probe).width > maxBreite && zeile) {
      zeilen.push(zeile);
      zeile = w;
    } else {
      zeile = probe;
    }
  }
  if (zeile) zeilen.push(zeile);
  return zeilen;
}

function planSymbolLoescher(ctx, x, y, g) {
  ctx.fillStyle = PLAN_ROT;
  ctx.fillRect(x - g / 2, y - g / 2, g, g);
  ctx.fillStyle = "#ffffff";
  rundesRechteckPfad(ctx, x - g * 0.12, y - g * 0.2, g * 0.26, g * 0.58, g * 0.1);
  ctx.fill();
  ctx.fillRect(x - g * 0.06, y - g * 0.34, g * 0.14, g * 0.16);
  ctx.fillRect(x - g * 0.32, y - g * 0.3, g * 0.3, g * 0.07);
}

function planSymbolAlarm(ctx, x, y, g) {
  ctx.fillStyle = PLAN_BLAU;
  ctx.fillRect(x - g / 2, y - g / 2, g, g);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(x, y, g * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PLAN_BLAU;
  ctx.beginPath(); ctx.arc(x, y, g * 0.14, 0, Math.PI * 2); ctx.fill();
}

function planPfeil(ctx, x0, y0, x1, y1, dicke) {
  const winkel = Math.atan2(y1 - y0, x1 - x0);
  const spitze = dicke * 2.6;
  ctx.strokeStyle = PLAN_GRUEN;
  ctx.fillStyle = PLAN_GRUEN;
  ctx.lineWidth = dicke;
  ctx.lineCap = "butt";
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 - Math.cos(winkel) * spitze * 0.8, y1 - Math.sin(winkel) * spitze * 0.8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - Math.cos(winkel - 0.45) * spitze, y1 - Math.sin(winkel - 0.45) * spitze);
  ctx.lineTo(x1 - Math.cos(winkel + 0.45) * spitze, y1 - Math.sin(winkel + 0.45) * spitze);
  ctx.closePath();
  ctx.fill();
}

// Schreibt Text so groß wie möglich, aber höchstens maxBreite breit
function passendSchreiben(ctx, text, x, y, maxBreite, groesse, fett) {
  let g = groesse;
  const schrift = "system-ui, Arial, sans-serif";
  ctx.font = (fett ? "bold " : "") + g + "px " + schrift;
  while (ctx.measureText(text).width > maxBreite && g > 6) {
    g -= 1;
    ctx.font = (fett ? "bold " : "") + g + "px " + schrift;
  }
  ctx.fillText(text, x, y);
}

// e = die Etage (aus welt.js), standort = [x, z] für „Sie befinden sich hier“
function zeichnePlan(ctx, breite, hoehe, standort, e) {
  const schrift = "system-ui, Arial, sans-serif";
  const daten = e.daten;
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, breite, hoehe);

  // Kopfzeile
  const kopf = Math.round(hoehe * 0.11);
  ctx.fillStyle = PLAN_GRUEN;
  ctx.fillRect(0, 0, breite, kopf);
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = "bold " + Math.round(kopf * 0.42) + "px " + schrift;
  ctx.fillText("Flucht- und Rettungsplan", kopf * 0.3, kopf * 0.5);
  ctx.textAlign = "right";
  ctx.font = Math.round(kopf * 0.27) + "px " + schrift;
  ctx.fillText(FIRMA.name + ", " + FIRMA.adresse, breite - kopf * 0.3, kopf * 0.3);
  ctx.font = "bold " + Math.round(kopf * 0.3) + "px " + schrift;
  ctx.fillText(e.name, breite - kopf * 0.3, kopf * 0.7);

  // Grundriss
  const rand = Math.round(hoehe * 0.03);
  const flaecheB = breite * 0.64, flaecheH = hoehe - kopf - rand * 2;
  const KARTE = daten.karte;
  const B = KARTE[0].length, T = KARTE.length;
  const m = Math.min(flaecheB / B, flaecheH / T);
  const ox = rand, oy = kopf + rand + (flaecheH - T * m) / 2;
  const X = function (x) { return ox + x * m; };
  const Y = function (z) { return oy + z * m; };
  const zeichen = function (s, z) { return (z >= 0 && z < T && s >= 0 && s < B) ? KARTE[z][s] : ""; };
  const istWand = function (c) { return c === "#" || c === "=" || c === "L"; };
  const istTuer = function (c) { return c === "D" || c === "d" || c === "R" || c === "A"; };

  for (let z = 0; z < T; z++) {
    for (let s = 0; s < B; s++) {
      const c = zeichen(s, z);
      if (c !== "" && !istWand(c)) { ctx.fillStyle = "#f3f3ee"; ctx.fillRect(X(s) - 0.5, Y(z) - 0.5, m + 1, m + 1); }
    }
  }
  // Treppe schraffiert
  ctx.strokeStyle = "#8a8a8a";
  ctx.lineWidth = Math.max(1, m * 0.06);
  for (let z = 0; z < T; z++) {
    for (let s = 0; s < B; s++) {
      const c = zeichen(s, z);
      if (c !== "v" && c !== "^") continue;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(X(s), Y(z + i / 3)); ctx.lineTo(X(s + 1), Y(z + i / 3)); ctx.stroke();
      }
    }
  }
  // Raumnamen
  ctx.fillStyle = "#7a7a7a";
  ctx.textAlign = "center";
  for (const r of daten.raeume) {
    const cx = X((r.von[0] + r.bis[0] + 1) / 2), cy = Y((r.von[1] + r.bis[1] + 1) / 2);
    const maxB = (r.bis[0] - r.von[0] + 1) * m * 0.9;
    let g = Math.max(6, m * 0.55);
    ctx.font = g + "px " + schrift;
    while (ctx.measureText(r.name).width > maxB && g > 6) { g -= 1; ctx.font = g + "px " + schrift; }
    ctx.fillText(r.name, cx, r.id === "treppe" ? Y(r.von[1] + 0.7) : cy);
  }
  // Wände durch die Feldmitten
  ctx.lineCap = "square";
  for (let z = 0; z < T; z++) {
    for (let s = 0; s < B; s++) {
      const c = zeichen(s, z);
      if (!istWand(c)) continue;
      const cx = X(s + 0.5), cy = Y(z + 0.5);
      for (const [dx, dz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const n = zeichen(s + dx, z + dz);
        if (!(istWand(n) || istTuer(n))) continue;
        ctx.strokeStyle = "#2b2b2b";
        ctx.lineWidth = Math.max(2, m * 0.22);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + dx * m * 0.5, cy + dz * m * 0.5); ctx.stroke();
        if (c === "=") {
          ctx.strokeStyle = "#9fd0f0";
          ctx.lineWidth = Math.max(1, m * 0.08);
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + dx * m * 0.5, cy + dz * m * 0.5); ctx.stroke();
        }
      }
      if (c === "L") {
        ctx.strokeStyle = "#2b2b2b"; ctx.lineWidth = Math.max(1, m * 0.06);
        ctx.strokeRect(X(s) + m * 0.15, Y(z + 1) + m * 0.1, m * 1.7, m * 1.7);
        ctx.beginPath(); ctx.moveTo(X(s) + m * 0.15, Y(z + 1) + m * 0.1); ctx.lineTo(X(s) + m * 1.85, Y(z + 1) + m * 1.8);
        ctx.moveTo(X(s) + m * 1.85, Y(z + 1) + m * 0.1); ctx.lineTo(X(s) + m * 0.15, Y(z + 1) + m * 1.8); ctx.stroke();
      }
    }
  }
  // Ausgänge ins Freie
  ctx.font = "bold " + Math.max(6, Math.round(m * 0.42)) + "px " + schrift;
  ctx.textAlign = "center";
  for (let z = 0; z < T; z++) {
    for (let s = 0; s < B; s++) {
      if (zeichen(s, z) !== "A") continue;
      ctx.fillStyle = PLAN_GRUEN;
      ctx.fillRect(X(s) + m * 0.1, Y(z) + m * 0.1, m * 0.8, m * 0.8);
      ctx.fillStyle = "#ffffff";
      ctx.fillText("A", X(s + 0.5), Y(z + 0.55));
    }
  }
  // Treppen beschriften
  ctx.fillStyle = "#555555";
  for (const [c, text] of [["^", "hoch"], ["v", "runter"]]) {
    let sx = 0, sz = 0, n = 0;
    KARTE.forEach(function (zeile, z) { [...zeile].forEach(function (k, s) { if (k === c) { sx += s + 0.5; sz += z + 0.5; n++; } }); });
    if (n) {
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      const tb = ctx.measureText(text).width;
      ctx.fillRect(X(sx / n) - tb / 2 - 2, Y(sz / n) - m * 0.3, tb + 4, m * 0.6);
      ctx.fillStyle = "#333333";
      ctx.fillText(text, X(sx / n), Y(sz / n) + m * 0.1);
    }
  }
  // Fluchtwege
  for (const w of daten.fluchtwege) planPfeil(ctx, X(w[0]), Y(w[1]), X(w[2]), Y(w[3]), Math.max(2, m * 0.2));
  // Feuerlöscher (so wie sie gerade hängen) und Hausalarm
  for (const h of e.halter) {
    if (h.bestueckt) planSymbolLoescher(ctx, X(h.x + h.n[0] * 0.3), Y(h.z + h.n[1] * 0.3), m * 0.8);
  }
  const SEITEN_PLAN = { N: [0, -1], S: [0, 1], W: [-1, 0], O: [1, 0] };
  for (const d of daten.wanddinge) {
    if (d.art !== "alarm") continue;
    const [nx, nz] = SEITEN_PLAN[d.seite];
    planSymbolAlarm(ctx, X(d.x + 0.5 + nx * 0.55), Y(d.z + 0.5 + nz * 0.55), m * 0.8);
  }
  // Standort
  if (standort) {
    const x = X(standort[0]), y = Y(standort[1]);
    ctx.fillStyle = PLAN_ROT;
    ctx.beginPath(); ctx.arc(x, y, m * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(x, y, m * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.font = "bold " + Math.max(6, Math.round(m * 0.5)) + "px " + schrift;
    const text = "Sie befinden sich hier";
    const tb = ctx.measureText(text).width;
    const tx = Math.min(x + m * 0.6, ox + B * m - tb - 4), ty = y + m * 0.9;
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.fillRect(tx - 3, ty - m * 0.35, tb + 6, m * 0.7);
    ctx.fillStyle = PLAN_ROT;
    ctx.textAlign = "left";
    ctx.fillText(text, tx, ty);
  }

  // Legende
  const lx = ox + B * m + rand * 1.2, lb = breite - lx - rand;
  let ly = kopf + rand;
  const zeile = Math.max(8, Math.round(Math.min(hoehe * 0.03, lb / 14)));
  ctx.textAlign = "left";
  ctx.fillStyle = "#1f1f1f";
  passendSchreiben(ctx, "Zeichen", lx, ly + zeile * 0.5, lb, Math.round(zeile * 1.05), true);
  ly += zeile * 1.5;
  const eintraege = [
    ["pfeil", "Fluchtweg"],
    ["loescher", "Feuerlöscher"],
    ["alarm", "Hausalarm (Druckknopf)"],
    ["ausgang", "Ausgang ins Freie"],
    ["treppe", e.idx === 0 ? "Treppe" : "Treppe (Ausgang im EG)"],
    ["hier", "Sie befinden sich hier"],
  ];
  for (const [art, text] of eintraege) {
    const sx = lx + zeile * 0.7, sy = ly + zeile * 0.5;
    if (art === "pfeil") planPfeil(ctx, lx, sy, lx + zeile * 1.4, sy, Math.max(2, zeile * 0.25));
    if (art === "loescher") planSymbolLoescher(ctx, sx, sy, zeile * 1.2);
    if (art === "alarm") planSymbolAlarm(ctx, sx, sy, zeile * 1.2);
    if (art === "treppe") { ctx.strokeStyle = "#8a8a8a"; ctx.lineWidth = 1; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(lx, ly + i * zeile * 0.3); ctx.lineTo(lx + zeile * 1.4, ly + i * zeile * 0.3); ctx.stroke(); } }
    if (art === "hier") { ctx.fillStyle = PLAN_ROT; ctx.beginPath(); ctx.arc(sx, sy, zeile * 0.5, 0, Math.PI * 2); ctx.fill(); }
    if (art === "ausgang") { ctx.fillStyle = PLAN_GRUEN; ctx.fillRect(sx - zeile * 0.55, sy - zeile * 0.55, zeile * 1.1, zeile * 1.1); }
    ctx.fillStyle = "#1f1f1f";
    passendSchreiben(ctx, text, lx + zeile * 1.9, sy, lb - zeile * 1.9, zeile, false);
    ly += zeile * 1.6;
  }
  // Sammelstelle
  ly += zeile * 0.3;
  ctx.font = zeile + "px " + schrift;
  const sammelZeilen = umbrechen(ctx, FIRMA.sammelstelle, lb - zeile * 0.8).slice(0, 3);
  const sammelHoehe = zeile * (1.9 + sammelZeilen.length * 1.15);
  ctx.fillStyle = PLAN_GRUEN;
  ctx.fillRect(lx, ly, lb, sammelHoehe);
  ctx.fillStyle = "#ffffff";
  passendSchreiben(ctx, "Sammelstelle:", lx + zeile * 0.4, ly + zeile * 0.85, lb - zeile * 0.8, zeile, true);
  ctx.font = zeile + "px " + schrift;
  sammelZeilen.forEach(function (t, i) {
    ctx.fillText(t, lx + zeile * 0.4, ly + zeile * (2 + i * 1.15));
  });
  ly += sammelHoehe + zeile * 0.6;
  // Verhalten im Brandfall
  ctx.fillStyle = PLAN_ROT;
  ctx.fillRect(lx, ly, lb, zeile * 1.6);
  ctx.fillStyle = "#ffffff";
  passendSchreiben(ctx, "Verhalten im Brandfall", lx + zeile * 0.4, ly + zeile * 0.8, lb - zeile * 0.8, zeile, true);
  ly += zeile * 2.2;
  const regeln = [
    ["Ruhe bewahren", ""],
    ["Brand melden", "Notruf 112"],
    ["In Sicherheit bringen", "Gefährdete warnen, Türen schließen, keinen Aufzug benutzen, zur Sammelstelle"],
    ["Löschversuch", "nur ohne Gefahr für dich selbst"],
  ];
  for (const [titel, text] of regeln) {
    if (ly > hoehe - zeile) break;
    ctx.fillStyle = "#1f1f1f";
    passendSchreiben(ctx, titel, lx, ly, lb, zeile, true);
    ly += zeile * 1.2;
    if (text) {
      ctx.font = Math.round(zeile * 0.9) + "px " + schrift;
      for (const t of umbrechen(ctx, text, lb)) {
        if (ly > hoehe - zeile * 0.5) break;
        ctx.fillText(t, lx, ly);
        ly += zeile * 1.1;
      }
    }
    ly += zeile * 0.4;
  }
  ctx.restore();
}
