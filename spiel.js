/* =====================================================================
   spiel.js  –  DER ABLAUF DES BÜRO-EINSATZES
   =====================================================================
   Etwa 60-mal pro Sekunde:
     1. Laufen und Umsehen (nicht durch Wände und Möbel)
     2. Kollegen, Türen, Feuer, Rauch und Sprühen weiterrechnen
     3. Gesundheit (Rauch, Hitze) und Ereignisse (Feuerwehr kommt …)
     4. Alles zeichnen
   Es gibt keine feste Reihenfolge: Was man tut, wird im „protokoll“
   gemerkt und am Ende ausgewertet.
   ===================================================================== */

"use strict";

let laeuft = false;
let begonnen = false;
let pausiert = false;
let zeit = 0;
let letzteZeit = 0;
let szenario = null;
let spieler = null;
let kollegen = [];
let protokoll = null;
let ereignisse = {};
let aktuellesZiel = null;
let meldungsUhr = null;
let untertitelUhr = null;
let hustenUm = 0;
let blitzBis = 0;
let grafikBereit = false;
let ausgewaehltesSzenario = null;   // für Tests: festes Szenario

function neuesProtokoll() {
  return {
    planGesehen: false, hausalarm: false, aufzug: false,
    notrufNummer: null, verbunden: false, antworten: {}, adresse: null, alarmiertUm: null,
    leitstelleBeendet: false, zuFruehAufgelegt: false,
    geloescht: null, geloeschtUm: null, deckel: false,
    spruehZeit: 0, glutZeit: 0, rueckenZeit: 0, arten: {}, wirkungen: {}, hinweise: {},
    dauerSpruehen: false, zuNah: false, zurueckGehaengt: false, loescherBenutzt: false,
    rauchZeit: 0, brandGesehen: false,
  };
}


