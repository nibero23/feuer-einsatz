# Feuer-Einsatz

Browser-Spiel zum Thema Brandschutz für den JWSL-Kreativwettbewerb 2026/27.
Ein Spiel von Niclas Rosenmüller und Marvin Sandtel, Klasse Eit25-2, BBS-Lingen TG.

- **Büro-Einsatz (Hauptspiel):** Ein Firmengebäude mit drei Etagen in der Ego-Perspektive. Plötzlich riecht es verbrannt. Finde den Brand, warne alle, ruf die 112, hol den passenden Feuerlöscher und lösch das Feuer – mit dem Ausgang im Rücken und ohne in den Rauch zu laufen. Es gibt keine feste Reihenfolge, am Ende kommt eine Auswertung.
- **Stadt-Einsatz (Extra, Ordner `stadt/`):** Von oben gesehen durch eine kleine Stadt laufen und Brände mit dem passenden Löscher löschen.

## Spiel starten

- **Online:** https://nibero23.github.io/feuer-einsatz/
- **Lokal:** Doppelklick auf `index.html`. Ein Server und Internet werden nicht gebraucht. Der Browser muss 3D-Grafik (WebGL) können, das schaffen alle aktuellen Browser.

## Steuerung (Büro-Einsatz)

| | PC | Handy und Tablet |
| --- | --- | --- |
| Laufen | W A S D oder Pfeiltasten | Steuerkreuz links |
| Sprinten | Shift gedrückt halten | Steuerkreuz ganz an den Rand |
| Umsehen | Maus (einmal ins Bild klicken), ← → drehen | rechts übers Bild wischen |
| Benutzen (Löscher nehmen, Tür, Hausalarm, Fluchtplan, Kollegen warnen, Deckel) | E | Knopf „Benutzen“ |
| Sprühen | Leertaste oder linke Maustaste halten | Knopf „Sprühen“ halten |
| Ducken | C | Knopf „Ducken“ |
| Handy | H, dann Ziffern und Enter, Antworten mit 1 bis 3 | Knopf „Handy“ |
| Löscher abstellen | Q | Knopf „Ablegen“ |
| Pause (mit Steuerung zum Nachschauen) | Esc oder P | Knopf „Pause“ oben rechts |

Wenn man auf etwas schaut, das man benutzen kann, steht unter dem Fadenkreuz, was passiert (z. B. „E: Schaumlöscher 6 l nehmen“).

Die Steuerung steht vor dem Spiel im Startfenster, im Pausenmenü und im Hauptmenü. Alle drei Tabellen entstehen aus `STEUERUNG` in `daten.js`; am PC wird die PC-Spalte gezeigt, am Handy die Handy-Spalte. Wird die Maus mit Esc freigegeben (oder wechselt man das Fenster), hält das Spiel automatisch an.

## Das Gebäude

| Etage | Räume | Was brennen kann |
| --- | --- | --- |
| Erdgeschoss | Kantine, Großküche, Werkstatt, Empfang mit Haupteingang, Lager | Fritteuse (F), Lackdosen (B), Kartons (A) |
| 1. Obergeschoss | Büro A, B und C, Serverraum, Besprechung, Druckerraum | Serverschrank, Kopierer, Mehrfachsteckdose (Elektro), Papierkorb (A) |
| 2. Obergeschoss | Großraumbüro, Teeküche, Kopierraum, Besprechungsraum, Archiv | Papierkorb, Kartons (A), Mehrfachsteckdose, Kopierer (Elektro), Pfanne (F) |

- Das **Treppenhaus** verbindet alle Etagen. Wer auf die Treppe läuft, kommt nach kurzer Überblendung auf der Etage darüber oder darunter an. Oben rechts steht immer, auf welcher Etage man ist.
- **Ausgänge ins Freie:** Haupteingang und Treppenhaus-Ausgang im Erdgeschoss, außerdem auf jeder Etage ein zweiter Rettungsweg am Westende des Flurs (Notausgang bzw. Außentreppe). Wer hinausgeht, ist an der Sammelstelle.
- **Feuerlöscher hängen bei jedem Einsatz woanders.** Ein Löscher, der zum Brand passt, hängt nie direkt an der Tür des Brandraums. Die Fluchtpläne zeigen immer, wo die Löscher gerade hängen.
- Man beginnt auf der Etage, auf der es brennt (Kantine, Büro A oder Großraumbüro).

