/* =====================================================================
   ton.js  –  DIE TÖNE DES SPIELS
   =====================================================================
   Alle Töne werden direkt im Browser erzeugt (Web Audio API).
   Es gibt also keine Sounddateien und keine fremden Aufnahmen.

   1. Gelöscht:   heller, aufsteigender Doppelton
   2. Falsch:     tiefer, absteigender Doppelton
   3. Knall:      kurzes Rauschen mit Wumms (gefährlicher Löscher)
   4. Sprühen:    Rauschen, solange gesprüht wird
   ===================================================================== */

"use strict";

let tonAn = true;
let audio = null;
let spruehen = null;
let rauschPuffer = null;

try {
  tonAn = localStorage.getItem("fe-ton") !== "aus";
} catch (fehler) {
  // Speichern im Browser nicht erlaubt: Ton bleibt an
}

// Macht die Tonanlage bereit (false = kein Ton gewünscht oder möglich)
function bereiteTonVor() {
  if (!tonAn) return false;
  const AudioKlasse = window.AudioContext || window.webkitAudioContext;
  if (!AudioKlasse) return false;
  if (audio === null) audio = new AudioKlasse();
  audio.resume();
  return true;
}

// Eine Sekunde Rauschen (Zufallswerte), wird nur einmal erzeugt
function holeRauschen() {
  if (rauschPuffer === null) {
    rauschPuffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const werte = rauschPuffer.getChannelData(0);
    for (let i = 0; i < werte.length; i++) werte[i] = Math.random() * 2 - 1;
  }
  return rauschPuffer;
}

// Ein kurzer Ton, der weich ausklingt
function spieleEinzelton(frequenz, start, dauer, welle, laut) {
  const generator = audio.createOscillator();
  generator.type = welle;
  generator.frequency.value = frequenz;
  const lautstaerke = audio.createGain();
  lautstaerke.gain.setValueAtTime(0, start);
  lautstaerke.gain.linearRampToValueAtTime(laut, start + 0.01);
  lautstaerke.gain.exponentialRampToValueAtTime(0.0001, start + dauer);
  generator.connect(lautstaerke);
  lautstaerke.connect(audio.destination);
  generator.start(start);
  generator.stop(start + dauer + 0.02);
}

function spieleRichtig() {
  if (!bereiteTonVor()) return;
  const jetzt = audio.currentTime;
  spieleEinzelton(880, jetzt, 0.18, "sine", 0.22);
  spieleEinzelton(1320, jetzt + 0.12, 0.35, "sine", 0.22);
}

function spieleFalsch() {
  if (!bereiteTonVor()) return;
  const jetzt = audio.currentTime;
  spieleEinzelton(330, jetzt, 0.22, "triangle", 0.28);
  spieleEinzelton(233, jetzt + 0.18, 0.45, "triangle", 0.28);
}

// Knall: tiefes Rauschen, das schnell abklingt, dazu ein tiefer Ton
function spieleKnall() {
  if (!bereiteTonVor()) return;
  const jetzt = audio.currentTime;
  const quelle = audio.createBufferSource();
  quelle.buffer = holeRauschen();
  const filter = audio.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1200, jetzt);
  filter.frequency.exponentialRampToValueAtTime(150, jetzt + 0.6);
  const lautstaerke = audio.createGain();
  lautstaerke.gain.setValueAtTime(0.5, jetzt);
  lautstaerke.gain.exponentialRampToValueAtTime(0.001, jetzt + 0.7);
  quelle.connect(filter);
  filter.connect(lautstaerke);
  lautstaerke.connect(audio.destination);
  quelle.start(jetzt);
  quelle.stop(jetzt + 0.75);
  spieleEinzelton(70, jetzt, 0.5, "sine", 0.4);
}

// Sprühgeräusch an und aus
function starteSpruehen() {
  if (spruehen !== null || !bereiteTonVor()) return;
  const quelle = audio.createBufferSource();
  quelle.buffer = holeRauschen();
  quelle.loop = true;
  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1800;
  filter.Q.value = 0.7;
  const lautstaerke = audio.createGain();
  const jetzt = audio.currentTime;
  lautstaerke.gain.setValueAtTime(0, jetzt);
  lautstaerke.gain.linearRampToValueAtTime(0.1, jetzt + 0.05);
  quelle.connect(filter);
  filter.connect(lautstaerke);
  lautstaerke.connect(audio.destination);
  quelle.start();
  spruehen = { quelle: quelle, lautstaerke: lautstaerke };
}

function stoppeSpruehen() {
  if (spruehen === null) return;
  const jetzt = audio.currentTime;
  spruehen.lautstaerke.gain.cancelScheduledValues(jetzt);
  spruehen.lautstaerke.gain.setValueAtTime(spruehen.lautstaerke.gain.value, jetzt);
  spruehen.lautstaerke.gain.linearRampToValueAtTime(0, jetzt + 0.08);
  spruehen.quelle.stop(jetzt + 0.1);
  spruehen = null;
}

// Knopf „Ton aus“ / „Ton an“
function schalteTon() {
  tonAn = !tonAn;
  try {
    localStorage.setItem("fe-ton", tonAn ? "an" : "aus");
  } catch (fehler) {
    // nicht schlimm
  }
  if (!tonAn) stoppeSpruehen();
  zeigeTonKnopf();
}

function zeigeTonKnopf() {
  element("ton-button").textContent = tonAn ? TEXTE.tonAus : TEXTE.tonAn;
}
