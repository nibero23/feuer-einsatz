/* =====================================================================
   grafik.js  –  3D-GRAFIK MIT WEBGL (ohne Bibliothek)
   =====================================================================
   WebGL zeichnet Dreiecke direkt mit der Grafikkarte. Alles im Spiel
   besteht aus Quadern, Vierecken und Zylindern:
   - Das Gebäude (Wände, Böden, Möbel) wird einmal am Anfang gebaut
     („statische Netze“). Das Licht der Deckenlampen wird dabei schon in
     die Farben eingerechnet („gebacken“), das spart Rechenzeit.
   - Bewegliche Dinge (Türen, Feuerlöscher, Kollegen) werden jedes Bild
     aus einem Einheits-Quader oder -Zylinder gezeichnet.
   - Feuer, Rauch und Löschmittel sind „Partikel“: kleine Bildchen, die
     immer zur Kamera zeigen.
   - Alle Texturen (Teppich, Holz, Schilder …) werden mit Code gemalt.
   ===================================================================== */

"use strict";

let gl = null;
let progHaupt = null;
let progPartikel = null;
const PH = {};                 // Orte der Variablen im Haupt-Shader
const PP = {};                 // … im Partikel-Shader
const TEX = {};                // alle Texturen nach Namen

let bauDaten = {};             // Material → Zahlen der Eckpunkte
let netzQuader = null;
let netzZylinder = null;
let partikelVbo = null;
const PARTIKEL_MAX = 2400;
const partikelPuffer = new Float32Array(9 * 6 * PARTIKEL_MAX);
let ansichtsMatrix = null;
let projektionsMatrix = null;
let kamRechts = [1, 0, 0];
let kamOben = [0, 1, 0];

// Materialien, die selbst leuchten (kein Licht einrechnen)
const MATERIALIEN = {
  lampe:          { tex: "weiss", leuchtet: true },
  led:            { tex: "weiss", leuchtet: true },
  fenster:        { tex: "fenster", leuchtet: true },
  bildschirm:     { tex: "bildschirm", leuchtet: true },
  ausgang_gerade: { tex: "ausgang_gerade", leuchtet: true },
  ausgang_links:  { tex: "ausgang_links", leuchtet: true },
  ausgang_rechts: { tex: "ausgang_rechts", leuchtet: true },
};
function materialInfo(name) {
  return MATERIALIEN[name] || { tex: name, leuchtet: false };
}


// ---------------------------------------------------------------------
// 1. SHADER (kleine Programme, die auf der Grafikkarte laufen)
// ---------------------------------------------------------------------
const HAUPT_VS = `
attribute vec3 aPos;
attribute vec3 aNormal;
attribute vec2 aUv;
attribute vec3 aFarbe;
uniform mat4 uProj;
uniform mat4 uAnsicht;
uniform mat4 uModell;
varying vec3 vWelt;
varying vec3 vNormal;
varying vec2 vUv;
varying vec3 vFarbe;
void main() {
  vec4 w = uModell * vec4(aPos, 1.0);
  vWelt = w.xyz;
  vNormal = (uModell * vec4(aNormal, 0.0)).xyz;
  vUv = aUv;
  vFarbe = aFarbe;
  gl_Position = uProj * uAnsicht * w;
}`;

