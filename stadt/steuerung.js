/* =====================================================================
   steuerung.js  –  TASTATUR, STEUERKREUZ UND KNÖPFE
   =====================================================================
   Liefert dem Spiel zwei Dinge:
     holeRichtung()  → wohin soll die Figur laufen? { x, y }
     spruehWunsch    → wird gerade „Sprühen“ gedrückt gehalten?
   und ruft interagiere() (nehmen/füllen) und zeigeTafel() auf.
   ===================================================================== */

"use strict";

const gedrueckt = new Set();        // gerade gedrückte Richtungstasten
let steuerkreuz = { x: 0, y: 0 };   // Richtung vom Steuerkreuz (Handy)
let spruehWunsch = false;

const TASTEN = {
  ArrowUp: "hoch", w: "hoch", W: "hoch",
  ArrowDown: "runter", s: "runter", S: "runter",
  ArrowLeft: "links", a: "links", A: "links",
  ArrowRight: "rechts", d: "rechts", D: "rechts",
};

function holeRichtung() {
  let x = 0, y = 0;
  if (gedrueckt.has("links")) x -= 1;
  if (gedrueckt.has("rechts")) x += 1;
  if (gedrueckt.has("hoch")) y -= 1;
  if (gedrueckt.has("runter")) y += 1;
  if (x === 0 && y === 0) { x = steuerkreuz.x; y = steuerkreuz.y; }
  const laenge = Math.hypot(x, y);
  return laenge > 1 ? { x: x / laenge, y: y / laenge } : { x: x, y: y };
}

function verbindeSteuerung() {
  // ----- Tastatur -----
  document.addEventListener("keydown", function (e) {
    if (!laeuft || element("tafel").open) return;
    if (TASTEN[e.key]) {
      gedrueckt.add(TASTEN[e.key]);
      e.preventDefault();
    } else if (e.key === " ") {
      spruehWunsch = true;
      e.preventDefault();
    } else if ((e.key === "e" || e.key === "E") && !e.repeat) {
      interagiere();
    } else if ((e.key === "t" || e.key === "T") && !e.repeat) {
      zeigeTafel();
    }
  });
  document.addEventListener("keyup", function (e) {
    if (TASTEN[e.key]) gedrueckt.delete(TASTEN[e.key]);
    if (e.key === " ") spruehWunsch = false;
  });
  // Fenster verliert den Fokus: alles loslassen
  window.addEventListener("blur", function () {
    gedrueckt.clear();
    spruehWunsch = false;
    steuerkreuz = { x: 0, y: 0 };
  });

  // ----- Steuerkreuz (Finger oder Maus) -----
  const kreuz = element("steuerkreuz");
  const knopf = element("steuerkreuz-knopf");
  function setzeKreuz(e) {
    const r = kreuz.getBoundingClientRect();
    let x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const laenge = Math.hypot(x, y);
    if (laenge > 1) { x /= laenge; y /= laenge; }
    steuerkreuz = laenge < 0.2 ? { x: 0, y: 0 } : { x: x, y: y };   // kleine Bewegungen ignorieren
    knopf.style.transform = "translate(" + (x * 35) + "%, " + (y * 35) + "%)";
  }
  kreuz.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    kreuz.setPointerCapture(e.pointerId);
    setzeKreuz(e);
  });
  kreuz.addEventListener("pointermove", function (e) {
    if (kreuz.hasPointerCapture(e.pointerId)) setzeKreuz(e);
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
    spruehKnopf.setPointerCapture(e.pointerId);
    spruehWunsch = true;
  });
  for (const ereignis of ["pointerup", "pointercancel", "lostpointercapture"]) {
    spruehKnopf.addEventListener(ereignis, function () { spruehWunsch = false; });
  }
  element("knopf-nehmen").addEventListener("click", interagiere);
}
