/* =====================================================================
   ton.js  –  ALLE TÖNE (im Browser erzeugt, keine Sounddateien)
   =====================================================================
   Web Audio erzeugt Töne aus Schwingungen und Rauschen:
   Knistern des Feuers (kommt hörbar aus seiner Richtung), Sprühen,
   Husten, Hausalarm, Handy-Tasten, Freizeichen, Martinshorn, Tür, Knall.
   ===================================================================== */

"use strict";

let tonAn = true;
try { tonAn = localStorage.getItem("fe-ton") !== "aus"; } catch (e) { /* egal */ }

let audio = null;
let hauptLautstaerke = null;
let rauschPuffer = null;
let knisterPuffer = null;
let feuerQuelle = null, feuerGain = null, feuerPan = null;
let spruehQuelle = null, spruehGain = null;
let alarmUhr = null, alarmGain = null;
let hornUhr = null, hornGain = null;

function bereiteTonVor() {
  if (!audio) {
    try {
      audio = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      return;
    }
    hauptLautstaerke = audio.createGain();
    hauptLautstaerke.gain.value = tonAn ? 1 : 0;
    hauptLautstaerke.connect(audio.destination);
  }
  if (audio.state === "suspended") audio.resume();
}

function holeRauschen() {
  if (!rauschPuffer) {
    rauschPuffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const d = rauschPuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return rauschPuffer;
}

// Knistern: leises Grollen und zufällige Knackser, als Schleife
function holeKnistern() {
  if (!knisterPuffer) {
    const laenge = audio.sampleRate * 3;
    knisterPuffer = audio.createBuffer(1, laenge, audio.sampleRate);
    const d = knisterPuffer.getChannelData(0);
    let braun = 0;
    for (let i = 0; i < laenge; i++) {
      braun = (braun + (Math.random() * 2 - 1) * 0.02) * 0.995;
      d[i] = braun * 2.2;
    }
    const knackser = 180;
    for (let k = 0; k < knackser; k++) {
      const start = Math.floor(Math.random() * (laenge - 2000));
      const staerke = 0.15 + Math.random() * (Math.random() < 0.1 ? 0.9 : 0.4);
      const dauer = 80 + Math.floor(Math.random() * 500);
      for (let i = 0; i < dauer; i++) d[start + i] += (Math.random() * 2 - 1) * staerke * Math.exp(-i / (dauer / 4));
    }
  }
  return knisterPuffer;
}

function ton(frequenz, start, dauer, lautstaerke, form) {
  const osz = audio.createOscillator();
  const g = audio.createGain();
  osz.type = form || "sine";
  osz.frequency.setValueAtTime(frequenz, start);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(lautstaerke, start + 0.01);
  g.gain.setValueAtTime(lautstaerke, start + Math.max(0.01, dauer - 0.04));
  g.gain.exponentialRampToValueAtTime(0.0001, start + dauer);
  osz.connect(g);
  g.connect(hauptLautstaerke);
  osz.start(start);
  osz.stop(start + dauer + 0.02);
}

function rauschStoss(start, dauer, lautstaerke, filterArt, frequenz, q) {
  const quelle = audio.createBufferSource();
  quelle.buffer = holeRauschen();
  const filter = audio.createBiquadFilter();
  filter.type = filterArt;
  filter.frequency.value = frequenz;
  filter.Q.value = q || 1;
  const g = audio.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(lautstaerke, start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dauer);
  quelle.connect(filter);
  filter.connect(g);
  g.connect(hauptLautstaerke);
  quelle.start(start, Math.random());
  quelle.stop(start + dauer + 0.05);
}

// ----- Feuer (Dauerton, Lautstärke und Richtung werden laufend gesetzt) -----
function setzeFeuerTon(lautstaerke, richtung) {
  if (!audio) return;
  if (!feuerQuelle) {
    feuerQuelle = audio.createBufferSource();
    feuerQuelle.buffer = holeKnistern();
    feuerQuelle.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 120;
    feuerGain = audio.createGain();
    feuerGain.gain.value = 0;
    feuerQuelle.connect(filter);
    filter.connect(feuerGain);
    if (audio.createStereoPanner) {
      feuerPan = audio.createStereoPanner();
      feuerGain.connect(feuerPan);
      feuerPan.connect(hauptLautstaerke);
    } else {
      feuerGain.connect(hauptLautstaerke);
    }
    feuerQuelle.start();
  }
  feuerGain.gain.setTargetAtTime(lautstaerke, audio.currentTime, 0.15);
  if (feuerPan) feuerPan.pan.setTargetAtTime(klemme(richtung, -1, 1), audio.currentTime, 0.1);
}

// ----- Sprühen -----
function starteSpruehen(art) {
  if (!audio || spruehQuelle) return;
  spruehQuelle = audio.createBufferSource();
  spruehQuelle.buffer = holeRauschen();
  spruehQuelle.loop = true;
  const filter = audio.createBiquadFilter();
  const einstellung = { schaum: ["lowpass", 1800, 0.18], co2: ["highpass", 900, 0.3], pulver: ["bandpass", 900, 0.22], fett: ["bandpass", 2200, 0.14] }[art] || ["bandpass", 1500, 0.2];
  filter.type = einstellung[0];
  filter.frequency.value = einstellung[1];
  spruehGain = audio.createGain();
  spruehGain.gain.setValueAtTime(0.0001, audio.currentTime);
  spruehGain.gain.exponentialRampToValueAtTime(einstellung[2], audio.currentTime + 0.08);
  spruehQuelle.connect(filter);
  filter.connect(spruehGain);
  spruehGain.connect(hauptLautstaerke);
  spruehQuelle.start();
}

function stoppeSpruehen() {
  if (!spruehQuelle) return;
  const quelle = spruehQuelle;
  spruehGain.gain.setTargetAtTime(0.0001, audio.currentTime, 0.04);
  quelle.stop(audio.currentTime + 0.25);
  spruehQuelle = null;
}

// ----- Kurze Töne -----
function spieleKnall() {
  if (!audio) return;
  const t = audio.currentTime;
  rauschStoss(t, 0.7, 0.9, "lowpass", 500);
  ton(60, t, 0.45, 0.4, "sine");
}

function spieleKlick() {
  if (!audio) return;
  const t = audio.currentTime;
  ton(2400, t, 0.03, 0.15, "square");
  ton(1600, t + 0.05, 0.03, 0.1, "square");
}

function spieleTuer() {
  if (!audio) return;
  rauschStoss(audio.currentTime, 0.25, 0.35, "lowpass", 260);
}

function spieleHusten() {
  if (!audio) return;
  const t = audio.currentTime;
  rauschStoss(t, 0.2, 0.35, "bandpass", 650, 1.5);
  rauschStoss(t + 0.28, 0.18, 0.28, "bandpass", 560, 1.5);
}

function spieleRichtig() {
  if (!audio) return;
  const t = audio.currentTime;
  ton(660, t, 0.12, 0.12, "triangle");
  ton(880, t + 0.12, 0.2, 0.12, "triangle");
}

// ----- Handy -----
const DTMF = { "1": [697, 1209], "2": [697, 1336], "3": [697, 1477], "4": [770, 1209], "5": [770, 1336], "6": [770, 1477],
  "7": [852, 1209], "8": [852, 1336], "9": [852, 1477], "*": [941, 1209], "0": [941, 1336], "#": [941, 1477] };
function spieleTaste(ziffer) {
  if (!audio || !DTMF[ziffer]) return;
  const t = audio.currentTime;
  ton(DTMF[ziffer][0], t, 0.14, 0.08);
  ton(DTMF[ziffer][1], t, 0.14, 0.08);
}

function spieleFreizeichen() {
  if (!audio) return;
  ton(425, audio.currentTime + 0.3, 1.0, 0.09);
}

function spieleAuflegen() {
  if (!audio) return;
  const t = audio.currentTime;
  for (let i = 0; i < 3; i++) ton(425, t + i * 0.32, 0.16, 0.08);
}

// ----- Hausalarm: fallender Ton, jede Sekunde neu -----
function starteHausalarm() {
  if (!audio || alarmUhr) return;
  alarmGain = audio.createGain();
  alarmGain.gain.value = 0.07;
  alarmGain.connect(hauptLautstaerke);
  const heulen = function () {
    const osz = audio.createOscillator();
    const t = audio.currentTime;
    osz.type = "sawtooth";
    osz.frequency.setValueAtTime(1200, t);
    osz.frequency.linearRampToValueAtTime(500, t + 0.95);
    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 2500;
    osz.connect(filter);
    filter.connect(alarmGain);
    osz.start(t);
    osz.stop(t + 1.0);
  };
  heulen();
  alarmUhr = setInterval(heulen, 1000);
}

function stoppeHausalarm() {
  if (alarmUhr) clearInterval(alarmUhr);
  alarmUhr = null;
  if (alarmGain) alarmGain.disconnect();
  alarmGain = null;
}

// ----- Martinshorn: zwei Töne im Wechsel, kommt näher -----
function starteMartinshorn() {
  if (!audio || hornUhr) return;
  hornGain = audio.createGain();
  hornGain.gain.setValueAtTime(0.0001, audio.currentTime);
  hornGain.gain.exponentialRampToValueAtTime(0.08, audio.currentTime + 9);
  hornGain.connect(hauptLautstaerke);
  let hoch = false;
  const tuten = function () {
    const osz = audio.createOscillator();
    const t = audio.currentTime;
    osz.type = "triangle";
    osz.frequency.setValueAtTime(hoch ? 587 : 440, t);
    osz.connect(hornGain);
    osz.start(t);
    osz.stop(t + 0.62);
    hoch = !hoch;
  };
  tuten();
  hornUhr = setInterval(tuten, 650);
}

function stoppeAlleToene() {
  stoppeSpruehen();
  stoppeHausalarm();
  if (hornUhr) clearInterval(hornUhr);
  hornUhr = null;
  if (hornGain) hornGain.disconnect();
  hornGain = null;
  if (feuerGain && audio) feuerGain.gain.setTargetAtTime(0, audio.currentTime, 0.05);
}

function schalteTon() {
  tonAn = !tonAn;
  try { localStorage.setItem("fe-ton", tonAn ? "an" : "aus"); } catch (e) { /* egal */ }
  if (hauptLautstaerke) hauptLautstaerke.gain.value = tonAn ? 1 : 0;
  zeigeTonKnopf();
}

function zeigeTonKnopf() {
  const knopf = element("ton-button");
  if (knopf) knopf.textContent = tonAn ? TEXTE.tonAus : TEXTE.tonAn;
}
