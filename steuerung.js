/* =====================================================================
   steuerung.js  –  TASTATUR, MAUS UND TOUCH
   =====================================================================
   Liefert dem Spiel das Objekt „eingabe“:
     vor, seit  → laufen (−1 bis 1)
     drehen     → mit den Pfeiltasten links/rechts drehen
     blickX/Y   → gesammelte Mausbewegung (wird im Spiel verbraucht)
     sprueht    → wird „Sprühen“ gerade gehalten?
   ===================================================================== */

"use strict";

const eingabe = { vor: 0, seit: 0, drehen: 0, blickX: 0, blickY: 0, sprueht: false, sprint: false };
const gedrueckteTasten = new Set();
let steuerkreuz = { x: 0, y: 0 };
let mausSprueht = false;
let tasteSprueht = false;
let knopfSprueht = false;
let istTouch = false;
let blickFinger = null;
let mausAbsichtlichFrei = false;   // true: das Spiel gibt die Maus selbst frei (Handy, Plan, Pause)

// Maus freigeben, ohne dass das Spiel deshalb pausiert
function gibMausFrei() {
  if (document.pointerLockElement && document.exitPointerLock) {
    mausAbsichtlichFrei = true;
    document.exitPointerLock();
  }
}

// Steuerungstabelle aus STEUERUNG (daten.js) bauen; spalten: "pc", "handy" oder beide
function baueSteuerungsTabelle(tabelle, spalten) {
  const kopf = document.createElement("tr");
  for (const titel of [TEXTE.spalteWas].concat(spalten.map(function (s) { return s === "pc" ? TEXTE.spaltePC : TEXTE.spalteHandy; }))) {
    const th = document.createElement("th");
    th.textContent = titel;
    kopf.appendChild(th);
  }
  const thead = document.createElement("thead");
  thead.appendChild(kopf);
  const tbody = document.createElement("tbody");
  for (const zeile of STEUERUNG) {
    const tr = document.createElement("tr");
    const was = document.createElement("td");
    was.textContent = zeile.was;
    tr.appendChild(was);
    for (const s of spalten) {
      const td = document.createElement("td");
      td.className = "taste";
      td.textContent = zeile[s];
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  tabelle.replaceChildren(thead, tbody);
}

function baueSteuerungsTabellen() {
  baueSteuerungsTabelle(element("steuerung-menue"), ["pc", "handy"]);
  const geraet = istTouch ? ["handy"] : ["pc"];
  baueSteuerungsTabelle(element("steuerung-einstieg"), geraet);
  baueSteuerungsTabelle(element("steuerung-pause"), geraet);
}

function aktualisiereEingabe() {
  const t = gedrueckteTasten;
  let vor = 0, seit = 0, drehen = 0;
  if (t.has("KeyW") || t.has("ArrowUp")) vor += 1;
  if (t.has("KeyS") || t.has("ArrowDown")) vor -= 1;
  if (t.has("KeyA")) seit -= 1;
  if (t.has("KeyD")) seit += 1;
  if (t.has("ArrowLeft")) drehen -= 1;
  if (t.has("ArrowRight")) drehen += 1;
  let sprint = t.has("ShiftLeft") || t.has("ShiftRight");
  if (vor === 0 && seit === 0) {
    vor = -steuerkreuz.y;
    seit = steuerkreuz.x;
    if (Math.hypot(steuerkreuz.x, steuerkreuz.y) > 0.95) sprint = true;   // Steuerkreuz ganz am Rand
  }
  eingabe.vor = vor;
  eingabe.seit = seit;
  eingabe.drehen = drehen;
  eingabe.sprint = sprint;
  eingabe.sprueht = mausSprueht || tasteSprueht || knopfSprueht;
}

function lasseAllesLos() {
  gedrueckteTasten.clear();
  mausSprueht = tasteSprueht = knopfSprueht = false;
  steuerkreuz = { x: 0, y: 0 };
  const knopf = element("steuerkreuz-knopf");
  if (knopf) knopf.style.transform = "";
}

function fangeMaus() {
  const feld = element("welt");
  if (istTouch || !laeuft || pausiert || telefon.offen || planIstOffen()) return;
  if (document.pointerLockElement === feld || !feld.requestPointerLock) return;
  try {
    const versprechen = feld.requestPointerLock();
    if (versprechen && versprechen.catch) versprechen.catch(function () {});
  } catch (e) { /* manche Browser erlauben es nicht */ }
}

function verbindeSteuerung() {
  istTouch = window.matchMedia("(pointer: coarse)").matches;
  document.body.classList.toggle("touch", istTouch);
  const feld = element("welt");

  // ----- Tastatur -----
  document.addEventListener("keydown", function (e) {
    if (!laeuft) return;
    if (planIstOffen()) {
      if ((e.code === "KeyE" || e.code === "Escape") && !e.repeat) { schliessePlan(); e.preventDefault(); }
      return;
    }
    if (handyTaste(e)) { e.preventDefault(); return; }
    if (!begonnen) return;
    if (pausiert) {
      // Kurz nach dem Öffnen nicht gleich wieder schließen (Esc löst manchmal beides aus)
      if ((e.code === "KeyP" || e.code === "Escape") && !e.repeat && performance.now() - pauseSeit > 400) setzePause(false);
      return;
    }
    if (e.code === "Escape" && !e.repeat) {
      setzePause(true);
      e.preventDefault();
      return;
    }
    const code = e.code;
    if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"].includes(code)) {
      gedrueckteTasten.add(code);
      e.preventDefault();
    } else if (code === "Space") {
      tasteSprueht = true;
      e.preventDefault();
    } else if (e.repeat) {
      return;
    } else if (code === "KeyE") {
      benutze();
    } else if (code === "KeyC" || code === "ControlLeft") {
      schalteDucken();
    } else if (code === "KeyH") {
      schalteHandy();
    } else if (code === "KeyQ") {
      stelleAb();
    } else if (code === "KeyP") {
      setzePause(true);
    }
  });
  document.addEventListener("keyup", function (e) {
    gedrueckteTasten.delete(e.code);
    if (e.code === "Space") tasteSprueht = false;
  });
  window.addEventListener("blur", lasseAllesLos);

  // ----- Maus (Pointer Lock: der Mauszeiger verschwindet, die Maus dreht den Blick) -----
  feld.addEventListener("click", fangeMaus);
  document.addEventListener("pointerlockchange", function () {
    if (document.pointerLockElement !== feld) {
      mausSprueht = false;
      // Maus wurde nicht vom Spiel freigegeben, sondern mit Esc (oder Fensterwechsel): Pause
      if (!mausAbsichtlichFrei && laeuft && begonnen && !pausiert && !telefon.offen && !planIstOffen()) setzePause(true);
      mausAbsichtlichFrei = false;
    }
    aktualisiereMausHinweis();
  });
  document.addEventListener("mousemove", function (e) {
    if (document.pointerLockElement === feld) {
      eingabe.blickX += e.movementX;
      eingabe.blickY += e.movementY;
    }
  });
  feld.addEventListener("mousedown", function (e) {
    if (e.button === 0 && document.pointerLockElement === feld) mausSprueht = true;
  });
  document.addEventListener("mouseup", function (e) {
    if (e.button === 0) mausSprueht = false;
  });

  // ----- Touch: rechts übers Bild wischen = umsehen -----
  feld.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "mouse" || blickFinger !== null) return;
    blickFinger = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { feld.setPointerCapture(e.pointerId); } catch (f) { /* egal */ }
  });
  feld.addEventListener("pointermove", function (e) {
    if (!blickFinger || e.pointerId !== blickFinger.id) return;
    eingabe.blickX += (e.clientX - blickFinger.x) * 1.6;
    eingabe.blickY += (e.clientY - blickFinger.y) * 1.6;
    blickFinger.x = e.clientX;
    blickFinger.y = e.clientY;
  });
  for (const ereignis of ["pointerup", "pointercancel"]) {
    feld.addEventListener(ereignis, function (e) {
      if (blickFinger && e.pointerId === blickFinger.id) blickFinger = null;
    });
  }

  // ----- Steuerkreuz -----
  const kreuz = element("steuerkreuz");
  const knopf = element("steuerkreuz-knopf");
  function setzeKreuz(e) {
    const r = kreuz.getBoundingClientRect();
    let x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const laenge = Math.hypot(x, y);
    if (laenge > 1) { x /= laenge; y /= laenge; }
    steuerkreuz = laenge < 0.18 ? { x: 0, y: 0 } : { x: x, y: y };
    knopf.style.transform = "translate(" + (x * 35) + "%, " + (y * 35) + "%)";
  }
  kreuz.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    try { kreuz.setPointerCapture(e.pointerId); } catch (f) { /* egal */ }
    setzeKreuz(e);
  });
  kreuz.addEventListener("pointermove", function (e) {
    if (kreuz.hasPointerCapture && kreuz.hasPointerCapture(e.pointerId)) setzeKreuz(e);
  });
  function loslassen() {
    steuerkreuz = { x: 0, y: 0 };
    knopf.style.transform = "";
  }
  kreuz.addEventListener("pointerup", loslassen);
  kreuz.addEventListener("pointercancel", loslassen);

  // ----- Knöpfe -----
  const spruehKnopf = element("knopf-spruehen");
  spruehKnopf.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    try { spruehKnopf.setPointerCapture(e.pointerId); } catch (f) { /* egal */ }
    knopfSprueht = true;
  });
  for (const ereignis of ["pointerup", "pointercancel", "lostpointercapture"]) {
    spruehKnopf.addEventListener(ereignis, function () { knopfSprueht = false; });
  }
  element("knopf-benutzen").addEventListener("click", benutze);
  element("knopf-ducken").addEventListener("click", schalteDucken);
  element("knopf-handy").addEventListener("click", schalteHandy);
  element("knopf-ablegen").addEventListener("click", stelleAb);
}

function aktualisiereMausHinweis() {
  const feld = element("welt");
  element("maus-hinweis").hidden = istTouch || !laeuft || pausiert || document.pointerLockElement === feld ||
    telefon.offen || planIstOffen() || !element("einstieg").hidden;
}
