/* =====================================================================
   telefon.js  –  DAS HANDY UND DER NOTRUF
   =====================================================================
   H öffnet das Handy. Man wählt selbst (112 ist richtig, 110 ist die
   Polizei). Die Leitstelle stellt Fragen, die Antworten stehen in
   daten.js unter NOTRUF. Das Spiel läuft währenddessen weiter.
   Die Leitstelle beendet das Gespräch – wer vorher auflegt, macht einen
   Fehler.
   ===================================================================== */

"use strict";

const telefon = {
  offen: false,
  status: "waehlen",       // waehlen, klingelt, gespraech, beendet
  nummer: "",
  frage: 0,
  antworten: [],
  ohne: {},                // pro Frage: schon benutzte ungenaue Antworten
  plan: [],                // zeitgesteuerte Schritte
  anrufBeginn: 0,
};

function spaeter(sekunden, fn) {
  telefon.plan.push({ um: zeit + sekunden, fn: fn });
}

function setzeTelefonZurueck() {
  telefon.offen = false;
  telefon.status = "waehlen";
  telefon.nummer = "";
  telefon.frage = 0;
  telefon.antworten = [];
  telefon.ohne = {};
  telefon.plan = [];
  telefon.falschNotruf = undefined;
  telefon.falscheEtage = undefined;
  element("handy").hidden = true;
  element("handy-verlauf").replaceChildren();
  element("handy-antworten").replaceChildren();
  zeigeHandyAnsicht();
}

function baueHandy() {
  const tasten = element("handy-tasten");
  for (const z of ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"]) {
    const knopf = document.createElement("button");
    knopf.type = "button";
    knopf.className = "handy-taste";
    knopf.textContent = z;
    knopf.addEventListener("click", function () { waehleZiffer(z); });
    tasten.appendChild(knopf);
  }
  element("handy-anrufen").addEventListener("click", rufeAn);
  element("handy-loeschen").addEventListener("click", loescheZiffer);
  element("handy-auflegen").addEventListener("click", legeAuf);
  element("handy-weg").addEventListener("click", schliesseHandy);
}

function schalteHandy() {
  if (telefon.offen) schliesseHandy();
  else oeffneHandy();
}

function oeffneHandy() {
  if (!laeuft || pausiert) return;
  telefon.offen = true;
  element("handy").hidden = false;
  gibMausFrei();
  zeigeHandyAnsicht();
}

function schliesseHandy() {
  if (telefon.status === "klingelt" || telefon.status === "gespraech") return;   // erst auflegen
  telefon.offen = false;
  element("handy").hidden = true;
}

function imGespraech() {
  return telefon.status === "klingelt" || telefon.status === "gespraech" || telefon.status === "beendet";
}

function zeigeHandyAnsicht() {
  const gespraech = imGespraech();
  element("handy-waehlen").hidden = gespraech;
  element("handy-anruf").hidden = !gespraech;
  element("handy-weg").hidden = gespraech;
  element("handy-nummer").textContent = telefon.nummer || " ";
}

function waehleZiffer(z) {
  if (telefon.status !== "waehlen" || telefon.nummer.length >= 15) return;
  telefon.nummer += z;
  spieleTaste(z);
  zeigeHandyAnsicht();
}

function loescheZiffer() {
  if (telefon.status !== "waehlen") return;
  telefon.nummer = telefon.nummer.slice(0, -1);
  zeigeHandyAnsicht();
}

function sage(text, wer) {
  const zeile = document.createElement("p");
  zeile.className = "handy-zeile " + (wer || "leitstelle");
  zeile.textContent = text;
  const verlauf = element("handy-verlauf");
  verlauf.appendChild(zeile);
  verlauf.scrollTop = verlauf.scrollHeight;
}

function rufeAn() {
  if (telefon.status !== "waehlen" || !telefon.nummer) return;
  const nummer = telefon.nummer;
  telefon.status = "klingelt";
  telefon.anrufBeginn = zeit;
  element("handy-anrufer").textContent = nummer;
  element("handy-verlauf").replaceChildren();
  element("handy-antworten").replaceChildren();
  zeigeHandyAnsicht();
  if (nummer === NOTRUF.nummer || nummer === "110") {
    if (!protokoll.notrufNummer) protokoll.notrufNummer = nummer;
    spieleFreizeichen();
    if (nummer === "110") {
      spaeter(2.2, function () { sage(NOTRUF.polizei); });
      spaeter(6.5, function () { spieleFreizeichen(); });
      spaeter(8.5, verbinde);
    } else {
      spaeter(2.6, verbinde);
    }
  } else {
    spaeter(1.6, function () { sage(NOTRUF.keinAnschluss, "info"); spieleAuflegen(); });
    spaeter(3.6, function () { telefon.status = "waehlen"; telefon.nummer = ""; zeigeHandyAnsicht(); });
  }
}

function verbinde() {
  if (telefon.status !== "klingelt") return;
  telefon.status = "gespraech";
  telefon.frage = 0;
  telefon.ohne = {};
  protokoll.verbunden = true;
  element("handy-anrufer").textContent = NOTRUF.leitstelle;
  sage(NOTRUF.begruessung + " " + NOTRUF.fragen[0].frage);
  zeigeAntworten();
}