## So läuft ein Büro-Einsatz ab

Bei jedem Start wird ausgelost, was brennt (siehe Tabelle oben). Nach wenigen Sekunden fängt es an zu qualmen. Was man danach tut, entscheidet man selbst:

- **Fluchtplan lesen:** An der Wand hängen Flucht- und Rettungspläne mit „Sie befinden sich hier“, Fluchtwegen, Ausgängen, Feuerlöschern, Hausalarm, Adresse und Etage.
- **Alle warnen:** Hausalarm (blauer Druckknopf) auslösen oder die Kollegen Jana und Tom direkt ansprechen. Gewarnte Kollegen gehen über das Treppenhaus raus. Der Hausalarm ruft **nicht** die Feuerwehr.
- **Notruf 112:** Das Handy wählt man selbst (110 ist die Polizei). Die Leitstelle fragt nach dem Ort mit dem Stockwerk, auf dem es brennt, was brennt, ob Menschen in Gefahr sind und nach Name und Rückrufnummer. Bei ungenauen Antworten fragt sie nach. Sie beendet das Gespräch selbst – wer vorher auflegt, macht einen Fehler. Das Spiel läuft beim Telefonieren weiter.
- **Löschen:** Löscher von der Wand nehmen, das Etikett zeigt die Brandklassen. Der erste Druck auf „Sprühen“ zieht den Sicherungsstift. Gelöscht wird nur, was man trifft und was in Reichweite ist (CO₂ etwa 2,5 m, Schaum 4 m, Pulver 5 m, Fettbrandlöscher 3 m). Ein Löscher reicht für etwa 12 Sekunden.
- **Glut und Flammen:** Wer nur in die Flammen sprüht, macht sie kurz kleiner, aber aus der Glut kommen sie wieder (Rückzündung). Man muss auf den Brandherd zielen.
- **Rauch:** Der Rauch sammelt sich unter der Decke, sinkt mit der Zeit und zieht durch offene Türen in andere Räume. Direkt am Feuer zieht eine Rauchfahne zum gekippten Fenster. Wer im Rauch steht, hustet, sieht schlechter und verliert Gesundheit. Ducken hilft, richtig ist: von der Türseite angreifen, Ausgang im Rücken.
- **Fettbrand:** Kein Wasser, kein Schaum, kein CO₂. Fettbrandlöscher oder Deckel drauf (solange das Feuer noch klein ist).
- **Abstand:** Bei Elektro- und Fettbränden mindestens 1 m.
- **Zu groß:** Ab einer gewissen Größe hilft ein Feuerlöscher kaum noch. Dann: raus, Tür zu, Feuerwehr.
- **CO₂ im kleinen Raum:** Nach dem Löschen im Serverraum sofort raus, CO₂ verdrängt den Sauerstoff.
- **Danach:** Benutzten Löscher abstellen (nicht zurückhängen), Tür zum Brandraum schließen, kein Aufzug, über das Treppenhaus oder den Notausgang nach draußen zur Sammelstelle.

Das Spiel endet an einem Ausgang ins Freie (Sammelstelle), wenn man im Rauch bewusstlos wird oder wenn die Feuerwehr eintrifft, solange man noch im Gebäude ist. Die Feuerwehr kommt im Spiel 150 Sekunden nach dem Notruf (in echt dauert es meist länger).

## Auswertung

Am Ende zeigt das Spiel jeden Punkt mit „Richtig“, „Teilweise“ oder „Falsch“ und einer Erklärung. Punkte, die nicht passen (z. B. „In Stößen gelöscht“, wenn man gar nicht gesprüht hat), zählen nicht mit. Das Ergebnis ist ein Prozentwert, der beste wird als Rekord auf dem Gerät gespeichert.