const HAUPT_FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uTex;
uniform vec3 uTint;
uniform float uLeuchtet;
uniform float uGebacken;
uniform vec3 uObjLicht;
uniform vec4 uFeuer;
uniform vec3 uAuge;
uniform vec4 uZonen[8];
uniform float uRauchUnten[8];
uniform float uRauchDichte[8];
uniform float uSichtRauch;
uniform float uDunkel;
varying vec3 vWelt;
varying vec3 vNormal;
varying vec2 vUv;
varying vec3 vFarbe;
void main() {
  vec4 tex = texture2D(uTex, vUv);
  if (tex.a < 0.4) discard;
  vec3 basis = tex.rgb * vFarbe * uTint;
  vec3 n = normalize(vNormal);
  vec3 licht = uObjLicht * (0.72 + 0.28 * max(n.y, 0.0) + 0.08 * abs(n.x));
  if (uGebacken > 0.5) licht = vec3(1.0);
  vec3 zf = uFeuer.xyz - vWelt;
  float d2 = max(dot(zf, zf), 0.0001);
  float lam = max(dot(n, zf * inversesqrt(d2)), 0.0) * 0.75 + 0.25;
  licht += vec3(1.0, 0.52, 0.2) * uFeuer.w * lam / (1.0 + d2 * 0.9);
  vec3 farbe = basis * licht;
  if (uLeuchtet > 0.5) farbe = basis;
  for (int i = 0; i < 8; i++) {
    vec4 z = uZonen[i];
    if (vWelt.x >= z.x && vWelt.x <= z.z && vWelt.z >= z.y && vWelt.z <= z.w) {
      float s = clamp((vWelt.y - uRauchUnten[i] + 0.15) * 1.2, 0.0, 0.9) * uRauchDichte[i];
      farbe = mix(farbe, vec3(0.2, 0.2, 0.21), s);
    }
  }
  float nebel = 1.0 - exp(-length(vWelt - uAuge) * uSichtRauch * 1.6);
  farbe = mix(farbe, vec3(0.27, 0.27, 0.28), nebel);
  farbe *= 1.0 - uDunkel;
  gl_FragColor = vec4(farbe, 1.0);
}`;

const PARTIKEL_VS = `
attribute vec3 aPos;
attribute vec2 aUv;
attribute vec4 aFarbe;
uniform mat4 uProj;
uniform mat4 uAnsicht;
varying vec2 vUv;
varying vec4 vFarbe;
void main() {
  vUv = aUv;
  vFarbe = aFarbe;
  gl_Position = uProj * uAnsicht * vec4(aPos, 1.0);
}`;

const PARTIKEL_FS = `
precision mediump float;
uniform sampler2D uTex;
uniform float uAdditiv;
uniform float uDunkel;
varying vec2 vUv;
varying vec4 vFarbe;
void main() {
  vec4 t = texture2D(uTex, vUv);
  float a = t.a * vFarbe.a;
  vec3 f = vFarbe.rgb * t.rgb * (1.0 - uDunkel);
  if (uAdditiv > 0.5) gl_FragColor = vec4(f * a, 1.0);
  else gl_FragColor = vec4(f, a);
}`;

function baueProgramm(vsText, fsText, attribute) {
  function shader(art, text) {
    const s = gl.createShader(art);
    gl.shaderSource(s, text);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("Shader: " + gl.getShaderInfoLog(s));
    return s;
  }
  const p = gl.createProgram();
  gl.attachShader(p, shader(gl.VERTEX_SHADER, vsText));
  gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fsText));
  for (const [name, ort] of Object.entries(attribute)) gl.bindAttribLocation(p, ort, name);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("Programm: " + gl.getProgramInfoLog(p));
  return p;
}


// ---------------------------------------------------------------------
// 2. MATRIZEN (4 × 4, spaltenweise wie WebGL sie erwartet)
// ---------------------------------------------------------------------
function m4() {
  return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
}
function m4mal(a, b) {
  const o = new Float32Array(16);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k];
      o[i * 4 + j] = s;
    }
  }
  return o;
}
function m4kette() {
  let m = arguments[0];
  for (let i = 1; i < arguments.length; i++) m = m4mal(m, arguments[i]);
  return m;
}
function m4verschiebung(x, y, z) {
  const m = m4(); m[12] = x; m[13] = y; m[14] = z; return m;
}
function m4skalierung(x, y, z) {
  const m = m4(); m[0] = x; m[5] = y; m[10] = z; return m;
}
// Drehung um die senkrechte Achse: lokal „vorn“ (−z) zeigt danach nach (sin r, 0, −cos r)
function m4gier(r) {
  const c = Math.cos(r), s = Math.sin(r);
  return new Float32Array([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1]);
}
// Drehung um die x-Achse (zum Kippen, z. B. Beine beim Gehen)
function m4kippX(a) {
  const c = Math.cos(a), s = Math.sin(a);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
}
function m4perspektive(fov, seitenverhaeltnis, nah, fern) {
  const f = 1 / Math.tan(fov / 2), nf = 1 / (nah - fern);
  return new Float32Array([f / seitenverhaeltnis, 0, 0, 0, 0, f, 0, 0, 0, 0, (fern + nah) * nf, -1, 0, 0, 2 * fern * nah * nf, 0]);
}
// Kamera bei „auge“, die in Richtung „vor“ schaut
function m4blick(auge, vor) {
  const z = [-vor[0], -vor[1], -vor[2]];
  let x = [z[2], 0, -z[0]];
  const lx = Math.hypot(x[0], x[2]) || 1;
  x = [x[0] / lx, 0, x[2] / lx];
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return new Float32Array([
    x[0], y[0], z[0], 0,
    x[1], y[1], z[1], 0,
    x[2], y[2], z[2], 0,
    -(x[0] * auge[0] + x[1] * auge[1] + x[2] * auge[2]),
    -(y[0] * auge[0] + y[1] * auge[1] + y[2] * auge[2]),
    -(z[0] * auge[0] + z[1] * auge[1] + z[2] * auge[2]), 1,
  ]);
}
// Wandelt Kamera-Koordinaten (x rechts, y oben, −z vorn) in Weltkoordinaten
function m4kameraWelt(auge, vor) {
  return new Float32Array([
    kamRechts[0], kamRechts[1], kamRechts[2], 0,
    kamOben[0], kamOben[1], kamOben[2], 0,
    -vor[0], -vor[1], -vor[2], 0,
    auge[0], auge[1], auge[2], 1,
  ]);
}
function m4punkt(m, x, y, z) {
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
  ];
}


// ---------------------------------------------------------------------
// 3. TEXTUREN – alle mit Code gemalt (Canvas)
// ---------------------------------------------------------------------
function zufallMitSaat(saat) {
  let s = saat >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function neueLeinwand(b, h) {
  const c = document.createElement("canvas");
  c.width = b;
  c.height = h;
  return c;
}

let anisotropie = null;
function texturAus(name, leinwand, wiederholen) {
  const t = TEX[name] || gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, leinwand);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const art = wiederholen === false ? gl.CLAMP_TO_EDGE : gl.REPEAT;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, art);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, art);
  if (anisotropie) gl.texParameterf(gl.TEXTURE_2D, anisotropie.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  TEX[name] = t;
}

// Viele kleine Pünktchen in zufälligen Farben
function sprenkel(ctx, b, h, anzahl, farben, zufall, groesse) {
  for (let i = 0; i < anzahl; i++) {
    ctx.fillStyle = farben[Math.floor(zufall() * farben.length)];
    const g = groesse || 1;
    ctx.fillRect(Math.floor(zufall() * b), Math.floor(zufall() * h), g, g);
  }
}

function male(name, b, h, malen, wiederholen) {
  const c = neueLeinwand(b, h);
  const ctx = c.getContext("2d");
  malen(ctx, b, h, zufallMitSaat(name.length * 977 + b));
  texturAus(name, c, wiederholen);
}

function rundesRechteckPfad(ctx, x, y, b, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + b, y, x + b, y + h, r);
  ctx.arcTo(x + b, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + b, y, r);
  ctx.closePath();
}

function macheTexturen() {
  male("weiss", 64, 64, function (ctx, b, h, z) {
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, b, h);
    sprenkel(ctx, b, h, 500, ["rgba(0,0,0,0.035)", "rgba(0,0,0,0.02)"], z);
  });
  male("stoff", 128, 128, function (ctx, b, h, z) {
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, b, h);
    sprenkel(ctx, b, h, 6000, ["rgba(0,0,0,0.10)", "rgba(0,0,0,0.05)", "rgba(255,255,255,0.4)"], z);
  });
  male("wand", 256, 256, function (ctx, b, h, z) {
    ctx.fillStyle = "#ece8e0"; ctx.fillRect(0, 0, b, h);
    for (let i = 0; i < 40; i++) {
      const x = z() * b, y = z() * h, r = 10 + z() * 30;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(120,110,95,0.03)"); g.addColorStop(1, "rgba(120,110,95,0)");
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    sprenkel(ctx, b, h, 9000, ["rgba(0,0,0,0.035)", "rgba(255,255,255,0.08)"], z);
  });
  male("teppich", 256, 256, function (ctx, b, h, z) {
    ctx.fillStyle = "#5d6876"; ctx.fillRect(0, 0, b, h);
    sprenkel(ctx, b, h, 34000, ["#4f5a67", "#6b7684", "#56616e", "#747f8c", "#626d7b"], z);
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    ctx.fillRect(0, 0, b, 1); ctx.fillRect(0, 128, b, 1); ctx.fillRect(0, 0, 1, h); ctx.fillRect(128, 0, 1, h);
  });
  male("fliesen", 256, 256, function (ctx, b, h, z) {
    ctx.fillStyle = "#a7abaf"; ctx.fillRect(0, 0, b, h);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const t = 212 + Math.floor(z() * 14);
        ctx.fillStyle = "rgb(" + t + "," + (t + 2) + "," + (t + 4) + ")";
        ctx.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
      }
    }
    sprenkel(ctx, b, h, 4000, ["rgba(0,0,0,0.04)", "rgba(255,255,255,0.12)"], z);
  });
  male("linoleum", 256, 256, function (ctx, b, h, z) {
    ctx.fillStyle = "#c6bfb0"; ctx.fillRect(0, 0, b, h);
    for (let i = 0; i < 70; i++) {
      const x = z() * b, y = z() * h, r = 6 + z() * 22;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const hell = z() < 0.5;
      g.addColorStop(0, hell ? "rgba(255,250,240,0.10)" : "rgba(90,80,65,0.08)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    sprenkel(ctx, b, h, 14000, ["rgba(90,80,65,0.10)", "rgba(255,255,255,0.10)"], z);
  });
  male("beton", 256, 256, function (ctx, b, h, z) {
    ctx.fillStyle = "#9b9b97"; ctx.fillRect(0, 0, b, h);
    sprenkel(ctx, b, h, 26000, ["#8f8f8b", "#a7a7a3", "#949490", "#a1a19d"], z);
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = "rgba(50,50,50,0.18)";
      ctx.beginPath(); ctx.arc(z() * b, z() * h, 0.6 + z() * 1.4, 0, Math.PI * 2); ctx.fill();
    }
  });
  male("decke", 256, 256, function (ctx, b, h, z) {
    ctx.fillStyle = "#f3f3f0"; ctx.fillRect(0, 0, b, h);
    for (let y = 3; y < h; y += 6) {
      for (let x = 3; x < b; x += 6) {
        if (z() < 0.7) { ctx.fillStyle = "rgba(0,0,0,0.07)"; ctx.fillRect(x, y, 1, 1); }
      }
    }
    ctx.fillStyle = "#cfcfca";
    ctx.fillRect(0, 0, b, 3); ctx.fillRect(0, 128, b, 3); ctx.fillRect(0, 0, 3, h); ctx.fillRect(128, 0, 3, h);
  });
  male("holz", 256, 256, function (ctx, b, h, z) {
    ctx.fillStyle = "#dcc39c"; ctx.fillRect(0, 0, b, h);
    for (let y = 0; y < h; y++) {
      const a = 0.04 + 0.08 * Math.abs(Math.sin(y * 0.21 + Math.sin(y * 0.033) * 3));
      ctx.fillStyle = "rgba(120,80,40," + a.toFixed(3) + ")";
      ctx.fillRect(0, y, b, 1);
    }
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = "rgba(110,70,35,0.10)";
      ctx.fillRect(z() * b, z() * h, 10 + z() * 50, 1);
    }
  });
  male("tuer", 256, 256, function (ctx, b, h, z) {
    ctx.fillStyle = "#c79e6c"; ctx.fillRect(0, 0, b, h);
    for (let x = 0; x < b; x++) {
      const a = 0.05 + 0.08 * Math.abs(Math.sin(x * 0.19 + Math.sin(x * 0.041) * 2.5));
      ctx.fillStyle = "rgba(100,60,25," + a.toFixed(3) + ")";
      ctx.fillRect(x, 0, 1, h);
    }
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = "rgba(90,55,25,0.10)";
      ctx.fillRect(z() * b, z() * h, 1, 12 + z() * 50);
    }
  });
  male("metall", 128, 128, function (ctx, b, h, z) {
    ctx.fillStyle = "#b5b9bd"; ctx.fillRect(0, 0, b, h);
    for (let y = 0; y < h; y++) {
      ctx.fillStyle = "rgba(" + (z() < 0.5 ? "0,0,0" : "255,255,255") + "," + (0.03 + z() * 0.06).toFixed(3) + ")";
      ctx.fillRect(0, y, b, 1);
    }
  });
  male("fenster", 512, 256, function (ctx, b, h, z) {
    const himmel = ctx.createLinearGradient(0, 0, 0, h);
    himmel.addColorStop(0, "#86b9e6"); himmel.addColorStop(0.55, "#cfe3f3"); himmel.addColorStop(1, "#e4eef5");
    ctx.fillStyle = himmel; ctx.fillRect(0, 0, b, h);
    for (let i = 0; i < 6; i++) {           // Wolken
      const x = z() * b, y = 15 + z() * 60;
      for (let k = 0; k < 6; k++) {
        const r = 10 + z() * 18;
        const g = ctx.createRadialGradient(x + k * 14, y + z() * 8, 0, x + k * 14, y, r);
        g.addColorStop(0, "rgba(255,255,255,0.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g; ctx.fillRect(x + k * 14 - r, y - r, 2 * r, 2 * r);
      }
    }
    let x = 0;                               // Häuser in der Ferne
    while (x < b) {
      const breite = 30 + z() * 60, hoehe = 50 + z() * 90;
      const t = 150 + Math.floor(z() * 40);
      ctx.fillStyle = "rgb(" + t + "," + (t + 8) + "," + (t + 18) + ")";
      ctx.fillRect(x, h - hoehe, breite, hoehe);
      ctx.fillStyle = "rgba(60,80,100,0.35)";
      for (let fy = h - hoehe + 8; fy < h - 10; fy += 12) {
        for (let fx = x + 5; fx < x + breite - 8; fx += 10) ctx.fillRect(fx, fy, 5, 6);
      }
      x += breite + 4 + z() * 10;
    }
    for (let i = 0; i < 60; i++) {           // Bäume
      const bx = z() * b, by = h - 10 - z() * 50, r = 10 + z() * 18;
      ctx.fillStyle = ["#5d8a4a", "#6b9a55", "#4f7b40"][Math.floor(z() * 3)];
      ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
    }
  });
  male("bildschirm", 128, 128, function (ctx, b, h, z) {
    ctx.fillStyle = "#1d2a3a"; ctx.fillRect(0, 0, b, h);
    ctx.fillStyle = "#2f6fb3"; ctx.fillRect(0, 0, b, 12);
    ctx.fillStyle = "#e9eef4"; ctx.fillRect(28, 20, 94, 96);
    ctx.fillStyle = "#c7d3e0"; ctx.fillRect(4, 20, 20, 96);
    for (let y = 26; y < 110; y += 7) {
      ctx.fillStyle = "rgba(40,50,60," + (0.35 + z() * 0.3).toFixed(2) + ")";
      ctx.fillRect(34, y, 20 + z() * 76, 3);
    }
  }, false);
  male("schild_loescher", 128, 128, function (ctx) {
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = "#c62828"; rundesRechteckPfad(ctx, 5, 5, 118, 118, 10); ctx.fill();
    ctx.fillStyle = "#ffffff";
    rundesRechteckPfad(ctx, 58, 44, 30, 66, 12); ctx.fill();            // Behälter
    ctx.fillRect(66, 30, 14, 16);                                        // Ventil
    ctx.fillRect(60, 26, 30, 7);                                         // Griff
    ctx.lineWidth = 6; ctx.strokeStyle = "#ffffff"; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(66, 34); ctx.quadraticCurveTo(40, 36, 38, 62); ctx.stroke();  // Schlauch
    ctx.beginPath();                                                      // Flammen
    ctx.moveTo(18, 112); ctx.quadraticCurveTo(14, 90, 28, 74); ctx.quadraticCurveTo(26, 92, 36, 96);
    ctx.quadraticCurveTo(34, 82, 44, 70); ctx.quadraticCurveTo(52, 92, 46, 112); ctx.closePath(); ctx.fill();
  }, false);
  for (const pfeil of ["gerade", "links", "rechts"]) {
    male("ausgang_" + pfeil, 256, 128, function (ctx) {
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = "#14893e"; ctx.fillRect(6, 6, 244, 116);
      ctx.strokeStyle = "#ffffff"; ctx.fillStyle = "#ffffff"; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.lineWidth = 7; ctx.strokeRect(176, 20, 58, 90);               // Tür
      ctx.beginPath(); ctx.arc(142, 34, 10, 0, Math.PI * 2); ctx.fill(); // Kopf
      ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(138, 50); ctx.lineTo(128, 78); ctx.stroke();               // Körper
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(128, 78); ctx.lineTo(148, 92); ctx.lineTo(150, 110); ctx.stroke();   // Bein vorn
      ctx.beginPath(); ctx.moveTo(128, 78); ctx.lineTo(116, 96); ctx.lineTo(100, 98); ctx.stroke();    // Bein hinten
      ctx.beginPath(); ctx.moveTo(136, 56); ctx.lineTo(156, 66); ctx.stroke();               // Arm vorn
      ctx.beginPath(); ctx.moveTo(134, 56); ctx.lineTo(116, 58); ctx.lineTo(108, 70); ctx.stroke();    // Arm hinten
      ctx.lineWidth = 12;                                                                    // Pfeil
      ctx.beginPath();
      if (pfeil === "gerade") { ctx.moveTo(50, 106); ctx.lineTo(50, 34); ctx.stroke(); ctx.beginPath(); ctx.moveTo(26, 56); ctx.lineTo(50, 28); ctx.lineTo(74, 56); }
      else if (pfeil === "rechts") { ctx.moveTo(18, 64); ctx.lineTo(82, 64); ctx.stroke(); ctx.beginPath(); ctx.moveTo(60, 40); ctx.lineTo(88, 64); ctx.lineTo(60, 88); }
      else { ctx.moveTo(88, 64); ctx.lineTo(24, 64); ctx.stroke(); ctx.beginPath(); ctx.moveTo(46, 40); ctx.lineTo(18, 64); ctx.lineTo(46, 88); }
      ctx.stroke();
    }, false);
  }
  male("hausalarm", 128, 128, function (ctx) {
    ctx.fillStyle = "#1565c0"; ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = "#e3eef9"; rundesRechteckPfad(ctx, 14, 30, 100, 84, 8); ctx.fill();
    ctx.fillStyle = "#1565c0"; ctx.beginPath(); ctx.arc(64, 72, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0d47a1"; ctx.beginPath(); ctx.arc(64, 72, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.beginPath(); ctx.moveTo(20, 110); ctx.lineTo(48, 34); ctx.lineTo(60, 34); ctx.lineTo(32, 110); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 17px system-ui, Arial, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("HAUSALARM", 64, 22);
  }, false);
  male("aufzug", 256, 512, function (ctx, b, h, z) {
    ctx.fillStyle = "#e3e0d8"; ctx.fillRect(0, 0, b, h);
    ctx.fillStyle = "#8d9196"; ctx.fillRect(18, 84, 220, 428);           // Rahmen
    for (const [x0, x1] of [[26, 127], [129, 230]]) {                     // Türflügel gebürstet
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, "#aeb3b8"); g.addColorStop(0.5, "#c9cdd1"); g.addColorStop(1, "#a7acb1");
      ctx.fillStyle = g; ctx.fillRect(x0, 92, x1 - x0, 420);
    }
    for (let y = 92; y < h; y += 2) { ctx.fillStyle = "rgba(0,0,0," + (z() * 0.04).toFixed(3) + ")"; ctx.fillRect(26, y, 204, 1); }
    ctx.fillStyle = "#ffffff"; ctx.fillRect(28, 6, 200, 70);               // Schild
    ctx.strokeStyle = "#c62828"; ctx.lineWidth = 4; ctx.strokeRect(30, 8, 196, 66);
    ctx.fillStyle = "#1f1f1f"; ctx.font = "bold 16px system-ui, Arial, sans-serif"; ctx.textAlign = "left";
    ctx.fillText("Im Brandfall", 88, 30); ctx.fillText("Aufzug nicht", 88, 48); ctx.fillText("benutzen", 88, 66);
    ctx.strokeStyle = "#1f1f1f"; ctx.lineWidth = 3; ctx.strokeRect(42, 18, 32, 46);   // kleines Aufzugsbild
    ctx.strokeStyle = "#c62828"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(38, 66); ctx.lineTo(78, 16); ctx.stroke();
  }, false);
  male("herd", 128, 128, function (ctx) {
    const g = ctx.createLinearGradient(0, 0, 128, 128);
    g.addColorStop(0, "#1e1e1e"); g.addColorStop(1, "#0c0c0c");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    for (const [x, y, r] of [[36, 36, 22], [92, 38, 16], [36, 92, 16], [92, 90, 22]]) {
      ctx.strokeStyle = "#5a5a5a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#3a3a3a"; ctx.beginPath(); ctx.arc(x, y, r - 6, 0, Math.PI * 2); ctx.stroke();
    }
  }, false);
  male("karton", 128, 128, function (ctx, b, h, z) {
    ctx.fillStyle = "#b98a55"; ctx.fillRect(0, 0, b, h);
    sprenkel(ctx, b, h, 3000, ["rgba(80,50,20,0.12)", "rgba(255,230,190,0.10)"], z);
    ctx.fillStyle = "rgba(220,195,150,0.85)"; ctx.fillRect(0, 56, b, 16);
    ctx.fillStyle = "#f1ede4"; ctx.fillRect(14, 82, 40, 24);
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(18, 88, 30, 2); ctx.fillRect(18, 95, 22, 2);
    ctx.fillStyle = "rgba(70,40,15,0.35)"; ctx.fillRect(0, 0, b, 2); ctx.fillRect(0, h - 2, b, 2);
  });
  male("steckdose", 64, 64, function (ctx) {
    ctx.fillStyle = "#f4f4f2"; ctx.fillRect(0, 0, 64, 64);
    for (const y of [12, 32, 52]) {
      ctx.fillStyle = "#dcdcd8"; ctx.beginPath(); ctx.arc(32, y, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#3a3a3a"; ctx.fillRect(27, y - 1, 3, 3); ctx.fillRect(35, y - 1, 3, 3);
    }
  }, false);
  male("pflanze", 128, 128, function (ctx, b, h, z) {
    ctx.clearRect(0, 0, b, h);
    for (let i = 0; i < 26; i++) {
      const winkel = -Math.PI / 2 + (z() - 0.5) * 2.2;
      const laenge = 30 + z() * 55;
      const x = 64 + Math.cos(winkel) * laenge * 0.6, y = 124 + Math.sin(winkel) * laenge;
      ctx.save(); ctx.translate(x, y); ctx.rotate(winkel + Math.PI / 2);
      ctx.fillStyle = ["#3f7d3a", "#4f8f45", "#2f6b2f", "#5a9a4c"][Math.floor(z() * 4)];
      ctx.beginPath(); ctx.ellipse(0, 0, 6 + z() * 5, 16 + z() * 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }, false);
  male("rund", 64, 64, function (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,0.75)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  }, false);
  male("wolke", 128, 128, function (ctx, b, h, z) {
    for (let i = 0; i < 26; i++) {
      const winkel = z() * Math.PI * 2, abstand = z() * 30;
      const x = 64 + Math.cos(winkel) * abstand, y = 64 + Math.sin(winkel) * abstand, r = 18 + z() * 22;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,0.32)"); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    ctx.globalCompositeOperation = "destination-in";
    const maske = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    maske.addColorStop(0, "rgba(0,0,0,1)"); maske.addColorStop(0.6, "rgba(0,0,0,0.8)"); maske.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = maske; ctx.fillRect(0, 0, b, h);
    ctx.globalCompositeOperation = "source-over";
  }, false);
  // Kachelbares Rauschen für die Rauchschicht unter der Decke
  {
    const groesse = 256, c = neueLeinwand(groesse, groesse), ctx = c.getContext("2d");
    const z = zufallMitSaat(4711);
    const gitter = [8, 16, 32].map(function (n) { return { n: n, w: Array.from({ length: n * n }, z) }; });
    const bild = ctx.createImageData(groesse, groesse);
    for (let y = 0; y < groesse; y++) {
      for (let x = 0; x < groesse; x++) {
        let summe = 0, gewicht = 0, faktor = 1;
        for (const g of gitter) {
          const fx = x / groesse * g.n, fy = y / groesse * g.n;
          const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
          const w = function (a, b2) { return g.w[((b2 % g.n) * g.n) + (a % g.n)]; };
          const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
          const oben = w(x0, y0) * (1 - sx) + w(x0 + 1, y0) * sx;
          const unten = w(x0, y0 + 1) * (1 - sx) + w(x0 + 1, y0 + 1) * sx;
          summe += (oben * (1 - sy) + unten * sy) * faktor; gewicht += faktor; faktor *= 0.5;
        }
        const wert = summe / gewicht, i = (y * groesse + x) * 4;
        bild.data[i] = bild.data[i + 1] = bild.data[i + 2] = 255;
        bild.data[i + 3] = Math.round(255 * (0.35 + 0.65 * wert));
      }
    }
    ctx.putImageData(bild, 0, 0);
    texturAus("rauchschicht", c, true);
  }
}


// ---------------------------------------------------------------------
// 4. START
// ---------------------------------------------------------------------
function starteGrafik(leinwand) {
  try {
    gl = leinwand.getContext("webgl", { antialias: true, alpha: false }) || leinwand.getContext("experimental-webgl");
  } catch (e) {
    gl = null;
  }
  if (!gl) return false;
  anisotropie = gl.getExtension("EXT_texture_filter_anisotropic") || gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");

  progHaupt = baueProgramm(HAUPT_VS, HAUPT_FS, { aPos: 0, aNormal: 1, aUv: 2, aFarbe: 3 });
  for (const n of ["uProj", "uAnsicht", "uModell", "uTex", "uTint", "uLeuchtet", "uGebacken", "uObjLicht", "uFeuer", "uAuge", "uZonen", "uRauchUnten", "uRauchDichte", "uSichtRauch", "uDunkel"]) {
    PH[n] = gl.getUniformLocation(progHaupt, n);
  }
  progPartikel = baueProgramm(PARTIKEL_VS, PARTIKEL_FS, { aPos: 0, aUv: 2, aFarbe: 3 });
  for (const n of ["uProj", "uAnsicht", "uTex", "uAdditiv", "uDunkel"]) PP[n] = gl.getUniformLocation(progPartikel, n);

  macheTexturen();
  netzQuader = netzAus(einheitsQuaderDaten());
  netzZylinder = netzAus(einheitsZylinderDaten(18));
  partikelVbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, partikelVbo);
  gl.bufferData(gl.ARRAY_BUFFER, partikelPuffer.byteLength, gl.DYNAMIC_DRAW);

  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.clearColor(0.08, 0.08, 0.09, 1);
  ansichtsMatrix = m4();
  projektionsMatrix = m4();
  return true;
}

// Zeichenfläche an Fenstergröße anpassen (höchstens 1,5-fache Pixeldichte)
function passeGrafikGroesseAn(leinwand) {
  const dichte = Math.min(window.devicePixelRatio || 1, 1.5);
  const b = Math.max(1, Math.round(leinwand.clientWidth * dichte));
  const h = Math.max(1, Math.round(leinwand.clientHeight * dichte));
  if (leinwand.width !== b || leinwand.height !== h) {
    leinwand.width = b;
    leinwand.height = h;
  }
  gl.viewport(0, 0, b, h);
  return b / h;
}


// ---------------------------------------------------------------------
// 5. STATISCHE NETZE BAUEN (Format pro Eckpunkt: x y z, nx ny nz, u v, r g b)
// ---------------------------------------------------------------------
function bauListe(material) {
  return bauDaten[material] || (bauDaten[material] = []);
}

function bauPunkt(l, p, n, uv, f) {
  l.push(p[0], p[1], p[2], n[0], n[1], n[2], uv[0], uv[1], f[0], f[1], f[2]);
}

// Viereck aus 4 Ecken (Reihenfolge rundherum), mit 4 Texturkoordinaten
function bauViereck(material, ecken, n, uvs, farbe) {
  const l = bauListe(material);
  for (const i of [0, 1, 2, 0, 2, 3]) bauPunkt(l, ecken[i], n, uvs[i], farbe);
}

function bauDreieck(material, a, b, c, n, uva, uvb, uvc, farbe) {
  const l = bauListe(material);
  bauPunkt(l, a, n, uva, farbe);
  bauPunkt(l, b, n, uvb, farbe);
  bauPunkt(l, c, n, uvc, farbe);
}

// Senkrechte Fläche von (xa,za) nach (xb,zb), Höhe y0..y1, in „baender“ Streifen
// geteilt (damit das gebackene Licht feiner verläuft). m = Meter pro Textur.
function bauSenkrecht(material, xa, za, xb, zb, y0, y1, n, farbe, m, baender) {
  const anzahl = baender || 1;
  const ua = (xa + za) / m, ub = (xb + zb) / m;
  for (let i = 0; i < anzahl; i++) {
    const ya = y0 + (y1 - y0) * i / anzahl, yb = y0 + (y1 - y0) * (i + 1) / anzahl;
    bauViereck(material, [[xa, ya, za], [xb, ya, zb], [xb, yb, zb], [xa, yb, za]], n,
      [[ua, -ya / m], [ub, -ya / m], [ub, -yb / m], [ua, -yb / m]], farbe);
  }
}

// Waagerechte Fläche bei Höhe y (oben = Normale nach oben)
function bauWaagerecht(material, x0, z0, x1, z1, y, oben, farbe, m, uvFest) {
  const uv = uvFest || [[x0 / m, z0 / m], [x1 / m, z0 / m], [x1 / m, z1 / m], [x0 / m, z1 / m]];
  bauViereck(material, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, oben ? 1 : -1, 0], uv, farbe);
}

// Quader mit Welt-Texturkoordinaten. opt: { uvMass, baender, ohne: "NSWOou" }
function bauQuader(material, x0, y0, z0, x1, y1, z1, farbe, opt) {
  const m = (opt && opt.uvMass) || 1, b = (opt && opt.baender) || 1, ohne = (opt && opt.ohne) || "";
  if (!ohne.includes("N")) bauSenkrecht(material, x1, z0, x0, z0, y0, y1, [0, 0, -1], farbe, m, b);
  if (!ohne.includes("S")) bauSenkrecht(material, x0, z1, x1, z1, y0, y1, [0, 0, 1], farbe, m, b);
  if (!ohne.includes("W")) bauSenkrecht(material, x0, z0, x0, z1, y0, y1, [-1, 0, 0], farbe, m, b);
  if (!ohne.includes("O")) bauSenkrecht(material, x1, z1, x1, z0, y0, y1, [1, 0, 0], farbe, m, b);
  if (!ohne.includes("o")) bauWaagerecht(material, x0, z0, x1, z1, y1, true, farbe, m);
  if (!ohne.includes("u")) bauWaagerecht(material, x0, z0, x1, z1, y0, false, farbe, m);
}

// Bild an einer senkrechten Fläche: Mitte (x,y,z), n zeigt zum Betrachter
function bauBild(material, x, y, z, n, breite, hoehe, farbe, uvBereich) {
  const rx = n[2], rz = -n[0];                // „rechts“ aus Sicht des Betrachters
  const hb = breite / 2, hh = hoehe / 2;
  const u = uvBereich || [0, 0, 1, 1];        // u0, v0, u1, v1
  bauViereck(material,
    [[x - rx * hb, y - hh, z - rz * hb], [x + rx * hb, y - hh, z + rz * hb], [x + rx * hb, y + hh, z + rz * hb], [x - rx * hb, y + hh, z - rz * hb]],
    [n[0], 0, n[2]], [[u[0], u[3]], [u[2], u[3]], [u[2], u[1]], [u[0], u[1]]], farbe || [1, 1, 1]);
}

// Stehender Zylinder
function bauZylinder(material, cx, cz, r, y0, y1, farbe, segmente) {
  const n = segmente || 16;
  for (let i = 0; i < n; i++) {
    const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const l = bauListe(material);
    const ecken = [[cx + c0 * r, y0, cz + s0 * r], [cx + c1 * r, y0, cz + s1 * r], [cx + c1 * r, y1, cz + s1 * r], [cx + c0 * r, y1, cz + s0 * r]];
    const normalen = [[c0, 0, s0], [c1, 0, s1], [c1, 0, s1], [c0, 0, s0]];
    for (const k of [0, 1, 2, 0, 2, 3]) bauPunkt(l, ecken[k], normalen[k], [i / n, k < 2 ? 1 : 0], farbe);
    bauDreieck(material, [cx, y1, cz], [cx + c0 * r, y1, cz + s0 * r], [cx + c1 * r, y1, cz + s1 * r], [0, 1, 0], [0.5, 0.5], [0.5 + c0 / 2, 0.5 + s0 / 2], [0.5 + c1 / 2, 0.5 + s1 / 2], farbe);
  }
}

// Licht in die Eckpunkte einrechnen: lichtFn(x,y,z,nx,ny,nz) → Helligkeit
function backeLicht(lichtFn) {
  for (const [material, l] of Object.entries(bauDaten)) {
    if (materialInfo(material).leuchtet) continue;
    for (let i = 0; i < l.length; i += 11) {
      const h = lichtFn(l[i], l[i + 1], l[i + 2], l[i + 3], l[i + 4], l[i + 5]);
      l[i + 8] *= h; l[i + 9] *= h; l[i + 10] *= h;
    }
  }
}

function netzAus(zahlen) {
  const daten = zahlen instanceof Float32Array ? zahlen : new Float32Array(zahlen);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, daten, gl.STATIC_DRAW);
  return { vbo: vbo, anzahl: daten.length / 11 };
}

// Macht aus allem, was seit dem letzten Aufruf gebaut wurde, Netze (eine Liste pro Etage)
function baueStatischeNetze() {
  const netze = [];
  for (const [material, l] of Object.entries(bauDaten)) {
    if (l.length === 0) continue;
    const info = materialInfo(material);
    const netz = netzAus(l);
    netz.tex = info.tex;
    netz.leuchtet = info.leuchtet;
    netze.push(netz);
  }
  bauDaten = {};
  return netze;
}

function einheitsQuaderDaten() {
  const sicher = bauDaten;
  bauDaten = {};
  const w = [1, 1, 1];
  const flaechen = [
    [[[0.5, -0.5, -0.5], [-0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [0.5, 0.5, -0.5]], [0, 0, -1]],
    [[[-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]], [0, 0, 1]],
    [[[-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, 0.5, -0.5]], [-1, 0, 0]],
    [[[0.5, -0.5, 0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5]], [1, 0, 0]],
    [[[-0.5, 0.5, -0.5], [-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.5, -0.5]], [0, 1, 0]],
    [[[-0.5, -0.5, 0.5], [-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, -0.5, 0.5]], [0, -1, 0]],
  ];
  for (const [ecken, n] of flaechen) bauViereck("x", ecken, n, [[0, 1], [1, 1], [1, 0], [0, 0]], w);
  const daten = bauDaten.x;
  bauDaten = sicher;
  return daten;
}

function einheitsZylinderDaten(segmente) {
  const sicher = bauDaten;
  bauDaten = {};
  bauZylinder("x", 0, 0, 0.5, -0.5, 0.5, [1, 1, 1], segmente);
  for (let i = 0; i < segmente; i++) {      // Boden
    const a0 = i / segmente * Math.PI * 2, a1 = (i + 1) / segmente * Math.PI * 2;
    bauDreieck("x", [0, -0.5, 0], [Math.cos(a1) * 0.5, -0.5, Math.sin(a1) * 0.5], [Math.cos(a0) * 0.5, -0.5, Math.sin(a0) * 0.5], [0, -1, 0], [0.5, 0.5], [0.5, 0.5], [0.5, 0.5], [1, 1, 1]);
  }
  const daten = bauDaten.x;
  bauDaten = sicher;
  return daten;
}


// ---------------------------------------------------------------------
// 6. ZEICHNEN
// ---------------------------------------------------------------------
function benutzeHaupt() {
  gl.useProgram(progHaupt);
  for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
  gl.uniformMatrix4fv(PH.uProj, false, projektionsMatrix);
  gl.uniformMatrix4fv(PH.uAnsicht, false, ansichtsMatrix);
  gl.uniform1i(PH.uTex, 0);
  gl.activeTexture(gl.TEXTURE0);
}

function bindeNetz(netz) {
  gl.bindBuffer(gl.ARRAY_BUFFER, netz.vbo);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 44, 0);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 44, 12);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 44, 24);
  gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 44, 32);
}

// Kamera setzen; liefert die Ansichtsmatrix
function setzeKamera(auge, vor, seitenverhaeltnis) {
  projektionsMatrix = m4perspektive(70 * Math.PI / 180, seitenverhaeltnis, 0.05, 80);
  ansichtsMatrix = m4blick(auge, vor);
  kamRechts = [ansichtsMatrix[0], ansichtsMatrix[4], ansichtsMatrix[8]];
  kamOben = [ansichtsMatrix[1], ansichtsMatrix[5], ansichtsMatrix[9]];
}

// Werte, die für alle Flächen gelten: Feuerlicht, Rauch, Auge
function setzeSzenenWerte(w) {
  gl.useProgram(progHaupt);
  gl.uniform4fv(PH.uFeuer, w.feuer);
  gl.uniform3fv(PH.uAuge, w.auge);
  gl.uniform4fv(PH.uZonen, w.zonen);
  gl.uniform1fv(PH.uRauchUnten, w.unten);
  gl.uniform1fv(PH.uRauchDichte, w.dichte);
  gl.uniform1f(PH.uSichtRauch, w.sicht);
  gl.uniform1f(PH.uDunkel, w.dunkel);
  gl.useProgram(progPartikel);
  gl.uniform1f(PP.uDunkel, w.dunkel);
}

function zeichneStatisch(netze) {
  benutzeHaupt();
  gl.uniformMatrix4fv(PH.uModell, false, m4());
  gl.uniform3f(PH.uTint, 1, 1, 1);
  gl.uniform1f(PH.uGebacken, 1);
  for (const netz of netze) {
    gl.uniform1f(PH.uLeuchtet, netz.leuchtet ? 1 : 0);
    gl.bindTexture(gl.TEXTURE_2D, TEX[netz.tex]);
    bindeNetz(netz);
    gl.drawArrays(gl.TRIANGLES, 0, netz.anzahl);
  }
}

// Bewegliches Teil zeichnen (benutzeHaupt() muss vorher aufgerufen sein)
function zeichneTeil(netz, modell, farbe, licht, tex, leuchtet) {
  gl.uniformMatrix4fv(PH.uModell, false, modell);
  gl.uniform3fv(PH.uTint, farbe);
  gl.uniform3fv(PH.uObjLicht, licht);
  gl.uniform1f(PH.uGebacken, 0);
  gl.uniform1f(PH.uLeuchtet, leuchtet ? 1 : 0);
  gl.bindTexture(gl.TEXTURE_2D, TEX[tex || "weiss"]);
  bindeNetz(netz);
  gl.drawArrays(gl.TRIANGLES, 0, netz.anzahl);
}

// Quader von (x0,y0,z0) bis (x1,y1,z1) in einem lokalen System „basis“
function zeichneKasten(basis, x0, y0, z0, x1, y1, z1, farbe, licht, tex) {
  const m = m4mal(basis, m4mal(m4verschiebung((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), m4skalierung(x1 - x0, y1 - y0, z1 - z0)));
  zeichneTeil(netzQuader, m, farbe, licht, tex);
}

function zeichneRolle(basis, x, y0, z, radius, y1, farbe, licht) {
  const m = m4mal(basis, m4mal(m4verschiebung(x, (y0 + y1) / 2, z), m4skalierung(radius * 2, y1 - y0, radius * 2)));
  zeichneTeil(netzZylinder, m, farbe, licht);
}

// Partikel als Bildchen, die zur Kamera zeigen.
// liste: { x, y, z, g (Größe), f: [r, g, b, a], w (Drehung) }
function zeichneBillboards(liste, tex, additiv) {
  let n = 0;
  const d = partikelPuffer;
  for (const p of liste) {
    if (n >= PARTIKEL_MAX) break;
    const c = Math.cos(p.w || 0), s = Math.sin(p.w || 0), h = p.g / 2;
    const rx = (kamRechts[0] * c + kamOben[0] * s) * h, ry = (kamRechts[1] * c + kamOben[1] * s) * h, rz = (kamRechts[2] * c + kamOben[2] * s) * h;
    const ox = (kamOben[0] * c - kamRechts[0] * s) * h, oy = (kamOben[1] * c - kamRechts[1] * s) * h, oz = (kamOben[2] * c - kamRechts[2] * s) * h;
    const ecken = [
      [p.x - rx - ox, p.y - ry - oy, p.z - rz - oz, 0, 1],
      [p.x + rx - ox, p.y + ry - oy, p.z + rz - oz, 1, 1],
      [p.x + rx + ox, p.y + ry + oy, p.z + rz + oz, 1, 0],
      [p.x - rx + ox, p.y - ry + oy, p.z - rz + oz, 0, 0],
    ];
    let o = n * 54;
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const e = ecken[i];
      d[o] = e[0]; d[o + 1] = e[1]; d[o + 2] = e[2]; d[o + 3] = e[3]; d[o + 4] = e[4];
      d[o + 5] = p.f[0]; d[o + 6] = p.f[1]; d[o + 7] = p.f[2]; d[o + 8] = p.f[3];
      o += 9;
    }
    n++;
  }
  zeichnePartikelDaten(n * 6, tex, additiv);
}

// Waagerechte Flächen (Rauchschicht): liste von { x0, z0, x1, z1, y, uv: [u0,v0,u1,v1], f }
function zeichneSchichten(liste, tex) {
  let n = 0;
  const d = partikelPuffer;
  for (const q of liste) {
    const ecken = [[q.x0, q.z0, q.uv[0], q.uv[1]], [q.x1, q.z0, q.uv[2], q.uv[1]], [q.x1, q.z1, q.uv[2], q.uv[3]], [q.x0, q.z1, q.uv[0], q.uv[3]]];
    let o = n * 54;
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const e = ecken[i];
      d[o] = e[0]; d[o + 1] = q.y; d[o + 2] = e[1]; d[o + 3] = e[2]; d[o + 4] = e[3];
      d[o + 5] = q.f[0]; d[o + 6] = q.f[1]; d[o + 7] = q.f[2]; d[o + 8] = q.f[3];
      o += 9;
    }
    n++;
  }
  zeichnePartikelDaten(n * 6, tex, false);
}

function zeichnePartikelDaten(punkte, tex, additiv) {
  if (punkte === 0) return;
  gl.useProgram(progPartikel);
  gl.disableVertexAttribArray(1);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(2);
  gl.enableVertexAttribArray(3);
  gl.uniformMatrix4fv(PP.uProj, false, projektionsMatrix);
  gl.uniformMatrix4fv(PP.uAnsicht, false, ansichtsMatrix);
  gl.uniform1i(PP.uTex, 0);
  gl.uniform1f(PP.uAdditiv, additiv ? 1 : 0);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, TEX[tex]);
  gl.bindBuffer(gl.ARRAY_BUFFER, partikelVbo);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, partikelPuffer.subarray(0, punkte * 9));
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 36, 12);
  gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 36, 20);
  gl.enable(gl.BLEND);
  gl.depthMask(false);
  if (additiv) gl.blendFunc(gl.ONE, gl.ONE);
  else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArrays(gl.TRIANGLES, 0, punkte);
  gl.depthMask(true);
  gl.disable(gl.BLEND);
}