// ---------------------------------------------------------------------
// 1. DATEN PRÜFEN (Tippfehler in daten.js oder karte.js verständlich melden)
// ---------------------------------------------------------------------
function pruefeDaten() {
  const fehler = [];
  const erlaubt = ["#", "=", ".", "D", "d", "R", "L", "v", "^", "A"];
  for (const e of ETAGEN) {
    const KARTE = e.karte, wo = "karte.js, " + e.name;
    const breite = KARTE[0].length;
    KARTE.forEach(function (zeile, z) {
      if (zeile.length !== breite) fehler.push(wo + ": Zeile " + (z + 1) + " der Karte ist " + zeile.length + " Zeichen lang, die erste " + breite + ".");
      [...zeile].forEach(function (c, s) {
        if (!erlaubt.includes(c)) fehler.push(wo + ": Unbekanntes Zeichen „" + c + "“ in Zeile " + (z + 1) + ", Spalte " + (s + 1) + ".");
      });
    });
    const feld = function (s, z) { return (KARTE[z] || "")[s] || ""; };
    for (const d of e.wanddinge.concat(e.loescherPlaetze.map(function (p) { return Object.assign({ art: "Löscherplatz" }, p); }))) {
      const c = feld(d.x, d.z);
      if (!["#", "=", "D", "d", "R", "L", "A"].includes(c)) fehler.push(wo + ": " + d.art + " bei x " + d.x + ", z " + d.z + " hängt nicht an einer Wand.");
      if (!["N", "S", "O", "W"].includes(d.seite)) fehler.push(wo + ": " + d.art + " bei x " + d.x + ", z " + d.z + ": seite muss N, S, O oder W sein.");
    }
    for (const art of e.loescherVorrat) if (!LOESCHER[art]) fehler.push(wo + ": Unbekannter Löscher „" + art + "“ in loescherVorrat.");
    if (e.loescherVorrat.length > e.loescherPlaetze.length) fehler.push(wo + ": Mehr Löscher im Vorrat als Plätze.");
    if (e.raeume.length > 8) fehler.push(wo + ": Höchstens 8 Räume sind möglich.");
  }
  const etagenIds = ETAGEN.map(function (e) { return e.id; });
  for (const sz of SZENARIEN) {
    const e = ETAGEN.find(function (et) { return et.id === sz.etage; });
    if (!e) { fehler.push("daten.js: Szenario „" + sz.id + "“: Etage „" + sz.etage + "“ gibt es nicht (" + etagenIds.join(", ") + ")."); continue; }
    if (!e.raeume.some(function (r) { return r.id === sz.raum; })) fehler.push("daten.js: Szenario „" + sz.id + "“: Raum „" + sz.raum + "“ gibt es im " + e.name + " nicht.");
    if (!WIRKUNG[sz.klasse]) fehler.push("daten.js: Szenario „" + sz.id + "“: Brandklasse „" + sz.klasse + "“ fehlt in WIRKUNG.");
    if (!STARTPLAETZE[sz.etage]) fehler.push("daten.js: Für die Etage „" + sz.etage + "“ fehlt ein Startplatz in STARTPLAETZE.");
  }
  for (const klasse of Object.keys(WIRKUNG)) {
    for (const art of Object.keys(LOESCHER)) {
      const e = WIRKUNG[klasse][art];
      if (!e || !["gut", "geht", "wirkungslos", "gefaehrlich"].includes(e.art)) fehler.push("daten.js: Bei WIRKUNG → " + klasse + " → " + art + " fehlt die Art (gut, geht, wirkungslos oder gefaehrlich).");
    }
  }
  for (const k of KOLLEGEN) {
    if (!Array.isArray(k.weg) || k.weg.length === 0) fehler.push("karte.js: Kollege " + k.name + " hat keinen Weg.");
    if (!etagenIds.includes(k.etage)) fehler.push("karte.js: Kollege " + k.name + ": unbekannte Etage „" + k.etage + "“.");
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
// 2. HILFEN FÜR KAMERA UND MELDUNGEN
// ---------------------------------------------------------------------
function augenPunkt() {
  return [spieler.x, spieler.augeY + spieler.wackeln, spieler.z];
}

function blickVektor() {
  const c = Math.cos(spieler.neigung);
  return [Math.sin(spieler.blick) * c, Math.sin(spieler.neigung), -Math.cos(spieler.blick) * c];
}

function duesenPunkt() {
  return m4punkt(m4kameraWelt(augenPunkt(), blickVektor()), 0.125, -0.235, -1.0);
}

function zeigeMeldung(text, art, dauer) {
  const m = element("meldung");
  m.textContent = text;
  m.className = "meldung " + (art || "info");
  m.hidden = false;
  clearTimeout(meldungsUhr);
  meldungsUhr = setTimeout(function () { m.hidden = true; }, dauer || 3500);
}

function zeigeUntertitel(text, dauer) {
  const u = element("untertitel-zeile");
  u.textContent = text;
  u.hidden = false;
  clearTimeout(untertitelUhr);
  untertitelUhr = setTimeout(function () { u.hidden = true; }, dauer || 5000);
}

function verletze(menge) {
  if (!laeuft) return;
  spieler.gesundheit -= menge;
  if (menge > 3) blitzBis = performance.now() + 350;
  if (spieler.gesundheit <= 0) {
    spieler.gesundheit = 0;
    beende("bewusstlos");
  }
}


// ---------------------------------------------------------------------
// 3. START UND BILDSCHIRME
// ---------------------------------------------------------------------
function zeigeBildschirm(id) {
  for (const b of document.querySelectorAll(".bildschirm")) b.hidden = (b.id !== id);
  document.body.classList.toggle("im-spiel", id === "spiel");
  const ueberschrift = element(id).querySelector("h1, h2");
  if (ueberschrift && id !== "spiel") ueberschrift.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function starteEinsatz() {
  if (!grafikBereit) return;
  if (!weltGebaut) baueWelt();
  szenario = ausgewaehltesSzenario || SZENARIEN[Math.floor(Math.random() * SZENARIEN.length)];
  setzeWeltZurueck(szenario);
  setzeBrandZurueck();
  setzeTelefonZurueck();
  stoppeAlleToene();
  const start = STARTPLAETZE[szenario.etage];
  setzeAktiveEtage(etageNachId(szenario.etage));
  spieler = {
    x: start.x, z: start.z, blick: start.blick * Math.PI / 180, neigung: -0.12,
    augeY: start.sitzt ? 1.2 : 1.65, sitzt: !!start.sitzt, geduckt: false, gesundheit: 100, loescher: null,
    schritt: 0, wackeln: 0, rauchDichte: 0,
  };
  kollegen = KOLLEGEN.map(function (d) {
    return { daten: d, name: d.name, etage: etageNachId(d.etage), x: d.x, z: d.z, blick: (d.blick || 0) * Math.PI / 180, sitzt: true,
      gewarnt: false, geht: false, draussen: false, wegpunkt: 0, schritt: 0, losUm: 0 };
  });
  element("blende").classList.remove("an");
  protokoll = neuesProtokoll();
  ereignisse = {};
  zeit = 0;
  aktuellesZiel = null;
  pausiert = false;
  begonnen = false;
  hustenUm = 0;
  lasseAllesLos();
  element("meldung").hidden = true;
  element("untertitel-zeile").hidden = true;
  element("plan-ansicht").hidden = true;
  element("pause").hidden = true;
  element("einstieg").hidden = false;
  zeigeBildschirm("spiel");
  laeuft = true;
  aktualisiereMausHinweis();
  letzteZeit = performance.now();
  requestAnimationFrame(schleife);
  element("einstieg-knopf").focus({ preventScroll: true });
}

function beginne() {
  bereiteTonVor();
  element("einstieg").hidden = true;
  begonnen = true;
  letzteZeit = performance.now();
  element("welt").focus({ preventScroll: true });
  fangeMaus();
  aktualisiereMausHinweis();
}

let pauseSeit = 0;

function setzePause(an) {
  if (!laeuft || !begonnen) return;
  pausiert = an;
  element("pause").hidden = !an;
  if (an) {
    pauseSeit = performance.now();
    stoppeSpruehStrahl();
    lasseAllesLos();
    gibMausFrei();
    element("weiter-button").focus({ preventScroll: true });
  } else {
    letzteZeit = performance.now();
    fangeMaus();
  }
  aktualisiereMausHinweis();
}

function brecheAb() {
  laeuft = false;
  stoppeAlleToene();
  setzeFeuerTon(0, 0);
  gibMausFrei();
  zeigeStartTexte();
  zeigeBildschirm("start");
}


// ---------------------------------------------------------------------
// 4. LAUFEN
// ---------------------------------------------------------------------
function bewegeSpieler(dt) {
  aktualisiereEingabe();
  const empfindlichkeit = 0.0026;
  spieler.blick += eingabe.blickX * empfindlichkeit + eingabe.drehen * 2.0 * dt;
  spieler.neigung = klemme(spieler.neigung - eingabe.blickY * empfindlichkeit, -1.25, 1.25);
  eingabe.blickX = 0;
  eingabe.blickY = 0;

  let vx = 0, vz = 0;
  if (eingabe.vor || eingabe.seit) {
    spieler.sitzt = false;
    const f = [Math.sin(spieler.blick), -Math.cos(spieler.blick)], r = [Math.cos(spieler.blick), Math.sin(spieler.blick)];
    let mx = f[0] * eingabe.vor + r[0] * eingabe.seit, mz = f[1] * eingabe.vor + r[1] * eingabe.seit;
    const l = Math.hypot(mx, mz);
    if (l > 1) { mx /= l; mz /= l; }
    spieler.sprintet = eingabe.sprint && !spieler.geduckt && eingabe.vor > 0;
    const tempo = spieler.geduckt ? SPIELWERTE.tempoGeduckt : (spieler.sprintet ? SPIELWERTE.tempoSprint : SPIELWERTE.tempo);
    vx = mx * tempo;
    vz = mz * tempo;
  } else {
    spieler.sprintet = false;
  }
  const R = 0.25;
  if (vx && platzFrei(spieler.x + vx * dt, spieler.z, R)) spieler.x += vx * dt;
  if (vz && platzFrei(spieler.x, spieler.z + vz * dt, R)) spieler.z += vz * dt;
  const bewegt = Math.hypot(vx, vz) > 0.1;
  if (bewegt) spieler.schritt += dt * (spieler.geduckt ? 5 : (spieler.sprintet ? 11 : 8));
  const zielY = spieler.sitzt ? 1.2 : (spieler.geduckt ? 1.0 : 1.65);
  spieler.augeY += (zielY - spieler.augeY) * Math.min(1, dt * 6);
  spieler.wackeln = bewegt ? Math.sin(spieler.schritt) * (spieler.sprintet ? 0.04 : 0.025) : spieler.wackeln * 0.85;

  // Ausgänge und Treppen (erst, wenn man ein Stück im Feld steht)
  const s = Math.floor(spieler.x), z = Math.floor(spieler.z);
  const c = zeichenAn(s, z);
  if (c === "A") beende("sammelstelle");
  else if (c === "v" && spieler.z - z > 0.2) wechsleEtage(-1);
  else if (c === "^" && spieler.z - z > 0.2) wechsleEtage(1);
}

// Über die Treppe auf eine andere Etage (kurze Überblendung)
function wechsleEtage(richtung) {
  const ziel = W.idx + richtung;
  if (ziel < 0 || ziel >= etagen.length) return;
  const ankunft = treppenAnkunft(ziel, richtung < 0 ? "^" : "v");
  if (!ankunft) return;
  stoppeSpruehStrahl();
  partikel = partikel.filter(function (p) { return p.art !== "spray"; });
  setzeAktiveEtage(ziel);
  spieler.x = ankunft.x;
  spieler.z = ankunft.z;
  spieler.blick = ankunft.blick;
  spieler.neigung = 0;
  const blende = element("blende");
  blende.classList.add("an");
  setTimeout(function () { blende.classList.remove("an"); }, 60);
  spieleTuer();
  zeigeMeldung(fuelle(MELDUNGEN.etage, { etage: W.name }), "info", 2500);
}

function schalteDucken() {
  if (!laeuft || pausiert || !begonnen) return;
  if (spieler.sitzt) spieler.sitzt = false;
  else spieler.geduckt = !spieler.geduckt;
}


// ---------------------------------------------------------------------
// 5. BENUTZEN (Taste E oder Knopf)
// ---------------------------------------------------------------------
function findeZiel() {
  const auge = augenPunkt(), vor = blickVektor();
  let bestes = null;
  function pruefe(x, y, z, reichweite, toleranz, daten) {
    const w = winkelZu(auge, vor, [x, y, z]);
    if (w.abstand > reichweite) return;
    if (w.winkel > Math.max(toleranz, Math.atan(0.3 / w.abstand))) return;
    if (bestes && w.winkel >= bestes.winkel) return;
    if (!sichtFrei(auge[0], auge[2], x, z)) return;
    daten.winkel = w.winkel;
    bestes = daten;
  }
  for (const h of halter) pruefe(h.x, 0.85, h.z, 2.0, 0.3, { art: "halter", h: h });
  for (const a of abgestellt) pruefe(a.x, 0.3, a.z, 2.0, 0.3, { art: "abgestellt", a: a });
  for (const t of tueren) pruefe(t.mitte[0], 1.1, t.mitte[1], 2.2, 0.4, { art: "tuer", t: t });
  for (const w of wandTeile) pruefe(w.x, w.y, w.z, 2.0, w.art === "aufzug" ? 0.5 : 0.3, { art: w.art, w: w });
  for (const k of kollegen) if (!k.draussen && !k.gewarnt && k.etage === W.idx) pruefe(k.x, k.sitzt ? 1.0 : 1.4, k.z, 2.6, 0.35, { art: "kollege", k: k });
  if (szenario.deckel && brand && !brand.aus && brand.etage === W.idx && !deckel.aufPfanne) pruefe(brand.x, brand.y, brand.z, 1.9, 0.35, { art: "deckel" });
  return bestes;
}

function zielText(z) {
  const taste = istTouch ? TEXTE.knopfBenutzen : "E";
  const l = spieler.loescher;
  switch (z.art) {
    case "halter":
      if (z.h.loescher) return l ? MELDUNGEN.haendeVoll : taste + ": " + LOESCHER[z.h.loescher.art].name + " nehmen";
      return l ? taste + ": Löscher an den Halter hängen" : "Leerer Halter";
    case "abgestellt": return l ? MELDUNGEN.haendeVoll : taste + ": " + LOESCHER[z.a.loescher.art].name + " aufheben";
    case "tuer": return taste + ": " + (z.t.art === "R" ? "Rauchschutztür " : "Tür ") + (z.t.offen ? "schließen" : "öffnen");
    case "alarm": return protokoll.hausalarm ? "Der Hausalarm läuft" : taste + ": Hausalarm auslösen";
    case "plan": return taste + ": Fluchtplan ansehen";
    case "aufzug": return taste + ": Aufzug rufen";
    case "kollege": return taste + ": " + z.k.name + " warnen („Feuer! Raus hier!“)";
    case "deckel": return taste + ": Deckel auf die Pfanne legen, Herd aus";
  }
  return "";
}

function benutze() {
  if (!laeuft || pausiert || !begonnen) return;
  if (planIstOffen()) { schliessePlan(); return; }
  const z = findeZiel();
  if (!z) return;
  const l = spieler.loescher;
  switch (z.art) {
    case "halter":
      if (z.h.loescher && !l) {
        spieler.loescher = z.h.loescher;
        z.h.loescher = null;
        spieler.sitzt = false;
        const info = LOESCHER[spieler.loescher.art];
        zeigeMeldung(fuelle(MELDUNGEN.nehmen, { loescher: info.name, klassen: info.klassen }), "info", 6000);
      } else if (z.h.loescher && l) {
        zeigeMeldung(MELDUNGEN.haendeVoll, "info");
      } else if (!z.h.loescher && l) {
        if (l.benutzt) {
          protokoll.zurueckGehaengt = true;
          zeigeMeldung(MELDUNGEN.zurueckGehaengt, "schlecht", 8000);
        } else {
          zeigeMeldung(MELDUNGEN.zurueckOk, "info");
        }
        stoppeSpruehStrahl();
        z.h.loescher = l;
        spieler.loescher = null;
      }
      break;
    case "abgestellt":
      if (l) { zeigeMeldung(MELDUNGEN.haendeVoll, "info"); break; }
      spieler.loescher = z.a.loescher;
      abgestellt.splice(abgestellt.indexOf(z.a), 1);
      zeigeMeldung(fuelle(MELDUNGEN.aufgehoben, { loescher: LOESCHER[spieler.loescher.art].name }), "info");
      break;
    case "tuer":
      schalteTuer(z.t);
      break;
    case "alarm":
      loeseHausalarmAus();
      break;
    case "plan":
      oeffnePlan(z.w.standort);
      break;
    case "aufzug":
      protokoll.aufzug = true;
      spieleKlick();
      zeigeMeldung(MELDUNGEN.aufzug, "gefahr", 8000);
      break;
    case "kollege":
      z.k.gewarnt = true;
      z.k.losUm = zeit + 1;
      zeigeUntertitel(fuelle(MELDUNGEN.gewarnt, { name: z.k.name }), 4000);
      break;
    case "deckel":
      if (brand.flammen < SPIELWERTE.deckelBis) {
        deckel.aufPfanne = true;
        deckel.x = brand.x; deckel.y = brand.y + 0.01; deckel.z = brand.z;
        protokoll.deckel = true;
        loescheBrand("deckel");
        zeigeMeldung(MELDUNGEN.deckel, "gut", 9000);
      } else {
        zeigeMeldung(MELDUNGEN.deckelZuGross, "gefahr");
        verletze(8);
      }
      break;
  }
}

function schalteTuer(t) {
  if (t.offen) {
    const probe = { winkel: t.zu, scharnier: t.scharnier };
    if (kastenTrifft(tuerKasten(probe), spieler.x, spieler.z, 0.3)) {
      zeigeMeldung(MELDUNGEN.inDerTuer, "info");
      return;
    }
    t.offen = false;
  } else {
    t.offen = true;
    t.leerSeit = 0;
  }
  spieleTuer();
}

function loeseHausalarmAus() {
  if (protokoll.hausalarm) {
    zeigeMeldung(MELDUNGEN.alarmLaeuft, "info");
    return;
  }
  protokoll.hausalarm = true;
  spieleKlick();
  starteHausalarm();
  zeigeMeldung(MELDUNGEN.alarm, "info", 9000);
  kollegen.forEach(function (k, i) {
    if (!k.gewarnt) { k.gewarnt = true; k.losUm = zeit + 1.5 + i * 0.8; }
  });
}

function stelleAb() {
  if (!laeuft || pausiert || !begonnen || !spieler.loescher) return;
  stoppeSpruehStrahl();
  const f = [Math.sin(spieler.blick), -Math.cos(spieler.blick)];
  let x = spieler.x + f[0] * 0.45, z = spieler.z + f[1] * 0.45;
  if (!platzFrei(x, z, 0.1)) { x = spieler.x; z = spieler.z; }
  abgestellt.push({ x: x, z: z, drehung: spieler.blick + 2.5, loescher: spieler.loescher });
  spieler.loescher = null;
  zeigeMeldung(MELDUNGEN.abgestellt, "info", 2500);
}

function oeffnePlan(standort) {
  protokoll.planGesehen = true;
  const c = element("plan-gross");
  zeichnePlan(c.getContext("2d"), c.width, c.height, standort, W);
  element("plan-ansicht").hidden = false;
  gibMausFrei();
  element("plan-zu").focus({ preventScroll: true });
  aktualisiereMausHinweis();
}

function schliessePlan() {
  element("plan-ansicht").hidden = true;
  element("welt").focus({ preventScroll: true });
  fangeMaus();
  aktualisiereMausHinweis();
}

function planIstOffen() {
  return !element("plan-ansicht").hidden;
}


// ---------------------------------------------------------------------
// 6. KOLLEGEN UND TÜREN
// ---------------------------------------------------------------------
function aktualisiereKollegen(dt) {
  for (const k of kollegen) {
    if (k.draussen) continue;
    if (k.gewarnt && !k.geht && zeit >= k.losUm) { k.geht = true; k.sitzt = false; }
    if (!k.geht) continue;
    const ziel = k.daten.weg[k.wegpunkt];
    const dx = ziel[0] - k.x, dz = ziel[1] - k.z, d = Math.hypot(dx, dz);
    if (d < 0.08) {
      k.wegpunkt++;
      if (k.wegpunkt >= k.daten.weg.length) k.draussen = true;
      continue;
    }
    const schritt = Math.min(d, 1.35 * dt);
    k.x += dx / d * schritt;
    k.z += dz / d * schritt;
    k.blick = Math.atan2(dx, -dz);
    k.schritt += dt * 7;
    for (const t of etagen[k.etage].tueren) {
      if (!t.offen && Math.hypot(t.mitte[0] - k.x, t.mitte[1] - k.z) < 1.1) {
        t.offen = true;
        t.leerSeit = 0;
        if (k.etage === W.idx) spieleTuer();
      }
    }
  }
}

function aktualisiereTueren(dt) {
  for (const e of etagen) {
    for (const t of e.tueren) {
      const ziel = t.offen ? t.auf : t.zu;
      const diff = ziel - t.winkel;
      t.winkel += Math.sign(diff) * Math.min(Math.abs(diff), 3.5 * dt);
      if (t.art === "R" && t.offen) {
        let jemandDa = e === W && Math.hypot(t.mitte[0] - spieler.x, t.mitte[1] - spieler.z) < 1.3;
        for (const k of kollegen) if (!k.draussen && k.geht && k.etage === e.idx && Math.hypot(t.mitte[0] - k.x, t.mitte[1] - k.z) < 1.3) jemandDa = true;
        t.leerSeit = jemandDa ? 0 : t.leerSeit + dt;
        if (t.leerSeit > 1.5) { t.offen = false; if (e === W) spieleTuer(); }
      }
    }
  }
}


// ---------------------------------------------------------------------
// 7. GESUNDHEIT UND EREIGNISSE
// ---------------------------------------------------------------------
function aktualisiereGesundheit(dt) {
  const auge = augenPunkt();
  const dichte = rauchAm(auge[0], auge[1], auge[2]);
  spieler.rauchDichte = dichte;
  let schaden = 0;
  if (dichte > 0.08) {
    schaden += (SPIELWERTE.rauchSchaden + SPIELWERTE.rauchSchadenDicht * dichte) * dt;
    protokoll.rauchZeit += dt;
    meldeEinmal("rauch", MELDUNGEN.imRauch, 9, "gefahr");
    if (zeit > hustenUm) { spieleHusten(); hustenUm = zeit + 1.3 + Math.random(); }
  }
  if (brand && !brand.aus) {
    const d = Math.hypot(spieler.x - brand.x, spieler.z - brand.z);
    if (d < 0.5 + brand.flammen / 100 * 0.7 && brand.flammen > 15) {
      schaden += SPIELWERTE.hitzeSchaden * dt;
      meldeEinmal("hitze", MELDUNGEN.hitze, 6, "gefahr");
    }
    if (brand.vollbrand && brand.etage === W.idx && zoneAn(spieler.x, spieler.z) === brand.zone) schaden += 25 * dt;
  }
  if (schaden > 0) verletze(schaden);
  else spieler.gesundheit = Math.min(100, spieler.gesundheit + SPIELWERTE.erholung * dt);
}

function pruefeEreignisse() {
  if (!brand && zeit >= SPIELWERTE.brandBeginn) starteBrand(szenario);
  if (brand && !brand.aus && !protokoll.brandGesehen) {
    const auge = augenPunkt();
    const w = winkelZu(auge, blickVektor(), [brand.x, brand.y + 0.3, brand.z]);
    if (w.winkel < 0.6 && w.abstand < 14 && sichtFrei(auge[0], auge[2], brand.x, brand.z)) protokoll.brandGesehen = true;
  }
  if (!ereignisse.riechen && zeit >= SPIELWERTE.riechenNach && !protokoll.brandGesehen) {
    ereignisse.riechen = true;
    zeigeMeldung(MELDUNGEN.riechen, "info", 6000);
  }
  if (!ereignisse.kollege && zeit >= SPIELWERTE.kollegeNach) {
    ereignisse.kollege = true;
    const k = kollegen[0];
    if (k && !k.gewarnt && !k.draussen && k.etage === W.idx) zeigeUntertitel(k.name + ": „" + szenario.kollegeSagt + "“", 6000);
  }
  const ankunft = protokoll.alarmiertUm !== null ? protokoll.alarmiertUm + SPIELWERTE.feuerwehrSekunden : SPIELWERTE.maxSekunden;
  if (!ereignisse.horn && zeit >= ankunft - 12) {
    ereignisse.horn = true;
    starteMartinshorn();
    zeigeMeldung(MELDUNGEN.feuerwehr, "info", 6000);
  }
  if (zeit >= ankunft) beende("feuerwehr");
}

function aktualisiereFeuerTon() {
  if (!brand || brand.aus) { setzeFeuerTon(0, 0); return; }
  const dx = brand.x - spieler.x, dz = brand.z - spieler.z, d = Math.hypot(dx, dz);
  let laut = klemme((brand.flammen + 10) / 70, 0, 1.2) * 0.55 / (1 + d * 0.35);
  if (brand.etage !== W.idx) laut *= 0.1;
  else if (zoneAn(spieler.x, spieler.z) !== brand.zone) laut *= 0.35;
  const rechts = [Math.cos(spieler.blick), Math.sin(spieler.blick)];
  setzeFeuerTon(laut, d > 0.01 ? (dx * rechts[0] + dz * rechts[1]) / d * 0.85 : 0);
}


// ---------------------------------------------------------------------
// 8. SPIELSCHLEIFE UND ZEICHNEN
// ---------------------------------------------------------------------
function schleife(jetzt) {
  if (!laeuft) return;
  const dt = Math.min(0.05, (jetzt - letzteZeit) / 1000);
  letzteZeit = jetzt;
  if (begonnen && !pausiert) {
    zeit += dt;
    bewegeSpieler(dt);
    if (laeuft) {
      aktualisiereKollegen(dt);
      aktualisiereTueren(dt);
      aktualisiereBrand(dt);
      spruehe(dt);
      if (spieler.loescher && spieler.loescher.benutzt) protokoll.loescherBenutzt = true;
      aktualisiereGesundheit(dt);
      aktualisiereTelefon();
      if (laeuft) pruefeEreignisse();
      aktualisiereFeuerTon();
      aktuellesZiel = findeZiel();
    }
  }
  if (!laeuft) return;
  zeichneSzene();
  aktualisiereAnzeige();
  requestAnimationFrame(schleife);
}

function zeichneSzene() {
  const feld = element("welt");
  const seitenverhaeltnis = passeGrafikGroesseAn(feld);
  const auge = augenPunkt(), vor = blickVektor();
  setzeKamera(auge, vor, seitenverhaeltnis);
  const zonenDaten = new Float32Array(32), unten = new Float32Array(8), dichte = new Float32Array(8);
  for (let i = 0; i < 8; i++) {
    if (i < zonen.length) {
      const q = zonen[i];
      zonenDaten.set([q.x0, q.z0, q.x1, q.z1], i * 4);
      unten[i] = q.rauch.unten;
      dichte[i] = q.rauch.dichte;
    } else {
      zonenDaten.set([-999, -999, -998, -998], i * 4);
      unten[i] = 99;
    }
  }
  const dunkel = spieler.gesundheit < 45 ? (45 - spieler.gesundheit) / 45 * 0.55 : 0;
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  setzeSzenenWerte({ feuer: feuerLicht(), auge: auge, zonen: zonenDaten, unten: unten, dichte: dichte, sicht: spieler.rauchDichte * 0.9, dunkel: dunkel });
  zeichneStatisch(W.netze);
  zeichneBeweglicheDinge(kollegen);
  zeichneEffekte(auge);
  // Der Löscher in der Hand (vor allem anderen, darum Tiefenpuffer leeren)
  const l = spieler.loescher;
  if (l) {
    gl.clear(gl.DEPTH_BUFFER_BIT);
    benutzeHaupt();
    const kw = m4kameraWelt(auge, vor);
    const licht = lichtFuer(spieler.x, spieler.z);
    zeichneLoescherModell(m4kette(kw, m4verschiebung(0.3, -0.95 + spieler.wackeln * 0.5, -0.62), m4gier(-0.3)), l.art, l.gesichert, licht);
    zeichneKasten(kw, 0.11, -0.25, -0.95, 0.14, -0.22, -0.55, FARBE.schwarz, licht);
    zeichneKasten(kw, 0.105, -0.255, -1.0, 0.145, -0.215, -0.95, [0.25, 0.25, 0.26], licht);
  }
}

function aktualisiereAnzeige() {
  const g = Math.max(0, spieler.gesundheit);
  const stand = element("gesundheit-stand");
  stand.style.width = g + "%";
  stand.style.background = g > 60 ? "#43a047" : g > 30 ? "#f9a825" : "#e53935";
  element("uhr").textContent = formatiereZeit(zeit);
  element("etage-anzeige").textContent = W.kurz;
  const l = spieler.loescher;
  element("loescher-anzeige").hidden = !l;
  element("knopf-ablegen").hidden = !l;
  if (l) {
    element("loescher-name").textContent = LOESCHER[l.art].name + (l.gesichert ? " – gesichert" : "");
    element("loescher-stand").style.width = Math.round(l.fuellung * 100) + "%";
    element("loescher-stand").style.background = LOESCHER[l.art].farbe;
  }
  const hinweis = element("aktion-hinweis");
  const text = aktuellesZiel && begonnen && !pausiert ? zielText(aktuellesZiel) : "";
  hinweis.textContent = text;
  hinweis.hidden = !text;
  element("rauch-schleier").style.opacity = Math.min(0.7, spieler.rauchDichte * 0.75).toFixed(2);
  element("schaden").style.opacity = performance.now() < blitzBis ? "0.55" : (g < 40 ? ((40 - g) / 40 * 0.5).toFixed(2) : "0");
  element("knopf-ducken").textContent = spieler.geduckt ? TEXTE.knopfAufstehen : TEXTE.knopfDucken;
}


// ---------------------------------------------------------------------
// 9. ENDE UND AUSWERTUNG
// ---------------------------------------------------------------------
function beende(grund) {
  if (!laeuft) return;
  laeuft = false;
  stoppeSpruehStrahl();
  stoppeAlleToene();
  setzeFeuerTon(0, 0);
  gibMausFrei();
  lasseAllesLos();
  telefon.offen = false;
  element("handy").hidden = true;
  element("plan-ansicht").hidden = true;
  zeigeAuswertung(grund);
}

function werteAus(grund) {
  const p = protokoll;
  const liste = [];
  function punkt(id, stufe, text) {
    if (stufe === null) return;
    const a = AUSWERTUNG[id];
    liste.push({ id: id, titel: a.titel, stufe: stufe, punkte: a.punkte * stufe, max: a.punkte, text: text });
  }
  const A = AUSWERTUNG;
  const gewarnt = alleGewarnt();
  punkt("warnen", gewarnt ? 1 : 0, gewarnt ? fuelle(A.warnen.gut, { wie: p.hausalarm ? "Hausalarm" : "persönlich" }) : A.warnen.schlecht);

  const nummerOk = p.verbunden && p.notrufNummer === NOTRUF.nummer;
  punkt("notruf", nummerOk ? 1 : (p.verbunden ? 0.5 : 0), nummerOk ? A.notruf.gut : (p.verbunden ? A.notruf.halb : A.notruf.schlecht));
  punkt("adresse", p.adresse === "richtig" ? 1 : 0, p.adresse === "richtig" ? A.adresse.gut : A.adresse.schlecht);

  let problem = "";
  if (!p.verbunden) problem = "Es gab kein Gespräch mit der Leitstelle.";
  else if (p.zuFruehAufgelegt) problem = NOTRUF.zuFrueh;
  else if (!p.leitstelleBeendet) problem = "Das Gespräch mit der Leitstelle war noch nicht zu Ende.";
  else if (Object.values(p.antworten).includes("falsch")) problem = "Mindestens eine Antwort stimmte nicht. Die Feuerwehr braucht ehrliche, genaue Angaben.";
  punkt("gespraech", problem ? (p.leitstelleBeendet ? 0.5 : 0) : 1, problem ? fuelle(A.gespraech.schlecht, { grund: problem }) : A.gespraech.gut);

  const gesprueht = p.spruehZeit > 0.3 || !!p.wirkungen.gefaehrlich;
  if (brand) {
    if (brand.aus) punkt("feuer", 1, A.feuer.gut);
    else if (brand.flammen > SPIELWERTE.zuGross && grund === "sammelstelle") punkt("feuer", 1, A.feuer.gutRaus);
    else if (!gesprueht && grund === "sammelstelle") punkt("feuer", 0.5, A.feuer.halb);
    else punkt("feuer", 0, A.feuer.schlecht);
  }
  if (gesprueht || p.deckel) {
    if (p.wirkungen.gefaehrlich) punkt("loescher", 0, fuelle(A.loescher.schlecht, { hinweis: p.hinweise.gefaehrlich }));
    else if (p.wirkungen.wirkungslos) punkt("loescher", 0, fuelle(A.loescher.schlecht, { hinweis: p.hinweise.wirkungslos }));
    else if (p.wirkungen.geht) punkt("loescher", 0.5, fuelle(A.loescher.halb, { hinweis: p.hinweise.geht }));
    else punkt("loescher", 1, A.loescher.gut);
  }
  if (p.spruehZeit > 0.3) {
    punkt("ruecken", p.rueckenZeit / p.spruehZeit >= 0.6 ? 1 : 0, p.rueckenZeit / p.spruehZeit >= 0.6 ? A.ruecken.gut : A.ruecken.schlecht);
  }
  punkt("rauch", p.rauchZeit < 3 ? 1 : 0, p.rauchZeit < 3 ? A.rauch.gut : fuelle(A.rauch.schlecht, { sekunden: Math.round(p.rauchZeit) }));
  if (p.spruehZeit > 0.3) {
    punkt("ziel", p.glutZeit / p.spruehZeit >= 0.5 ? 1 : 0, p.glutZeit / p.spruehZeit >= 0.5 ? A.ziel.gut : A.ziel.schlecht);
    punkt("stoss", p.dauerSpruehen ? 0 : 1, p.dauerSpruehen ? A.stoss.schlecht : A.stoss.gut);
    if (szenario.klasse === "Elektro" || szenario.klasse === "F") punkt("abstand", p.zuNah ? 0 : 1, p.zuNah ? A.abstand.schlecht : A.abstand.gut);
  }
  if (p.loescherBenutzt || p.zurueckGehaengt) punkt("aufhaengen", p.zurueckGehaengt ? 0 : 1, p.zurueckGehaengt ? A.aufhaengen.schlecht : A.aufhaengen.gut);
  if (brand && brand.zone >= 0) {
    const raumTueren = etagen[brand.etage].tueren.filter(function (t) { return t.zoneA === brand.zone || t.zoneB === brand.zone; });
    const alleZu = raumTueren.every(function (t) { return !t.offen; });
    punkt("tuer", alleZu ? 1 : 0, alleZu ? A.tuer.gut : fuelle(A.tuer.schlecht, { raum: brandRaum().name }));
  }
  punkt("aufzug", p.aufzug ? 0 : 1, p.aufzug ? A.aufzug.schlecht : A.aufzug.gut);
  punkt("sammelstelle", grund === "sammelstelle" ? 1 : 0, grund === "sammelstelle" ? fuelle(A.sammelstelle.gut, { sammelstelle: FIRMA.sammelstelle }) : A.sammelstelle.schlecht);

  const summe = liste.reduce(function (s, e) { return s + e.punkte; }, 0);
  const max = liste.reduce(function (s, e) { return s + e.max; }, 0);
  return { liste: liste, prozent: max ? Math.round(summe / max * 100) : 0 };
}

function zeigeAuswertung(grund) {
  const ergebnis = werteAus(grund);
  const titel = { sammelstelle: TEXTE.endeSammelstelle, bewusstlos: TEXTE.endeBewusstlos, feuerwehr: TEXTE.endeFeuerwehr }[grund] || TEXTE.endeAbgebrochen;
  const text = { bewusstlos: TEXTE.endeBewusstlosText, feuerwehr: TEXTE.endeFeuerwehrText }[grund] || "";
  element("ende-titel").textContent = titel;
  zeigeText("ende-text", text);
  const note = NOTEN.find(function (n) { return ergebnis.prozent >= n.ab; });
  element("ende-note").textContent = note ? note.titel : "";
  element("ende-ergebnis").textContent = fuelle(TEXTE.ergebnis, { prozent: ergebnis.prozent });
  element("ende-zeit").textContent = fuelle(TEXTE.endeZeit, { zeit: formatiereZeit(zeit) });
  const neu = speichereRekord(ergebnis.prozent);
  element("ende-rekord").textContent = neu ? TEXTE.neuerRekord : TEXTE.rekord + " " + ladeRekord() + " %";
  const ul = element("auswertung-liste");
  ul.replaceChildren();
  for (const e of ergebnis.liste) {
    const li = document.createElement("li");
    const art = e.stufe === 1 ? "gut" : e.stufe > 0 ? "halb" : "schlecht";
    li.className = "auswertung-punkt " + art;
    const kopf = document.createElement("div");
    kopf.className = "auswertung-kopf";
    const marke = document.createElement("span");
    marke.className = "marke";
    marke.textContent = art === "gut" ? TEXTE.richtig : art === "halb" ? TEXTE.teilweise : TEXTE.falsch;
    const name = document.createElement("strong");
    name.textContent = e.titel;
    const punkte = document.createElement("span");
    punkte.className = "punkte";
    punkte.textContent = (Math.round(e.punkte * 10) / 10) + " / " + e.max;
    kopf.append(marke, name, punkte);
    const p = document.createElement("p");
    p.textContent = e.text;
    li.append(kopf, p);
    ul.appendChild(li);
  }
  zeigeBildschirm("ende");
}

function zeigeText(id, text) {
  const e = element(id);
  e.textContent = text;
  e.hidden = !text;
}


// ---------------------------------------------------------------------
// 10. BEIM LADEN DER SEITE
// ---------------------------------------------------------------------
function zeigeStartTexte() {
  const rekord = ladeRekord();
  zeigeText("start-rekord", rekord === null ? "" : TEXTE.rekord + " " + rekord + " %");
}

function initialisiere() {
  document.title = TEXTE.titel;
  const texte = {
    "titel": TEXTE.titel, "untertitel": TEXTE.untertitel, "buero-titel": TEXTE.bueroTitel, "buero-text": TEXTE.bueroText,
    "start-button": TEXTE.bueroStart, "stadt-titel": TEXTE.stadtTitel, "stadt-text": TEXTE.stadtText, "stadt-link": TEXTE.stadtLink,
    "steuerung-titel": TEXTE.steuerungTitel, "pause-hinweis": TEXTE.pauseHinweis,
    "einstieg-titel": TEXTE.einstiegTitel, "einstieg-text": fuelle(TEXTE.einstiegText, { firma: FIRMA.name }),
    "einstieg-pc": TEXTE.einstiegPC, "einstieg-knopf": TEXTE.einstiegKnopf, "maus-hinweis": TEXTE.mausHinweis,
    "text-gesundheit": TEXTE.gesundheit, "pause-button": TEXTE.pause, "pause-titel": TEXTE.pause,
    "weiter-button": TEXTE.weiter, "abbrechen-button": TEXTE.abbrechen, "plan-zu": TEXTE.planZu,
    "knopf-benutzen": TEXTE.knopfBenutzen, "knopf-spruehen": TEXTE.knopfSpruehen, "knopf-ducken": TEXTE.knopfDucken,
    "knopf-handy": TEXTE.knopfHandy, "knopf-ablegen": TEXTE.knopfAblegen, "nochmal": TEXTE.nochmal, "zum-menue": TEXTE.zumMenue,
    "handy-anrufen": TEXTE.handyAnrufen, "handy-loeschen": TEXTE.handyLoeschen, "handy-auflegen": TEXTE.handyAuflegen, "handy-weg": TEXTE.handyWeg,
  };
  for (const [id, text] of Object.entries(texte)) element(id).textContent = text;
  for (const e of document.querySelectorAll(".steuerung-ueberschrift")) e.textContent = TEXTE.steuerungTitel;
  for (const e of document.querySelectorAll(".steuerung-tipp")) e.textContent = TEXTE.steuerungTipp;
  for (const zeile of CREDITS) {
    const li = document.createElement("li");
    li.textContent = zeile;
    element("credits-liste").appendChild(li);
  }
  zeigeStartTexte();
  zeigeTonKnopf();
  baueHandy();

  grafikBereit = starteGrafik(element("welt"));
  if (!grafikBereit) {
    zeigeText("kein-webgl", TEXTE.keinWebGL);
    element("start-button").disabled = true;
  }

  element("start-button").addEventListener("click", starteEinsatz);
  element("nochmal").addEventListener("click", starteEinsatz);
  element("zum-menue").addEventListener("click", function () { zeigeStartTexte(); zeigeBildschirm("start"); });
  element("einstieg-knopf").addEventListener("click", beginne);
  element("ton-button").addEventListener("click", schalteTon);
  element("pause-button").addEventListener("click", function () { setzePause(true); });
  element("weiter-button").addEventListener("click", function () { setzePause(false); });
  element("abbrechen-button").addEventListener("click", brecheAb);
  element("plan-zu").addEventListener("click", schliessePlan);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && laeuft && begonnen && !pausiert) setzePause(true);
  });
  verbindeSteuerung();
  baueSteuerungsTabellen();
  zeigeBildschirm("start");
}

const gefundeneFehler = pruefeDaten();
if (gefundeneFehler.length > 0) {
  zeigeFehler(gefundeneFehler);
} else {
  initialisiere();
}
