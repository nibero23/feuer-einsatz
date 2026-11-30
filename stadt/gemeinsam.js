/* =====================================================================
   gemeinsam.js  –  KLEINE HILFSFUNKTIONEN
   ===================================================================== */

"use strict";

// Holt ein Element aus der Seite über seine id
function element(id) {
  return document.getElementById(id);
}

// Zeigt einen Text an – oder versteckt das Element, wenn der Text leer ist
function zeigeText(id, text) {
  element(id).textContent = text || "";
  element(id).hidden = !text;
}

// Ersetzt {platzhalter} in einem Text, z. B. „Gelöscht: {brand}“
function fuelle(text, werte) {
  return text.replace(/\{(\w+)\}/g, function (ganz, name) {
    return name in werte ? werte[name] : ganz;
  });
}

// Macht aus 83.4 Sekunden „1:23“
function formatiereZeit(sekunden) {
  const ganz = Math.max(0, Math.ceil(sekunden));
  return Math.floor(ganz / 60) + ":" + String(ganz % 60).padStart(2, "0");
}

// Rekord im Browser speichern (mehr Punkte = besser). Gibt true bei neuem Rekord.
function ladeRekord() {
  try {
    const wert = Number(localStorage.getItem("fe-rekord"));
    return wert > 0 ? wert : null;
  } catch (fehler) {
    return null;
  }
}

function speichereRekord(punkte) {
  const alt = ladeRekord();
  if (alt !== null && punkte <= alt) return false;
  try {
    localStorage.setItem("fe-rekord", String(punkte));
  } catch (fehler) {
    // Speichern nicht erlaubt: dann gilt der Rekord nur bis zum Neuladen
  }
  return true;
}