| Punkt | zählt |
| --- | --- |
| Alle gewarnt (Hausalarm oder alle Kollegen) | 15 |
| Notruf 112 (110 = halb) | 20 |
| Genaue Adresse | 10 |
| Notruf-Gespräch: ehrlich beantwortet, Leitstelle hat aufgelegt | 10 |
| Brand bekämpft (oder bei zu großem Feuer richtig raus) | 15 |
| Passender Löscher (Deckel zählt auch) | 15 |
| Fluchtweg im Rücken | 10 |
| Raus aus dem Rauch | 10 |
| Auf den Brandherd gezielt | 5 |
| In Stößen gelöscht | 5 |
| Sicherheitsabstand bei Elektro und Fett | 5 |
| Benutzten Löscher nicht zurückgehängt | 5 |
| Tür zum Brandraum geschlossen | 10 |
| Keinen Aufzug benutzt | 5 |
| Sammelstelle erreicht | 10 |

Noten: ab 90 % „Vorbildlich!“, ab 70 % „Gut gemacht“, ab 50 % „Da geht noch was“, darunter „Das war gefährlich“.

## Welcher Löscher passt?

So steht es in `daten.js` unter `WIRKUNG`:

| Brand | Schaum | Pulver (ABC) | CO₂ | Fettbrandlöscher |
| --- | --- | --- | --- | --- |
| A – feste Stoffe (Papierkorb, Kartons) | gut | gut | wirkt nicht (Glut bleibt) | gut |
| B – Flüssigkeiten (Lackdosen) | gut | gut | gut | geht |
| F – Speiseöl und -fett (Pfanne, Fritteuse) | gefährlich | wirkt nicht | gefährlich | gut (bei der Pfanne auch Deckel) |
| Elektrogeräte (Steckdose, Kopierer, Serverschrank) | geht (nur mit Abstand, wenn „bis 1000 V“ draufsteht) | geht (beschädigt Elektronik) | gut | geht |

Quellen: ADAC, DGUV und Weka (Brandschutz), Stand 11/2026. Das Spiel vereinfacht: Was ein echter Löscher kann, steht immer auf seinem Etikett. Echte Feuerlöscher sind alle rot, die farbigen Etiketten im Spiel helfen nur beim Unterscheiden.

## Dateien

| Datei | Aufgabe |
| --- | --- |
| `index.html` | Grundgerüst: Hauptmenü, Spiel (füllt das ganze Fenster), Handy, Fluchtplan, Auswertung |
| `style.css` | Aussehen: Farben ganz oben, Anpassung für Handy (quer und hoch) und PC |
| `daten.js` | **Alle Texte und Regeln:** Credits, Firma und Adresse, Meldungen, Löscher, Wirkung, Brände, Notruf-Gespräch, Auswertung, Spielwerte |
| `karte.js` | **Das Gebäude:** `ETAGEN` mit Grundriss (Buchstaben-Karte), Räumen, Dingen an den Wänden, Löscherplätzen und -vorrat, Möbeln und Fluchtwegen je Etage; Kollegen mit Laufweg |
| `grafik.js` | 3D-Grafik mit WebGL ohne Bibliothek: Shader, Matrizen, mit Code gemalte Texturen, Quader und Zylinder, Partikel |
| `welt.js` | Baut aus der Karte das Gebäude: dünne Wände, Fenster, Türen, Aufzug, Treppe, Möbel, Lampen; rechnet das Licht ein; zeichnet Türen, Löscher und Kollegen |
| `plan.js` | Zeichnet den Flucht- und Rettungsplan aus der Karte |
| `brand.js` | Feuer (Glut und Flammen), Rauch pro Raum, Rauchfahne, Partikel, Sprühen und Treffer |
| `telefon.js` | Handy und Gespräch mit der Leitstelle |
| `steuerung.js` | Tastatur, Maus und Touch |
| `ton.js` | Alle Töne, im Browser erzeugt (Knistern aus der Richtung des Feuers, Hausalarm, Sprühen, Husten, Handy, Martinshorn) |
| `spiel.js` | Ablauf: Spielschleife, Laufen, Benutzen, Kollegen, Türen, Gesundheit, Ereignisse, Auswertung, Prüfung der Daten |
| `hilfen.js` | Kleine Hilfsfunktionen |
| `stadt/` | Der Stadt-Einsatz (eigene Dateien, Texte in `stadt/daten.js`, Karte in `stadt/karte.js`) |

## Texte und Regeln ändern

Alles steht in `daten.js`, die Erklärungen stehen jeweils darüber. Die drei wichtigsten Regeln:

1. Texte stehen zwischen geraden Anführungszeichen: `"so"`.
2. Im Text selbst deutsche Anführungszeichen „so“ verwenden, keine geraden `"`.
3. Hinter jedem Eintrag steht ein Komma.

