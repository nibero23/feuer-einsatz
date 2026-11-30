/* =====================================================================
   hilfen.js  –  KLEINE WERKZEUGE, DIE MEHRERE DATEIEN BRAUCHEN
   ===================================================================== */

"use strict";

function element(id) {
  return document.getElementById(id);
}

// Ersetzt {platzhalter} in einem Text, z. B. fuelle("Hallo {name}", { name: "Jana" })
function fuelle(text, werte) {
  return text.replace(/\{(\w+)\}/g, function (ganz, name) {
    return name in werte ? werte[name] : ganz;
  });
}

// 75 Sekunden → "1:15"
function formatiereZeit(sekunden) {
  const s = Math.max(0, Math.floor(sekunden));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

function klemme(wert, min, max) {
  return Math.min(max, Math.max(min, wert));
}

// Gibt eine neu gemischte Kopie einer Liste zurück
function mische(liste) {
  const a = liste.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

// Persönlicher Rekord (in Prozent) auf diesem Gerät
function ladeRekord() {
  try {
    const wert = localStorage.getItem("fe-buero-rekord");
    return wert === null ? null : Number(wert);
  } catch (e) {
    return null;
  }
}

function speichereRekord(prozent) {
  const alt = ladeRekord();
  if (alt !== null && alt >= prozent) return false;
  try { localStorage.setItem("fe-buero-rekord", String(prozent)); } catch (e) { /* privat-Modus */ }
  return true;
}