function ersetzeImNotruf(text) {
  const andere = SZENARIEN.filter(function (s) { return s.notruf !== szenario.notruf; });
  if (telefon.falschNotruf === undefined) telefon.falschNotruf = andere[Math.floor(Math.random() * andere.length)].notruf;
  const brandEtage = etagen[etageNachId(szenario.etage)];
  if (telefon.falscheEtage === undefined) {
    const sonst = etagen.filter(function (e) { return e !== brandEtage; });
    telefon.falscheEtage = sonst[Math.floor(Math.random() * sonst.length)].name;
  }
  return fuelle(text, {
    firma: FIRMA.name, adresse: FIRMA.adresse, etage: brandEtage.name, falscheEtage: telefon.falscheEtage,
    notruf: szenario.notruf, falschNotruf: telefon.falschNotruf,
  });
}

function zeigeAntworten() {
  const frage = NOTRUF.fragen[telefon.frage];
  const weg = telefon.ohne[telefon.frage] || [];
  telefon.antworten = mische(frage.antworten.filter(function (a) { return !weg.includes(a); }));
  const liste = element("handy-antworten");
  liste.replaceChildren();
  telefon.antworten.forEach(function (a, i) {
    const knopf = document.createElement("button");
    knopf.type = "button";
    knopf.className = "handy-antwort";
    knopf.textContent = (i + 1) + "  " + ersetzeImNotruf(a.text);
    knopf.addEventListener("click", function () { beantworte(i); });
    liste.appendChild(knopf);
  });
}

function alleGewarnt() {
  return protokoll.hausalarm || kollegen.every(function (k) { return k.gewarnt; });
}

function beantworte(index) {
  if (telefon.status !== "gespraech") return;
  const a = telefon.antworten[index];
  if (!a) return;
  element("handy-antworten").replaceChildren();
  telefon.antworten = [];
  sage(ersetzeImNotruf(a.text), "ich");
  const nr = telefon.frage;
  let ergebnis;
  if (a.art === "richtig" || a.art === "ok") ergebnis = "richtig";
  else if (a.art === "falsch") ergebnis = "falsch";
  else if (a.art === "unklar") ergebnis = "unklar";
  else if (a.art === "wennGewarnt") ergebnis = alleGewarnt() ? "richtig" : "falsch";
  else if (a.art === "wennNichtGewarnt") ergebnis = alleGewarnt() ? "falsch" : "richtig";

  if (ergebnis === "unklar") {
    (telefon.ohne[nr] || (telefon.ohne[nr] = [])).push(a);
    spaeter(1.5, function () { if (telefon.status === "gespraech") { sage(ersetzeImNotruf(a.folge)); zeigeAntworten(); } });
    return;
  }
  protokoll.antworten[nr] = ergebnis;
  if (nr === 0) {
    protokoll.adresse = ergebnis;
    // Mit der Adresse kann die Leitstelle die Feuerwehr losschicken
    if (protokoll.alarmiertUm === null) protokoll.alarmiertUm = zeit + (ergebnis === "falsch" ? 90 : 0);
  }
  const antwort = (ergebnis === "falsch" && a.folge) ? ersetzeImNotruf(a.folge) : NOTRUF.verstanden;
  if (nr + 1 < NOTRUF.fragen.length) {
    spaeter(1.4, function () {
      if (telefon.status !== "gespraech") return;
      telefon.frage = nr + 1;
      sage(antwort + " " + NOTRUF.fragen[nr + 1].frage);
      zeigeAntworten();
    });
  } else {
    spaeter(1.4, function () { if (telefon.status === "gespraech") sage(antwort + " " + NOTRUF.schluss); });
    spaeter(5.5, function () {
      if (telefon.status !== "gespraech") return;
      telefon.status = "beendet";
      protokoll.leitstelleBeendet = true;
      sage(NOTRUF.beendet, "info");
      spieleAuflegen();
    });
    spaeter(8, function () {
      if (telefon.status !== "beendet") return;
      telefon.status = "waehlen";
      telefon.nummer = "";
      telefon.offen = false;
      element("handy").hidden = true;
      zeigeHandyAnsicht();
    });
  }
}

function legeAuf() {
  if (telefon.status === "gespraech" && !protokoll.leitstelleBeendet) {
    protokoll.zuFruehAufgelegt = true;
    zeigeMeldung(NOTRUF.zuFrueh, "schlecht", 8000);
  }
  if (telefon.status === "klingelt" || telefon.status === "gespraech") spieleAuflegen();
  telefon.status = "waehlen";
  telefon.nummer = "";
  telefon.plan = [];
  element("handy-antworten").replaceChildren();
  zeigeHandyAnsicht();
}

function aktualisiereTelefon() {
  if (telefon.plan.length) {
    const faellig = telefon.plan.filter(function (e) { return e.um <= zeit; });
    telefon.plan = telefon.plan.filter(function (e) { return e.um > zeit; });
    for (const e of faellig) e.fn();
  }
  if (imGespraech()) element("handy-dauer").textContent = formatiereZeit(zeit - telefon.anrufBeginn);
  element("handy-uhr").textContent = "9:" + String(41 + Math.floor(zeit / 60)).padStart(2, "0");
}

// Tastatur am Handy; gibt true zurück, wenn die Taste benutzt wurde
function handyTaste(e) {
  if (!telefon.offen) return false;
  if (telefon.status === "gespraech" && /^[1-9]$/.test(e.key)) {
    beantworte(Number(e.key) - 1);
    return true;
  }
  if (telefon.status === "waehlen") {
    if (/^[0-9*#]$/.test(e.key)) { waehleZiffer(e.key); return true; }
    if (e.key === "Backspace") { loescheZiffer(); return true; }
    if (e.key === "Enter") { rufeAn(); return true; }
    if (e.key === "Escape") { schliesseHandy(); return true; }
  }
  return false;
}