Wörter in geschweiften Klammern wie `{name}` setzt das Spiel ein, die bitte nicht ändern. Nach dem Speichern im Browser **F5** drücken. Ist etwas kaputt, zeigt das Spiel statt des Menüs einen roten Kasten mit der Stelle.

Neue Brände: in `SZENARIEN` einen Eintrag kopieren und Etage, Raum, Ort (x, y, z in Metern), Brandklasse und Texte anpassen. Am Ort sollte auch ein passendes Möbelstück stehen (`moebel` der Etage in `karte.js`). Wo man beim Zufallseinsatz startet, steht in `STARTPLAETZE`.

## Das Gebäude ändern

`karte.js` enthält für jede Etage in `ETAGEN` den Grundriss: jedes Zeichen ist 1 m × 1 m, oben ist Norden. Die Legende steht oben in der Datei (`#` Wand, `=` Fenster, `D` offene Tür, `d` geschlossene Tür, `R` Rauchschutztür, `L` Aufzug, `^` Treppe nach oben, `v` Treppe nach unten, `A` Ausgang ins Freie).

- Alle Zeilen müssen gleich lang sein. Das Treppenhaus muss auf allen Etagen an derselben Stelle liegen.
- `raeume` bekommen Namen und Bodenbelag. Rauch wird pro Raum berechnet (höchstens 8 Räume pro Etage).
- Hausalarm, Fluchtpläne und Notausgang-Schilder stehen in `wanddinge` mit Feld und Wandseite (N, S, O, W).
- `loescherPlaetze` sind alle Stellen, an denen ein Feuerlöscher hängen darf; `loescherVorrat` sind die Löscher, die bei jedem Einsatz zufällig darauf verteilt werden (nicht mehr Löscher als Plätze).
- `moebel` stehen mit Mitte in Metern und Drehung (0, 90, 180, 270 = Blickrichtung der Person, die es benutzt).
- Der Fluchtplan wird automatisch aus der Karte gezeichnet; die grünen Pfeile stehen in `fluchtwege`.

## Technik in Kürze

- Die 3D-Welt ist selbst programmiert (WebGL, keine Bibliothek). Alles besteht aus Quadern, Vierecken und Zylindern.
- Alle Texturen (Teppich, Holz, Fliesen, Schilder, Fenster-Ausblick, Bildschirme) werden beim Start mit Code gemalt.
- Das Licht der Deckenlampen wird beim Bauen in die Farben eingerechnet. Das Feuer leuchtet zusätzlich in Echtzeit und flackert.
- Feuer, Rauch und Löschmittel sind Partikel. Die Rauchschicht unter der Decke wird pro Raum berechnet und zieht durch offene Türen weiter.

## Veröffentlichen mit GitHub Pages

Das Spiel liegt im öffentlichen Repository `nibero23/feuer-einsatz`. GitHub Pages veröffentlicht automatisch alles, was im Branch `main` liegt.

**Änderungen hochladen:** Im Ordner `C:\FeuerEinsatz` ein Terminal öffnen und eingeben:

```
git add -A
git commit -m "Kurz beschreiben, was sich geändert hat"
git push
```

Nach ein bis zwei Minuten ist die neue Version online. Danach im Browser mit Strg + F5 neu laden.

- `tests/` und `UEBERGABE.md` werden nicht hochgeladen, weil sie in `.gitignore` stehen.
- Alles im Repository ist öffentlich, auch die Namen in den Credits.

## Hinweise zum Wettbewerb

- Nur reines HTML, CSS und JavaScript, ohne Frameworks oder Bibliotheken.
- Keine Schriften, Icons, Bilder, Töne oder Musik von Dritten. Gebäude, Figuren, Schilder und Feuer werden mit Code gezeichnet, die Töne im Browser erzeugt.
- Die Firma „Muster GmbH“ und ihre Adresse sind erfunden.
- Kein fremder Dienst: Das Spiel verbindet sich mit nichts, der Rekord bleibt auf dem Gerät.
- Eigene Spielidee, kein Nachbau eines bestehenden Spiels.
- Programmiert mit Unterstützung von Claude Code, Textentwürfe ebenfalls mit Claude Code erstellt.
