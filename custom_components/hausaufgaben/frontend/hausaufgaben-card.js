/*
 * Hausaufgaben-Karte für Home Assistant
 * Hausaufgabenheft mit Stundenplan im Schul-Look.
 * Wird von der Integration "hausaufgaben" automatisch geladen.
 *
 *   type: custom:hausaufgaben-card
 *   entity: todo.hausaufgaben_mia
 *   stundenplan: true     # optional, Stundenplan anzeigen
 *   erledigte: true       # optional, erledigte Aufgaben anzeigen
 *   ansicht: auto         # auto | tablet | normal
 *                         # tablet = alles auf einen Bildschirm, ohne Scrollen
 *                         # auto   = Tablet-Ansicht ab 700 px Bildschirmbreite
 *   abstand: 0            # optional, Pixel unten frei lassen (Tablet-Ansicht)
 *   sprache: de           # optional: de | en (Standard: Sprache von Home Assistant)
 */

const HA_VERSION = new URL(import.meta.url).searchParams.get("v") || "dev";
const GRAU = "#90A4AE";
const BASIS = new URL(".", import.meta.url).pathname;

// Handschrift-Font einmalig im Dokument anmelden (liegt lokal bei der Integration)
if (!document.getElementById("hausaufgaben-font")) {
  const st = document.createElement("style");
  st.id = "hausaufgaben-font";
  st.textContent = `@font-face{font-family:"HA Hand";src:url("${BASIS}patrick-hand.woff2") format("woff2");font-display:swap;}
@font-face{font-family:"HA Jakarta";src:url("${BASIS}jakarta.woff2") format("woff2");font-weight:200 800;font-display:swap;}
@font-face{font-family:"HA Nunito";src:url("${BASIS}nunito.woff2") format("woff2");font-weight:200 1000;font-display:swap;}`;
  document.head.appendChild(st);
}

// ---------- Sprachen (richtet sich nach der Sprache in Home Assistant) ----------
const TEXTE = {
  de: {
    locale: "de-DE", tage: ["Mo", "Di", "Mi", "Do", "Fr"],
    titel: "Hausaufgaben von", hausaufgaben: "Hausaufgaben", stundenplan: "Stundenplan",
    tippenBearbeiten: "Tippen zum Bearbeiten", fachAntippen: "Fach antippen = Hausaufgabe eintragen",
    eintragenLang: "Hausaufgabe eintragen", eintragenKurz: "Eintragen",
    erledigtN: (n) => `${n} erledigt`, erledigtTitel: "✓ Erledigt",
    hakenTipp: "Haken antippen, um eine Aufgabe wieder zu öffnen.", schliessen: "Schließen",
    allesErledigt: "Alles<br>erledigt!", morgenFertig: (d) => `Fertig für<br>${d}!`, offen: "offen",
    ueberfaelligN: (n) => `${n} überfällig!`,
    hwFaellig: (n) => `${n} Hausaufgabe(n) fällig`, hwFuer: (f, d) => `${f}: Hausaufgabe für ${d} eintragen`,
    ohneDatum: "ohne Datum", seit: (d) => `⚠ seit ${d}`, heute: "heute", morgen: "morgen",
    wiederOeffnen: "Wieder öffnen", erledigt: "Erledigt", sonstiges: "Sonstiges",
    neuIn: (f) => `Neue Aufgabe in ${f}`,
    leer: "Keine Hausaufgaben offen!", leerKlein: "Super gemacht. Neue Aufgaben mit dem Bleistift eintragen.",
    konnteNicht: (e) => `Konnte nicht speichern: ${e}`, ohneFach: "Ohne Fach",
    naechsteStunde: (f) => `Nächste ${f}-Stunde`, naechsterSchultag: "Nächster Schultag", inWoche: "In einer Woche",
    neu: "Neue Hausaufgabe", bearbeiten: "Hausaufgabe bearbeiten", fach: "Fach", wasAuf: "Was ist auf?",
    wasAufPh: "z. B. Buch S. 42 Nr. 3 und 4", bisWann: "Bis wann?",
    laut: (f, d) => `📅 Laut Stundenplan ist die nächste ${f}-Stunde am ${d}.`,
    notiz: "Notiz", optional: "(optional)", notizPh: "z. B. Lösungsweg aufschreiben",
    loeschen: "Löschen", wirklich: "Wirklich löschen?", abbrechen: "Abbrechen", speichern: "Speichern",
    speichernFehler: (e) => `Speichern fehlgeschlagen: ${e}`, loeschenFehler: (e) => `Löschen fehlgeschlagen: ${e}`,
    laden: "Hausaufgaben werden geladen …",
    keineListe: (e) => `Ist <b>${e}</b> eine Hausaufgabenliste und die Integration geladen?`,
    entityFehlt: "Bitte 'entity' angeben, z. B. todo.hausaufgaben_mia",
    grussMorgen: "Guten Morgen", grussTag: "Hallo", grussAbend: "Guten Abend",
    fuer: (d) => `Für ${d}`, spaeter: "Später", tests: "Tests und Arbeiten", test: "Test",
    tag: "Tag", tageWort: "Tage", inTagen: (n) => `in ${n} Tagen`, einpacken: (d) => `Einpacken für ${d}`,
    fertigKurz: "fertig", allesFertigTitel: "Alles erledigt!", allesFertigSub: (d) => `Nichts mehr offen für ${d}.`,
    nochOffen: (n, d) => `${n} offen für ${d}`, ferienBis: (d) => `frei bis einschließlich ${d}`,
    ferienGenuss: "Schöne freie Zeit!", naechsteSchule: (d) => `Weiter geht's am ${d}.`,
    fachAntippenKurz: "Fach antippen = eintragen", art: "Art", hausaufgabe: "Hausaufgabe",
    keineKinder: "Noch kein Kind eingerichtet. Bitte zuerst die Integration „Hausaufgaben“ hinzufügen.",
    gesperrt: "Diese Liste gehört einem anderen Kind.", frei: "frei", woche: (b) => `${b}-Woche`,
    packenTitel: "Morgen einpacken", testsTitel: "Tests",
  },
  en: {
    locale: "en-GB", tage: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    titel: "Homework of", hausaufgaben: "Homework", stundenplan: "Timetable",
    tippenBearbeiten: "Tap to edit", fachAntippen: "Tap a subject to add homework",
    eintragenLang: "Add homework", eintragenKurz: "Add",
    erledigtN: (n) => `${n} done`, erledigtTitel: "✓ Done",
    hakenTipp: "Tap the tick to reopen a task.", schliessen: "Close",
    allesErledigt: "All<br>done!", morgenFertig: (d) => `Ready for<br>${d}!`, offen: "open",
    ueberfaelligN: (n) => `${n} overdue!`,
    hwFaellig: (n) => `${n} homework due`, hwFuer: (f, d) => `${f}: add homework for ${d}`,
    ohneDatum: "no date", seit: (d) => `⚠ since ${d}`, heute: "today", morgen: "tomorrow",
    wiederOeffnen: "Reopen", erledigt: "Done", sonstiges: "Other",
    neuIn: (f) => `New task in ${f}`,
    leer: "No homework left!", leerKlein: "Well done. Add new tasks with the pencil.",
    konnteNicht: (e) => `Could not save: ${e}`, ohneFach: "No subject",
    naechsteStunde: (f) => `Next ${f} lesson`, naechsterSchultag: "Next school day", inWoche: "In one week",
    neu: "New homework", bearbeiten: "Edit homework", fach: "Subject", wasAuf: "What's the task?",
    wasAufPh: "e.g. Book p. 42 no. 3 and 4", bisWann: "Due when?",
    laut: (f, d) => `📅 According to the timetable the next ${f} lesson is on ${d}.`,
    notiz: "Note", optional: "(optional)", notizPh: "e.g. show your working",
    loeschen: "Delete", wirklich: "Really delete?", abbrechen: "Cancel", speichern: "Save",
    speichernFehler: (e) => `Saving failed: ${e}`, loeschenFehler: (e) => `Deleting failed: ${e}`,
    laden: "Loading homework …",
    keineListe: (e) => `Is <b>${e}</b> a homework list and is the integration loaded?`,
    entityFehlt: "Please set 'entity', e.g. todo.hausaufgaben_mia",
    grussMorgen: "Good morning", grussTag: "Hello", grussAbend: "Good evening",
    fuer: (d) => `For ${d}`, spaeter: "Later", tests: "Tests and exams", test: "Test",
    tag: "day", tageWort: "days", inTagen: (n) => `in ${n} days`, einpacken: (d) => `Pack for ${d}`,
    fertigKurz: "done", allesFertigTitel: "All done!", allesFertigSub: (d) => `Nothing left for ${d}.`,
    nochOffen: (n, d) => `${n} open for ${d}`, ferienBis: (d) => `off until ${d}`,
    ferienGenuss: "Enjoy your time off!", naechsteSchule: (d) => `School starts again on ${d}.`,
    fachAntippenKurz: "Tap a subject to add", art: "Type", hausaufgabe: "Homework",
    keineKinder: "No child set up yet. Please add the “Hausaufgaben” integration first.",
    gesperrt: "This list belongs to another child.", frei: "off", woche: (b) => `${b} week`,
    packenTitel: "Pack for tomorrow", testsTitel: "Tests",
  },
};
let SPRACHE = (navigator.language || "de").toLowerCase().startsWith("de") ? "de" : "en";
const t = (schluessel, ...werte) => {
  const v = TEXTE[SPRACHE][schluessel] ?? TEXTE.de[schluessel];
  return typeof v === "function" ? v(...werte) : v;
};

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const datum = (iso) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};
const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const plusTage = (isoStr, n) => {
  const d = datum(isoStr);
  d.setDate(d.getDate() + n);
  return iso(d);
};
const kurz = (isoStr) => datum(isoStr).toLocaleDateString(t("locale"), { weekday: "short", day: "2-digit", month: "2-digit" });
const lang = (isoStr) => datum(isoStr).toLocaleDateString(t("locale"), { weekday: "long", day: "numeric", month: "long" });
const rgb = (hex) => {
  const h = (hex || GRAU).replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16));
};
const tint = (hex, a) => `rgba(${rgb(hex).join(",")},${a})`;
const textAuf = (hex) => {
  const [r, g, b] = rgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? "#2b2b2b" : "#ffffff";
};
const KUERZEL = { "form time": "FT", "religious education": "RE", "design & technology": "DT", maths: "Ma", science: "Sci", sachunterricht: "SU", religion: "Rel", englisch: "Eng", deutsch: "De", mathe: "Ma", mathematik: "Ma", musik: "Mu", kunst: "Ku", sport: "Sp", ethik: "Eth", werken: "We", klassenleiterstunde: "Kl" };
const abkuerzung = (name) => {
  const k = KUERZEL[name.toLowerCase()];
  if (k) return k;
  const teile = name.split(/\s+/).filter(Boolean);
  return teile.length > 1 ? teile.map((wort) => wort[0].toUpperCase()).join("").slice(0, 3) : name.slice(0, 3);
};
const initial = (name) => (String(name || "?").trim()[0] || "?").toUpperCase();
const fachVars = (farbe) => {
  const f = farbe || GRAU;
  return `--f:${f};--ft:${tint(f, 0.16)};--ft2:${tint(f, 0.32)};--fc:${textAuf(f)}`;
};

const CSS = `
:host{display:block;container-type:inline-size;--hand:"HA Hand","Patrick Hand","Segoe Print","Bradley Hand","Chalkboard SE","Comic Sans MS",cursive;
  --tinte:#263445;--papier:#fffdf6;--karo:#dfe9f3;--rot:#e53935;}
ha-card{overflow:hidden;background:var(--papier);color:var(--tinte);border-radius:var(--ha-card-border-radius,14px);}
button{font:inherit;color:inherit}
.hand{font-family:var(--hand)}

/* ---------- Tafel ---------- */
.rahmen{margin:12px 12px 0;padding:9px;border-radius:10px;
  background:linear-gradient(180deg,rgba(255,255,255,.12),rgba(0,0,0,.12)),
    repeating-linear-gradient(92deg,#9c6b3c 0 7px,#8d5e32 7px 11px,#a77443 11px 19px);
  box-shadow:0 3px 8px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.25);}
.tafel{position:relative;border-radius:4px;padding:16px 20px 30px;color:rgba(255,255,255,.93);
  background:radial-gradient(ellipse at 20% 30%,rgba(255,255,255,.08),transparent 45%),
    radial-gradient(ellipse at 75% 70%,rgba(255,255,255,.06),transparent 40%),
    radial-gradient(ellipse at 60% 15%,rgba(255,255,255,.05),transparent 30%),#2e4d3f;
  box-shadow:inset 0 0 22px rgba(0,0,0,.45);display:flex;gap:16px;align-items:center;justify-content:space-between;
  text-shadow:0 0 1px rgba(255,255,255,.5),0 0 8px rgba(255,255,255,.12);font-family:var(--hand);}
.t-links{min-width:0}
.t-klein{font-size:1.15em;opacity:.85;letter-spacing:.5px}
.t-name{font-size:2.5em;line-height:1.05;margin:2px 0 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.t-name u{text-decoration:none;border-bottom:2px solid rgba(255,255,255,.55);border-radius:2px}
.t-datum{font-size:1.15em;opacity:.8}
.t-rechts{flex:0 0 auto;text-align:center}
.kreis{width:92px;height:92px;border:2.5px solid rgba(255,255,255,.75);border-radius:50% 46% 52% 48%;display:flex;flex-direction:column;
  align-items:center;justify-content:center;transform:rotate(-4deg)}
.kreis b{font-size:2.3em;line-height:1;font-weight:400}
.kreis span{font-size:1.05em}
.rotkreide{color:#ff9a9a;font-size:1.05em;margin-top:6px}
.stern{width:104px;height:104px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff59d,#fbc02d 70%);
  color:#6d4c00;text-shadow:none;display:flex;flex-direction:column;align-items:center;justify-content:center;
  box-shadow:0 0 0 4px #fff8e1,0 0 0 6px #f9a825,0 4px 10px rgba(0,0,0,.35);transform:rotate(8deg);font-size:1.05em;line-height:1.05}
.stern ha-icon{--mdc-icon-size:34px;color:#e65100}
.ablage{position:absolute;left:-9px;right:-9px;bottom:-9px;height:13px;
  background:linear-gradient(#b07a45,#7a4e25);border-radius:0 0 8px 8px;box-shadow:0 -1px 2px rgba(0,0,0,.3)}
.kreide{position:absolute;bottom:2px;height:6px;border-radius:3px;box-shadow:0 1px 1px rgba(0,0,0,.25)}
.k1{left:18%;width:34px;background:#fafafa}.k2{left:24%;width:22px;background:#fff59d}.k3{left:28%;width:18px;background:#f8bbd0}
.schwamm{position:absolute;right:12%;bottom:2px;width:46px;height:12px;border-radius:3px;
  background:linear-gradient(#5d4037 0 40%,#ffd54f 40%);box-shadow:0 1px 2px rgba(0,0,0,.3)}

/* ---------- Papier ---------- */
.papier{padding:16px 16px 10px;background-color:var(--papier);
  background-image:linear-gradient(var(--karo) 1px,transparent 1px),linear-gradient(90deg,var(--karo) 1px,transparent 1px);
  background-size:20px 20px;background-position:-1px -1px}
h3{font-family:var(--hand);font-weight:400;font-size:1.6em;margin:6px 2px 10px;display:flex;align-items:center;gap:8px}
h3 .mark{background:linear-gradient(transparent 58%,rgba(255,235,59,.7) 58%,rgba(255,235,59,.7) 92%,transparent 92%);padding:0 4px}
h3 .hinweis{margin-left:auto;font-size:.6em;color:#7b8794;font-family:var(--hand)}

/* ---------- Stundenplan ---------- */
.blatt{position:relative;background:#fff;border-radius:6px;padding:12px 10px 10px;margin:0 2px 18px;
  box-shadow:0 1px 2px rgba(0,0,0,.12),0 6px 14px rgba(0,0,0,.08)}
.tape{position:absolute;top:-4px;width:64px;height:18px;z-index:1;background:rgba(255,224,130,.75);box-shadow:0 1px 1px rgba(0,0,0,.08)}
.tape.l{left:-16px;transform:rotate(-38deg)}.tape.r{right:-16px;transform:rotate(38deg);background:rgba(144,202,249,.7)}
.scroll{overflow-x:auto}
table{width:100%;min-width:480px;border-collapse:separate;border-spacing:5px}
th{font-weight:400;font-family:var(--hand);font-size:1.25em;padding:2px 0 4px;color:#455a64}
th small{display:block;font-size:.72em;color:#90a4ae}
th.heute span.tg{display:inline-block;border:2.5px solid var(--rot);border-radius:48% 52% 45% 55%;padding:0 9px;transform:rotate(-3deg);color:var(--rot)}
td.nr{width:26px;text-align:center;font-family:var(--hand);font-size:1.2em;color:#90a4ae}
td{padding:0;height:42px}
td.vorbei .zelle,td.vorbei.frei{opacity:.45}
td.frei{border:1.5px dashed #e3e8ee;border-radius:8px}
.zelle{position:relative;width:100%;height:100%;min-height:42px;border:none;border-radius:8px;cursor:pointer;
  background:var(--ft2);border-left:5px solid var(--f);display:flex;align-items:center;gap:6px;padding:4px 6px;
  text-align:left;font-size:.92em;font-weight:600;color:#263238;transition:transform .12s ease,box-shadow .12s ease}
.zelle:hover{transform:translateY(-1px);box-shadow:0 3px 8px rgba(0,0,0,.12)}
.zelle ha-icon{--mdc-icon-size:18px;color:var(--f);flex:0 0 auto}
.zelle .n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.zelle .ab{display:none}
.hw{position:absolute;top:-7px;right:-6px;min-width:22px;height:22px;border-radius:11px;background:#ffca28;color:#4e342e;
  display:flex;align-items:center;justify-content:center;gap:1px;font-size:.78em;font-weight:700;padding:0 4px;
  box-shadow:0 1px 3px rgba(0,0,0,.3);border:2px solid #fff}
.hw ha-icon{--mdc-icon-size:12px;color:#4e342e}
.legende{display:flex;flex-wrap:wrap;gap:6px 12px;margin:8px 4px 0;font-size:.82em;color:#607d8b}
.legende span{display:inline-flex;align-items:center;gap:5px}
.legende i{width:11px;height:11px;border-radius:3px;background:var(--f);display:inline-block}

/* ---------- Hefte ---------- */
.hefte{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:16px;margin:0 2px}
.heft{background:#fff;border-radius:6px 10px 10px 6px;overflow:hidden;
  box-shadow:0 1px 2px rgba(0,0,0,.15),0 8px 16px rgba(0,0,0,.08);display:flex;flex-direction:column}
.umschlag{position:relative;background:var(--f);color:var(--fc);padding:12px 12px 12px 22px;display:flex;align-items:center;gap:10px;
  box-shadow:inset 9px 0 0 rgba(0,0,0,.16)}
.umschlag::before{content:"";position:absolute;left:3px;top:6px;bottom:6px;width:3px;
  background:repeating-linear-gradient(transparent 0 7px,rgba(255,255,255,.55) 7px 11px)}
.umschlag>ha-icon{--mdc-icon-size:26px;color:var(--fc);opacity:.95}
.etikett{flex:1;min-width:0;background:#fff;color:#263445;border-radius:6px;padding:3px 10px;font-family:var(--hand);font-size:1.35em;
  box-shadow:0 1px 2px rgba(0,0,0,.25);display:flex;align-items:center;gap:8px}
.etikett .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.etikett .zahl{margin-left:auto;font-size:.75em;background:var(--ft2);border-radius:10px;padding:0 8px}
.plus{width:34px;height:34px;border-radius:50%;border:2px solid currentColor;background:rgba(255,255,255,.15);cursor:pointer;
  display:flex;align-items:center;justify-content:center;color:var(--fc);flex:0 0 auto;padding:0}
.plus ha-icon{--mdc-icon-size:20px}
.seite{position:relative;padding:4px 10px 6px 46px;flex:1}
.seite::before{content:"";position:absolute;left:34px;top:0;bottom:0;width:4px;border-left:1.5px solid #f2a3a3;border-right:1.5px solid #f2a3a3}
.zeile{display:flex;align-items:flex-start;gap:10px;padding:9px 0 8px;border-bottom:1.5px solid #d7e6f4;position:relative}
.zeile:last-child{border-bottom:none}
.haken{position:absolute;left:-40px;top:8px;width:24px;height:24px;border:2.2px solid #455a64;border-radius:4px 5px 3px 6px;
  background:#fff;cursor:pointer;padding:0;transform:rotate(-3deg);display:flex;align-items:center;justify-content:center}
.haken ha-icon{--mdc-icon-size:22px;color:var(--f);opacity:0;transform:scale(.4);transition:all .2s ease}
.haken.an ha-icon,.haken:hover ha-icon{opacity:1;transform:scale(1)}
.haken:hover ha-icon{opacity:.35}
.haken.an:hover ha-icon{opacity:1}
.z-text{flex:1;min-width:0;cursor:pointer;font-family:var(--hand);font-size:1.3em;line-height:1.25;word-wrap:break-word}
.z-notiz{font-family:inherit;font-size:.78em;color:#6b7c8d;margin-top:2px}
.z-notiz ha-icon{--mdc-icon-size:14px;vertical-align:-2px;color:#90a4ae}
.chip{flex:0 0 auto;font-size:.76em;font-weight:700;border-radius:999px;padding:3px 9px;white-space:nowrap;cursor:pointer;margin-top:2px}
.k-ueberfaellig{background:#fdecea;color:#c62828;box-shadow:inset 0 0 0 1.5px #ef9a9a}
.k-heute{background:#fff0e0;color:#d35400;box-shadow:inset 0 0 0 1.5px #ffcc80}
.k-morgen{background:#fff8d6;color:#8a6d00;box-shadow:inset 0 0 0 1.5px #ffe082}
.k-spaeter{background:#eef3f8;color:#546e7a}
.k-ohne{background:#f1f1f1;color:#888}
.zeile.weg{opacity:.5}
.zeile.weg .z-text{text-decoration:line-through;text-decoration-color:var(--f);text-decoration-thickness:2px}

/* ---------- Leer ---------- */
.leer{display:flex;align-items:center;gap:18px;justify-content:center;padding:22px 10px;margin:0 2px;background:#fff;border-radius:8px;
  box-shadow:0 1px 2px rgba(0,0,0,.12)}
.sticker{width:84px;height:84px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff59d,#fbc02d 70%);
  display:flex;align-items:center;justify-content:center;border:3px dashed #fff;box-shadow:0 0 0 3px #f9a825,0 4px 10px rgba(0,0,0,.2);transform:rotate(-8deg)}
.sticker ha-icon{--mdc-icon-size:46px;color:#e65100}
.leer .hand{font-size:1.7em;line-height:1.1}
.leer small{display:block;font-size:.6em;color:#7b8794}

/* ---------- Erledigt ---------- */
details.erledigt{margin:16px 2px 4px;background:rgba(255,255,255,.85);border-radius:8px;padding:6px 12px;box-shadow:0 1px 2px rgba(0,0,0,.1)}
details.erledigt summary{cursor:pointer;font-family:var(--hand);font-size:1.25em;color:#2e7d32;list-style:none;display:flex;align-items:center;gap:6px}
details.erledigt summary::-webkit-details-marker{display:none}
details.erledigt .seite{padding-left:46px}

/* ---------- Bleistift ---------- */
.stift-wrap{display:flex;justify-content:center;padding:18px 0 8px}
.stift{display:flex;align-items:stretch;height:48px;border:none;background:none;padding:0;cursor:pointer;
  filter:drop-shadow(0 4px 4px rgba(0,0,0,.25));transition:transform .15s ease}
.stift:hover{transform:translateX(5px) rotate(-1deg)}
.stift:active{transform:translateX(9px)}
.radierer{width:24px;background:linear-gradient(#f8bbd0,#f48fb1);border-radius:9px 0 0 9px}
.zwinge{width:16px;background:repeating-linear-gradient(90deg,#90a4ae 0 3px,#cfd8dc 3px 6px)}
.koerper{display:flex;align-items:center;gap:8px;padding:0 20px;color:#4e342e;font-family:var(--hand);font-size:1.4em;
  background:linear-gradient(#ffe082 0 30%,#ffca28 30% 68%,#ffb300 68%)}
.koerper ha-icon{--mdc-icon-size:22px}
.spitze{position:relative;width:0;height:0;border-top:24px solid transparent;border-bottom:24px solid transparent;border-left:32px solid #f3d3a8}
.spitze::after{content:"";position:absolute;left:-12px;top:-7px;border-top:7px solid transparent;border-bottom:7px solid transparent;border-left:12px solid #37474f}

/* ---------- Dialog ---------- */
.overlay{position:fixed;inset:0;z-index:999;background:rgba(20,30,40,.45);display:flex;align-items:center;justify-content:center;padding:14px;
  animation:fade .15s ease}
@keyframes fade{from{opacity:0}to{opacity:1}}
.block{position:relative;width:min(520px,100%);max-height:calc(100vh - 28px);overflow:auto;background:#fff;border-radius:8px;
  box-shadow:0 12px 40px rgba(0,0,0,.35);animation:rein .2s ease;color:var(--tinte)}
@keyframes rein{from{transform:translateY(16px) rotate(-1deg);opacity:0}to{transform:none;opacity:1}}
.spirale{height:26px;background:#ef5350;display:flex;justify-content:space-around;align-items:center;padding:0 18px}
.spirale i{width:12px;height:12px;border-radius:50%;background:#fff;box-shadow:inset 0 2px 2px rgba(0,0,0,.35)}
.b-inhalt{padding:14px 18px 16px;background-image:linear-gradient(transparent 31px,#e4eef8 32px);background-size:100% 32px}
.b-inhalt h4{font-family:var(--hand);font-weight:400;font-size:1.8em;margin:0 0 8px}
.lbl{display:block;font-family:var(--hand);font-size:1.2em;margin:10px 0 5px;color:#455a64}
.wahl{display:flex;flex-wrap:wrap;gap:7px}
.wahl button{border:2px solid var(--f);background:var(--ft);border-radius:999px;padding:5px 11px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;font-weight:600;font-size:.9em}
.wahl button ha-icon{--mdc-icon-size:16px;color:var(--f)}
.wahl button.an{background:var(--f);color:var(--fc)}
.wahl button.an ha-icon{color:var(--fc)}
textarea,input{width:100%;box-sizing:border-box;border:2px solid #cfd8dc;border-radius:8px;padding:9px 11px;font:inherit;font-size:1em;background:#fff;color:var(--tinte)}
textarea{font-family:var(--hand);font-size:1.35em;min-height:70px;resize:vertical}
textarea:focus,input:focus{outline:none;border-color:#42a5f5;box-shadow:0 0 0 3px rgba(66,165,245,.2)}
.reihe{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.reihe input{flex:1 1 150px;width:auto}
.schnell{border:1.5px solid #b0bec5;background:#f5f7f9;border-radius:999px;padding:5px 10px;cursor:pointer;font-size:.85em}
.schnell.an{background:#263445;color:#fff;border-color:#263445}
.tipp{font-size:.82em;color:#78909c;margin-top:4px}
.aktionen{display:flex;gap:10px;margin-top:16px;align-items:center}
.aktionen .rechts{margin-left:auto;display:flex;gap:10px}
.knopf{border:none;border-radius:10px;padding:10px 16px;cursor:pointer;font-weight:700;font-size:.95em;display:inline-flex;align-items:center;gap:6px}
.knopf ha-icon{--mdc-icon-size:18px}
.k-ab{background:#eceff1;color:#455a64}
.k-ok{background:#2e7d32;color:#fff;box-shadow:0 2px 0 #1b5e20}
.k-weg{background:#fff;color:#c62828;border:2px solid #ef9a9a}
.k-weg.sicher{background:#c62828;color:#fff;border-color:#c62828}
.fehler{color:#c62828;font-size:.9em;margin-top:8px}
.wackel{animation:wackel .35s}
@keyframes wackel{25%{transform:translateX(-6px)}50%{transform:translateX(6px)}75%{transform:translateX(-3px)}}

/* ---------- Feier ---------- */
.feier{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.feier i{position:absolute;top:-20px;font-style:normal;font-size:22px;animation:fall 2.4s ease-in forwards}
@keyframes fall{to{transform:translateY(420px) rotate(320deg);opacity:0}}

.hinweisbox{padding:18px;font-size:.95em}
/* ---------- Schul-Look: Kinder-Reiter, Tests, Packliste, Ferien ---------- */
.tabs{display:flex;gap:6px;margin:12px 14px -12px;flex-wrap:wrap;position:relative;z-index:1}
.tab{border:none;border-radius:10px 10px 0 0;padding:6px 16px 14px;font-family:var(--hand);font-size:1.2em;background:#e9e2cc;color:#5d4a2c;cursor:pointer;box-shadow:inset 0 -6px 8px -6px rgba(0,0,0,.2)}
.tab.an{background:linear-gradient(#a77443,#8d5e32);color:#fff}
.zettel-reihe{display:flex;flex-wrap:wrap;gap:18px;margin:6px 4px 20px;align-items:flex-start}
.postit{position:relative;background:linear-gradient(#fff59d,#fff176);padding:16px 16px 14px;min-width:210px;max-width:340px;box-shadow:0 10px 16px -8px rgba(0,0,0,.3);transform:rotate(-1.5deg);font-family:var(--hand);font-size:1.15em;color:#3e3a1a}
.postit::before{content:"";position:absolute;top:-9px;left:50%;width:70px;height:18px;margin-left:-35px;background:rgba(255,255,255,.55);box-shadow:0 1px 2px rgba(0,0,0,.1);transform:rotate(2deg)}
.postit h5{margin:0 0 6px;font-weight:400;font-size:1.3em}
.postit .pk{background:none;border:none;padding:2px 0;font:inherit;color:inherit;display:flex;gap:8px;align-items:center;cursor:pointer;text-align:left}
.postit .pk::before{content:"☐";font-family:"DejaVu Sans",sans-serif}
.postit .pk.an{text-decoration:line-through;opacity:.55}
.postit .pk.an::before{content:"☑"}
.postit .pk .dot{display:none}
.testkarten{display:flex;flex-wrap:wrap;gap:12px}
.testkarte{background:#fff;border:2px solid var(--f);border-radius:8px;padding:10px 14px 10px 10px;display:flex;gap:12px;align-items:center;box-shadow:0 6px 12px -6px rgba(0,0,0,.25);cursor:pointer;transform:rotate(.8deg);position:relative;min-width:200px}
.testkarte:nth-child(even){transform:rotate(-.8deg)}
.testkarte .tg{font-family:var(--hand);font-size:2.1em;color:#c62828;line-height:.9;text-align:center;min-width:44px}
.testkarte .tg small{display:block;font-size:.42em}
.testkarte .tx{font-family:var(--hand);font-size:1.2em;line-height:1.15}
.testkarte .tx small{display:block;font-size:.75em;color:#78909c}
.testkarte .stempel{position:absolute;top:-10px;right:-8px;border:2px solid #c62828;color:#c62828;font-weight:900;font-size:.7em;padding:1px 6px;border-radius:4px;transform:rotate(12deg);background:#fff;letter-spacing:.08em}
td.ferien-zelle{border:1.5px dashed #cfd8dc;border-radius:8px;background:repeating-linear-gradient(135deg,#f3f6f9 0 8px,#fff 8px 16px);text-align:center;font-family:var(--hand);color:#78909c;font-size:1.1em}
.ab-badge{font-family:var(--hand);background:#263445;color:#fff;border-radius:6px;padding:0 8px;font-size:.62em;margin-left:6px}
.tafel .ferien{color:#fff59d;font-size:1.05em;margin-top:6px}
.art-wahl{display:inline-flex;border-radius:12px;padding:3px;background:#eceff1;gap:3px}
.art-wahl button{border:none;background:transparent;border-radius:9px;padding:6px 12px;font-weight:700;cursor:pointer;color:#455a64}
.art-wahl button.an{background:#fff;color:#263445;box-shadow:0 2px 6px rgba(0,0,0,.15)}
/* =====================================================================
   Modernes Design: "glas" (dunkel, edel) und "hell" (verspielt, hochwertig)
   ===================================================================== */
.mx{--r:22px;--gap:14px;position:relative;overflow:hidden;border-radius:var(--ha-card-border-radius,22px);isolation:isolate;
  font-family:"HA Jakarta","Plus Jakarta Sans",Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
.mx.glas{--bg:#0b1022;--txt:#eef1ff;--txt2:rgba(226,232,255,.66);--txt3:rgba(226,232,255,.42);
  --panel:rgba(255,255,255,.065);--panel2:rgba(255,255,255,.11);--rand:rgba(255,255,255,.12);--rand2:rgba(255,255,255,.22);
  --schatten:0 10px 30px -12px rgba(0,0,0,.6);--akzent:#8b7bff;--akzent2:#38d4ff;--ok:#3ee39a;--warn:#ffb547;--bad:#ff6b8b;
  background:radial-gradient(120% 90% at 0% 0%,#1b1f4b 0%,transparent 55%),radial-gradient(90% 80% at 100% 100%,#0e2a46 0%,transparent 60%),var(--bg);color:var(--txt)}
.mx.hell{--bg:#f6f4ff;--txt:#23204a;--txt2:#6b6894;--txt3:#a3a0c4;
  --panel:#ffffff;--panel2:#f3f1ff;--rand:rgba(110,90,220,.10);--rand2:rgba(110,90,220,.22);
  --schatten:0 14px 34px -16px rgba(90,70,200,.35),0 2px 6px -2px rgba(90,70,200,.12);--akzent:#7b5cff;--akzent2:#ff7ac6;--ok:#1fbf7a;--warn:#ff9f1c;--bad:#ff4d6d;
  font-family:"HA Nunito",Nunito,"Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  background:radial-gradient(90% 70% at 0% 0%,#ffe9f6 0%,transparent 60%),radial-gradient(80% 70% at 100% 10%,#e4f3ff 0%,transparent 60%),radial-gradient(80% 60% at 50% 100%,#efe9ff 0%,transparent 65%),var(--bg);color:var(--txt)}

/* Lebendiger Hintergrund: weiche Lichtflecken, die langsam wandern */
.mx-bg{position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:hidden}
.mx-bg i{position:absolute;width:46%;aspect-ratio:1;border-radius:50%;opacity:.55;will-change:transform}
.glas .mx-bg i:nth-child(1){left:-10%;top:-12%;background:radial-gradient(circle,rgba(139,123,255,.55),transparent 65%);animation:schweb1 22s ease-in-out infinite alternate}
.glas .mx-bg i:nth-child(2){right:-14%;top:18%;background:radial-gradient(circle,rgba(56,212,255,.38),transparent 65%);animation:schweb2 26s ease-in-out infinite alternate}
.glas .mx-bg i:nth-child(3){left:30%;bottom:-24%;background:radial-gradient(circle,rgba(255,107,180,.28),transparent 65%);animation:schweb3 30s ease-in-out infinite alternate}
.hell .mx-bg i:nth-child(1){left:-8%;top:-10%;background:radial-gradient(circle,rgba(255,170,220,.55),transparent 65%);animation:schweb1 24s ease-in-out infinite alternate}
.hell .mx-bg i:nth-child(2){right:-12%;top:10%;background:radial-gradient(circle,rgba(140,200,255,.55),transparent 65%);animation:schweb2 28s ease-in-out infinite alternate}
.hell .mx-bg i:nth-child(3){left:35%;bottom:-25%;background:radial-gradient(circle,rgba(190,160,255,.5),transparent 65%);animation:schweb3 32s ease-in-out infinite alternate}
@keyframes schweb1{to{transform:translate(18%,14%) scale(1.15)}}
@keyframes schweb2{to{transform:translate(-16%,10%) scale(.9)}}
@keyframes schweb3{to{transform:translate(-12%,-16%) scale(1.2)}}

.mx-in{position:relative;padding:16px;display:flex;flex-direction:column;gap:var(--gap);box-sizing:border-box}
.mx-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--gap)}
.col-a,.col-b{display:flex;flex-direction:column;gap:var(--gap);min-width:0}
@container (min-width:760px){.mx:not(.fit) .mx-grid{grid-template-columns:minmax(0,1fr) minmax(0,1.15fr)}}

/* Flächen */
.pn{background:var(--panel);border:1px solid var(--rand);border-radius:var(--r);box-shadow:var(--schatten);padding:16px;position:relative}
.glas .pn{-webkit-backdrop-filter:blur(18px) saturate(140%);backdrop-filter:blur(18px) saturate(140%);
  background:linear-gradient(160deg,rgba(255,255,255,.10),rgba(255,255,255,.035))}
.glas .pn::before{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;padding:1px;
  background:linear-gradient(140deg,rgba(255,255,255,.35),rgba(255,255,255,0) 40%,rgba(255,255,255,0) 70%,rgba(255,255,255,.12));
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
.pn h4{margin:0 0 12px;font-size:.78em;letter-spacing:.12em;text-transform:uppercase;color:var(--txt2);font-weight:700;display:flex;align-items:center;gap:8px}
.pn h4 .rechts{margin-left:auto;letter-spacing:0;text-transform:none;font-weight:600;font-size:1.05em;color:var(--txt3)}
.pn h4 ha-icon{--mdc-icon-size:16px;color:var(--akzent)}

/* Kinder-Umschalter */
.kids{display:flex;gap:8px;flex-wrap:wrap}
.kid{display:flex;align-items:center;gap:8px;border:1px solid var(--rand);background:var(--panel);color:var(--txt);border-radius:999px;padding:5px 14px 5px 5px;cursor:pointer;font-weight:700;font-size:.92em;transition:transform .2s cubic-bezier(.22,1,.36,1),background .2s}
.glas .kid{-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
.kid:hover{transform:translateY(-1px)}
.kid .av{width:28px;height:28px;font-size:.85em}
.kid.an{background:linear-gradient(135deg,var(--akzent),var(--akzent2));color:#fff;border-color:transparent;box-shadow:0 8px 20px -8px var(--akzent)}
.kid .n{opacity:.7;font-weight:600}

/* Kopfbereich */
.hero{display:flex;align-items:center;gap:16px;padding:18px 20px}
.av{width:58px;height:58px;border-radius:50%;flex:0 0 auto;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1.5em;color:#fff;
  background:conic-gradient(from 210deg,var(--akzent),var(--akzent2),var(--akzent));box-shadow:0 10px 24px -10px var(--akzent),inset 0 0 0 3px rgba(255,255,255,.25)}
.hero-t{flex:1;min-width:0}
.gruss{font-size:.85em;color:var(--txt2);font-weight:600}
.hname{font-size:1.9em;font-weight:800;letter-spacing:-.02em;line-height:1.1;margin:1px 0 3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.glas .hname{background:linear-gradient(90deg,#fff,#cfd3ff 60%,#9fe6ff);-webkit-background-clip:text;background-clip:text;color:transparent}
.hstat{font-size:.88em;color:var(--txt2);display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.pill{display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:3px 10px;font-size:.82em;font-weight:700;background:var(--panel2);border:1px solid var(--rand)}
.pill.ok{color:var(--ok)}.pill.warn{color:var(--warn)}.pill.bad{color:var(--bad)}
.pill ha-icon{--mdc-icon-size:14px}

/* Fortschrittsring */
.ring{position:relative;width:86px;height:86px;flex:0 0 auto}
.ring svg{width:100%;height:100%;transform:rotate(-90deg);overflow:visible}
.ring .spur{fill:none;stroke:var(--panel2);stroke-width:9}
.ring .wert{fill:none;stroke:url(#mxVerlauf);stroke-width:9;stroke-linecap:round;transition:stroke-dashoffset 1.1s cubic-bezier(.22,1,.36,1);filter:drop-shadow(0 0 6px var(--akzent))}
.hell .ring .wert{filter:none}
.ring .mitte{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}
.ring .mitte b{font-size:1.45em;font-weight:800}
.ring .mitte span{font-size:.68em;color:var(--txt2);margin-top:3px;font-weight:700;text-transform:uppercase;letter-spacing:.08em}
.ring.voll .mitte b{color:var(--ok)}

/* Ferien-Banner */
.frei-banner{display:flex;align-items:center;gap:14px;padding:14px 18px;background:linear-gradient(120deg,rgba(255,196,71,.22),rgba(255,120,170,.18));border-color:rgba(255,196,71,.35)}
.hell .frei-banner{background:linear-gradient(120deg,#fff4d6,#ffe3f1)}
.frei-banner .emo{font-size:2em;animation:wipp 3s ease-in-out infinite}
.frei-banner b{display:block;font-size:1.05em}
.frei-banner span{font-size:.85em;color:var(--txt2)}
@keyframes wipp{50%{transform:rotate(-8deg) translateY(-2px)}}

/* Aufgaben */
.liste{display:flex;flex-direction:column;gap:8px}
.it{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:16px;background:var(--panel2);border:1px solid transparent;position:relative;
  transition:transform .25s cubic-bezier(.22,1,.36,1),background .2s,opacity .35s,max-height .45s cubic-bezier(.22,1,.36,1),padding .45s,margin .45s;max-height:200px}
.it::before{content:"";position:absolute;left:0;top:10px;bottom:10px;width:4px;border-radius:0 4px 4px 0;background:var(--f);box-shadow:0 0 12px var(--f)}
.hell .it::before{box-shadow:none}
.it:hover{transform:translateX(2px);border-color:var(--rand)}
.it.weg{opacity:0;max-height:0;padding-top:0;padding-bottom:0;margin:-4px 0;transform:translateX(30px) scale(.97)}
.chk{width:28px;height:28px;flex:0 0 auto;border-radius:50%;border:2px solid var(--rand2);background:transparent;cursor:pointer;padding:0;position:relative;display:flex;align-items:center;justify-content:center;
  transition:transform .2s cubic-bezier(.34,1.56,.64,1),background .25s,border-color .25s;color:#fff}
.chk:hover{border-color:var(--f);transform:scale(1.08)}
.chk svg{width:16px;height:16px;stroke:currentColor;stroke-width:3.2;fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:24;stroke-dashoffset:24;transition:stroke-dashoffset .35s .05s ease-out}
.chk.an{background:var(--f);border-color:var(--f);transform:scale(1.12);box-shadow:0 0 0 6px color-mix(in srgb,var(--f) 22%,transparent)}
.chk.an svg{stroke-dashoffset:0}
.funke{position:absolute;left:50%;top:50%;width:6px;height:6px;border-radius:50%;background:var(--f);pointer-events:none;animation:funke .6s ease-out forwards}
@keyframes funke{from{transform:translate(-50%,-50%) scale(1);opacity:1}to{transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(.2);opacity:0}}
.it-t{flex:1;min-width:0;cursor:pointer}
.it-t .a{font-weight:700;font-size:.98em;line-height:1.3;word-wrap:break-word}
.it-t .m{display:flex;align-items:center;gap:6px;font-size:.78em;color:var(--txt2);margin-top:3px;flex-wrap:wrap}
.it-t .m ha-icon{--mdc-icon-size:13px}
.dot{width:8px;height:8px;border-radius:50%;background:var(--f);box-shadow:0 0 8px var(--f);flex:0 0 auto}
.hell .dot{box-shadow:none}
.due{font-size:.74em;font-weight:800;border-radius:999px;padding:4px 10px;white-space:nowrap;flex:0 0 auto;background:var(--panel);border:1px solid var(--rand);color:var(--txt2)}
.due.k-ueberfaellig{color:#fff;background:linear-gradient(135deg,#ff5e7e,#ff3d5a);border-color:transparent;box-shadow:0 6px 16px -6px #ff3d5a}
.due.k-heute{color:#fff;background:linear-gradient(135deg,#ffb547,#ff8a3d);border-color:transparent}
.due.k-morgen{color:var(--warn);border-color:color-mix(in srgb,var(--warn) 45%,transparent)}
.leer2{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:18px 6px 10px}
.leer2 .gross{font-size:2.6em;animation:huepf 2.4s cubic-bezier(.34,1.56,.64,1) infinite}
.leer2 b{font-size:1.15em}
.leer2 span{color:var(--txt2);font-size:.88em}
@keyframes huepf{0%,100%{transform:translateY(0)}40%{transform:translateY(-8px) rotate(-6deg)}60%{transform:translateY(0) rotate(4deg)}}

/* Gruppen später */
.gruppe{margin-top:4px}
.gruppe+.gruppe{margin-top:12px}
.gkopf{display:flex;align-items:center;gap:8px;font-weight:800;font-size:.9em;margin:0 2px 8px}
.gkopf ha-icon{--mdc-icon-size:18px;color:var(--f)}
.gkopf .z{margin-left:auto;font-size:.8em;color:var(--txt3);font-weight:700}
.gkopf .plus2{width:26px;height:26px;border-radius:50%;border:1px solid var(--rand2);background:transparent;color:var(--txt2);cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;transition:all .2s}
.gkopf .plus2:hover{background:var(--f);color:#fff;border-color:var(--f);transform:rotate(90deg)}
.gkopf .plus2 ha-icon{--mdc-icon-size:16px;color:inherit}

/* Tests */
.tests{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}
.tst{display:flex;align-items:center;gap:12px;padding:12px;border-radius:18px;background:linear-gradient(135deg,color-mix(in srgb,var(--f) 26%,transparent),color-mix(in srgb,var(--f) 8%,transparent));
  border:1px solid color-mix(in srgb,var(--f) 40%,transparent);cursor:pointer;transition:transform .25s cubic-bezier(.22,1,.36,1)}
.tst:hover{transform:translateY(-2px)}
.cd{width:52px;height:52px;border-radius:16px;flex:0 0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--f);color:#fff;line-height:1;box-shadow:0 8px 18px -8px var(--f)}
.cd b{font-size:1.35em;font-weight:800}
.cd span{font-size:.62em;font-weight:800;text-transform:uppercase;letter-spacing:.06em;margin-top:2px;opacity:.9}
.tst.bald .cd{animation:puls 1.8s ease-in-out infinite}
@keyframes puls{50%{box-shadow:0 0 0 7px color-mix(in srgb,var(--f) 25%,transparent)}}
.tst .tt{font-weight:800;font-size:.95em}
.tst .ts{font-size:.8em;color:var(--txt2);margin-top:2px}

/* Packliste */
.pack{display:flex;flex-wrap:wrap;gap:8px}
.pk{display:inline-flex;align-items:center;gap:7px;padding:7px 12px;border-radius:12px;background:var(--panel2);border:1px solid var(--rand);font-weight:700;font-size:.88em;cursor:pointer;transition:all .25s cubic-bezier(.34,1.56,.64,1);color:var(--txt)}
.pk .dot{width:9px;height:9px}
.pk.an{opacity:.45;text-decoration:line-through}
.pk.an .dot{background:var(--ok);box-shadow:none}
.pk:active{transform:scale(.94)}

/* Stundenplan */
.wo{display:grid;grid-template-columns:22px repeat(5,minmax(0,1fr));gap:6px}
.wo .kopf{text-align:center;font-size:.75em;font-weight:800;color:var(--txt2);padding:4px 0 6px;border-radius:12px;line-height:1.25}
.wo .kopf small{display:block;font-weight:600;color:var(--txt3);font-size:.9em}
.wo .kopf.heute{color:#fff;background:linear-gradient(135deg,var(--akzent),var(--akzent2));box-shadow:0 8px 18px -10px var(--akzent)}
.wo .kopf.heute small{color:rgba(255,255,255,.8)}
.wo .nr{font-size:.72em;color:var(--txt3);font-weight:800;display:flex;align-items:center;justify-content:center}
.zl{position:relative;min-height:36px;border-radius:12px;border:1px solid color-mix(in srgb,var(--f) 35%,transparent);
  background:linear-gradient(160deg,color-mix(in srgb,var(--f) 34%,transparent),color-mix(in srgb,var(--f) 14%,transparent));
  display:flex;align-items:center;gap:5px;padding:4px 7px;font-size:.8em;font-weight:700;color:var(--txt);cursor:pointer;overflow:hidden;
  transition:transform .2s cubic-bezier(.22,1,.36,1),box-shadow .2s}
.hell .zl{background:color-mix(in srgb,var(--f) 16%,#fff);border-color:color-mix(in srgb,var(--f) 30%,transparent)}
.zl:hover{transform:translateY(-1px) scale(1.02);box-shadow:0 8px 18px -10px var(--f)}
.zl ha-icon{--mdc-icon-size:15px;color:var(--f);flex:0 0 auto}
.glas .zl ha-icon{color:color-mix(in srgb,var(--f) 70%,#fff)}
.zl .n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.zl .ab2{display:none}
.due-m{display:none}
.wo .kopf.neue-woche{position:relative}
.wo .kopf.neue-woche::before{content:"";position:absolute;left:0;top:8px;bottom:8px;width:2px;border-radius:2px;background:var(--akzent);opacity:.7}
.ab-mini{display:inline-block;margin-left:4px;padding:0 5px;border-radius:6px;font-size:.75em;font-weight:800;background:var(--akzent,#2f5fd0);color:#fff;vertical-align:1px}
th.neue-woche{border-left:2px dashed rgba(0,0,0,.25)}
.neu-btn{display:inline-flex;align-items:center;gap:6px;border:none;cursor:pointer;color:#fff;font:inherit;font-weight:800;font-size:.95em;padding:12px 18px;border-radius:16px;
  background:linear-gradient(135deg,var(--akzent),var(--akzent2));box-shadow:0 12px 26px -12px var(--akzent),inset 0 1px 0 rgba(255,255,255,.3);transition:transform .25s cubic-bezier(.34,1.56,.64,1)}
.neu-btn:hover{transform:translateY(-2px)}
.neu-btn ha-icon{--mdc-icon-size:20px}
.zl.leer{background:transparent;border:1px dashed var(--rand);cursor:default}
.zl.leer:hover{transform:none;box-shadow:none}
.zl.vorbei{opacity:.4}
.zl .hw2{position:absolute;top:3px;right:3px;min-width:16px;height:16px;border-radius:8px;background:var(--warn);color:#2a1a00;font-size:.75em;font-weight:900;display:flex;align-items:center;justify-content:center;padding:0 4px;box-shadow:0 0 0 2px var(--bg)}
.frei-spalte{grid-row:span var(--rows);border-radius:12px;display:flex;align-items:center;justify-content:center;text-align:center;padding:6px;font-size:.72em;font-weight:800;color:var(--txt2);
  background:repeating-linear-gradient(135deg,var(--panel2) 0 8px,transparent 8px 16px);border:1px dashed var(--rand2);writing-mode:vertical-rl;transform:rotate(180deg)}
.ab-chip{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:20px;border-radius:7px;background:linear-gradient(135deg,var(--akzent),var(--akzent2));color:#fff;font-size:.82em;font-weight:900;padding:0 6px;letter-spacing:0}
@container (max-width:520px){
  .it>.due{display:none}.due-m{display:inline-flex;font-size:1em;padding:2px 8px;margin-left:4px}
  .pn h4 .rechts:not(:empty){font-size:.95em}
  .wo{grid-template-columns:16px repeat(5,minmax(0,1fr));gap:4px}
  .zl{justify-content:center;padding:4px 2px;flex-direction:column;gap:0;min-height:40px}
  .zl .n{display:none}.zl .ab2{display:block;font-size:.85em}
  .hint-lang{display:none}
  .hero{padding:14px}.av{width:48px;height:48px}.hname{font-size:1.5em}.ring{width:72px;height:72px}
}

/* Erledigt-Knopf und FAB */
.erl2{align-self:flex-start;display:inline-flex;align-items:center;gap:6px;border:1px solid var(--rand);background:var(--panel);color:var(--ok);border-radius:999px;padding:7px 14px;font-weight:800;font-size:.85em;cursor:pointer}
.erl2 ha-icon{--mdc-icon-size:16px}
.fab{position:absolute;right:18px;bottom:18px;width:60px;height:60px;border-radius:20px;border:none;cursor:pointer;color:#fff;z-index:3;
  background:linear-gradient(135deg,var(--akzent),var(--akzent2));box-shadow:0 14px 30px -10px var(--akzent),inset 0 1px 0 rgba(255,255,255,.35);
  display:flex;align-items:center;justify-content:center;transition:transform .3s cubic-bezier(.34,1.56,.64,1)}
.fab ha-icon{--mdc-icon-size:30px;transition:transform .35s cubic-bezier(.34,1.56,.64,1)}
.fab:hover{transform:translateY(-3px) scale(1.04)}
.fab:hover ha-icon{transform:rotate(90deg)}
.fab:active{transform:scale(.94)}
.fab::after{content:"";position:absolute;inset:0;border-radius:inherit;border:2px solid var(--akzent);animation:fabpuls 2.6s ease-out 1.2s 2;opacity:0}
@keyframes fabpuls{0%{opacity:.8;transform:scale(1)}100%{opacity:0;transform:scale(1.5)}}
.mx:not(.fit) .mx-in{padding-bottom:88px}

/* Eingangsanimation nur beim ersten Anzeigen */
.erst .ani{animation:rein .7s cubic-bezier(.22,1,.36,1) both;animation-delay:calc(var(--i,0) * 70ms)}
@keyframes rein{from{opacity:0;transform:translateY(14px) scale(.985)}to{opacity:1;transform:none}}

/* Tablet: alles auf einen Bildschirm */
.mx.fit .fit-in{display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr);align-items:start;gap:var(--gap);padding:16px 18px 16px 16px;transform-origin:0 0}
.mx.fit .fit-in.ohne-kids,.mx.fit.hoch .fit-in.ohne-kids{grid-template-rows:auto minmax(0,1fr)}
.mx.fit.hoch .fit-in{grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr);align-content:start}
.mx.fit .mx-grid{grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);min-height:0;align-self:stretch}
.mx.fit.hoch .mx-grid{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}
.mx.fit .col-a,.mx.fit .col-b{min-height:0;overflow:hidden}
.mx.fit .fab{right:22px;bottom:22px}
.mx.fit .col-b .weitere,.mx.fit .col-a .weitere{flex:1 0 auto}

/* Dialog im modernen Look */
.dlg.glas .block,.dlg.hell .block{border-radius:26px;overflow:hidden;font-family:"HA Jakarta","Plus Jakarta Sans",system-ui,sans-serif}
.dlg.hell .block{font-family:"HA Nunito",Nunito,system-ui,sans-serif}
.dlg.glas .block{background:linear-gradient(160deg,rgba(32,36,72,.92),rgba(16,20,44,.94));color:#eef1ff;border:1px solid rgba(255,255,255,.14);-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px);box-shadow:0 30px 80px -20px rgba(0,0,0,.7)}
.dlg.hell .block{background:#fff;color:#23204a;box-shadow:0 30px 80px -24px rgba(90,70,200,.45)}
.dlg.glas .spirale,.dlg.hell .spirale{display:none}
.dlg.glas .b-inhalt,.dlg.hell .b-inhalt{background:none;padding:22px 22px 20px}
.dlg.glas .b-inhalt h4,.dlg.hell .b-inhalt h4{font-family:inherit;font-weight:800;font-size:1.45em;letter-spacing:-.01em}
.dlg.glas .lbl,.dlg.hell .lbl{font-family:inherit;font-size:.78em;font-weight:800;letter-spacing:.1em;text-transform:uppercase;opacity:.7;margin-top:16px}
.dlg.glas textarea,.dlg.hell textarea{font-family:inherit;font-size:1.05em;font-weight:600}
.dlg.glas textarea,.dlg.glas input{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.14);color:#eef1ff;color-scheme:dark}
.dlg.hell textarea,.dlg.hell input{background:#f6f4ff;border-color:#e4defd}
.dlg.glas .schnell{background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.16);color:#eef1ff}
.dlg.glas .schnell.an,.dlg.hell .schnell.an{background:linear-gradient(135deg,#8b7bff,#38d4ff);border-color:transparent;color:#fff}
.dlg.hell .schnell.an{background:linear-gradient(135deg,#7b5cff,#ff7ac6)}
.dlg.glas .wahl button{background:rgba(255,255,255,.05);color:#eef1ff}
.dlg.glas .wahl button.an,.dlg.hell .wahl button.an{background:var(--f);color:var(--fc)}
.dlg.glas .tipp{color:rgba(226,232,255,.6)}
.dlg.glas .k-ab{background:rgba(255,255,255,.08);color:#eef1ff}
.dlg.glas .k-ok,.dlg.hell .k-ok{background:linear-gradient(135deg,#8b7bff,#38d4ff);box-shadow:0 10px 24px -10px #8b7bff;border-radius:14px}
.dlg.hell .k-ok{background:linear-gradient(135deg,#7b5cff,#ff7ac6);box-shadow:0 10px 24px -10px #7b5cff}
.dlg.glas .k-weg{background:transparent}
.dlg.glas .knopf,.dlg.hell .knopf{border-radius:14px}
.dlg.glas .overlay,.dlg.hell .overlay{background:rgba(6,8,20,.55);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.dlg.glas .block,.dlg.hell .block{animation:sheet .45s cubic-bezier(.22,1,.36,1)}
@keyframes sheet{from{transform:translateY(40px) scale(.96);opacity:0}to{transform:none;opacity:1}}
.dlg.glas .seite::before,.dlg.hell .seite::before{opacity:.25}
.dlg.glas .z-text,.dlg.hell .z-text{font-family:inherit;font-size:1em;font-weight:600}
.dlg.glas .zeile{border-color:rgba(255,255,255,.1)}
.dlg.glas .haken{background:transparent;border-color:rgba(255,255,255,.5)}
.art-wahl{display:inline-flex;border-radius:12px;padding:3px;background:rgba(128,128,160,.15);gap:3px}
.art-wahl button{border:none;background:transparent;border-radius:9px;padding:6px 12px;font-weight:800;font-size:.85em;cursor:pointer;color:inherit;opacity:.7}
.art-wahl button.an{background:#fff;color:#23204a;opacity:1;box-shadow:0 2px 6px rgba(0,0,0,.15)}
.dlg.glas .art-wahl button.an{background:rgba(255,255,255,.9)}

@media (prefers-reduced-motion:reduce){
  .mx *,.mx *::before,.mx *::after,.dlg *{animation:none!important;transition:none!important}
}


/* ---------- Tablet-Ansicht: alles auf einen Bildschirm ---------- */
.fit{position:relative;overflow:hidden;background-color:var(--papier);
  background-image:linear-gradient(var(--karo) 1px,transparent 1px),linear-gradient(90deg,var(--karo) 1px,transparent 1px);
  background-size:20px 20px;background-position:-1px -1px}
.fit-in{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:14px;padding:12px 20px 12px 12px;box-sizing:border-box;transform-origin:0 0}
.fit.hoch .fit-in{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1.15fr) minmax(0,1fr)}
.fit-links,.fit-rechts{display:flex;flex-direction:column;gap:10px;min-height:0;min-width:0}
.fit .rahmen{margin:0;flex:0 0 auto}
.fit .tafel{padding:10px 18px 22px}
.fit .t-name{font-size:2.1em}
.fit .kreis{width:74px;height:74px}.fit .kreis b{font-size:2em}
.fit .stern{width:84px;height:84px;font-size:.95em}.fit .stern ha-icon{--mdc-icon-size:26px}
.fit h3{margin:2px 2px 0}
.fit .blatt{flex:1 1 auto;display:flex;flex-direction:column;margin:8px 2px 2px;min-height:0;padding:10px 8px 8px}
.fit .scroll{flex:1 1 auto;min-height:0;overflow:hidden}
.fit table{height:100%;min-width:0;border-spacing:4px}
.fit td{height:auto}
.fit .zelle{min-height:30px;font-size:.88em}
.fit .legende{display:none}
.fit .r-kopf{display:flex;align-items:center;gap:10px;flex:0 0 auto}
.fit .r-kopf h3{flex:1}
.fit .hefte{display:block;columns:2 210px;column-gap:12px;flex:1 1 auto;min-height:0;overflow:hidden;margin:0 2px;padding-top:2px}
.fit .hefte.eins{columns:1}
.fit .heft{break-inside:avoid;margin-bottom:12px;display:flex}
.fit .umschlag{padding:8px 10px 8px 20px}
.fit .etikett{font-size:1.2em;padding:2px 8px}
.fit .plus{width:30px;height:30px}
.fit .zeile{padding:6px 0 5px;flex-wrap:wrap;row-gap:3px}
.fit .z-text{flex:1 1 150px;overflow-wrap:normal;word-wrap:normal}
.fit .chip{margin-left:auto}
.fit .haken{top:5px;width:22px;height:22px}
.fit .z-text{font-size:1.18em}
.fit .leer{flex:1 1 auto;flex-direction:column;text-align:center}
.fit .stift{height:40px}
.fit .stift .koerper{font-size:1.15em;padding:0 12px}
.fit .stift .radierer{width:18px}.fit .stift .zwinge{width:12px}
.fit .stift .spitze{border-top-width:20px;border-bottom-width:20px;border-left-width:26px}
.fit .stift .spitze::after{left:-10px;top:-6px;border-top-width:6px;border-bottom-width:6px;border-left-width:10px}
.erl-chip{border:none;background:#e8f5e9;color:#2e7d32;border-radius:999px;padding:5px 11px;cursor:pointer;font-family:var(--hand);font-size:1.1em;
  display:inline-flex;align-items:center;gap:4px;box-shadow:inset 0 0 0 1.5px #a5d6a7;white-space:nowrap}
.erl-chip ha-icon{--mdc-icon-size:18px}
.erl-liste .seite{padding-left:46px}
@container (max-width:600px){
  table{min-width:0;border-spacing:3px}
  .zelle{flex-direction:column;justify-content:center;gap:1px;padding:4px 2px;border-left-width:0;border-top:4px solid var(--f);text-align:center;font-size:.85em}
  .zelle .n{display:none}.zelle .ab{display:block}
  td.nr{width:18px;font-size:1em}
  h3 .hinweis{display:none}
  .papier{padding:14px 10px 10px}
  .rahmen{margin:10px 10px 0}
}
@media (max-width:520px){.t-name{font-size:2em}.kreis{width:78px;height:78px}.stern{width:88px;height:88px}.koerper{font-size:1.2em;padding:0 12px}}
`;

class HausaufgabenCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style>${CSS}</style><ha-card><div class="inhalt"></div></ha-card><div class="dlg"></div>`;
    this._inhalt = this.shadowRoot.querySelector(".inhalt");
    this._dlgRoot = this.shadowRoot.querySelector(".dlg");
    this.shadowRoot.addEventListener("click", (e) => this._klick(e));
    this.shadowRoot.addEventListener("input", (e) => this._eingabe(e));
    this.shadowRoot.addEventListener("keydown", (e) => this._taste(e));
    this.shadowRoot.addEventListener("toggle", (e) => {
      if (e.target.classList?.contains("erledigt")) this._erledigtOffen = e.target.open;
    }, true);
    this._erledigtOffen = false;
  }

  static getStubConfig() {
    return {};
  }

  setConfig(config) {
    if (!config) throw new Error(t("entityFehlt"));
    const neu = !this._config || this._config.entity !== config.entity;
    this._config = { stundenplan: true, erledigte: true, ansicht: "auto", abstand: 0, ...config };
    if (neu) {
      this._abmelden();
      this._daten = null;
      this._aktiv = null;
      this._erst = true;
    }
    this._abonnieren();
    this._render();
  }

  set hass(hass) {
    const erstes = !this._hass;
    this._hass = hass;
    const wunsch = this._config?.sprache || hass?.locale?.language || hass?.language || "de";
    const sprache = String(wunsch).toLowerCase().startsWith("de") ? "de" : "en";
    if (sprache !== SPRACHE) {
      SPRACHE = sprache;
      this._render();
    }
    if (erstes) this._abonnieren();
  }

  connectedCallback() {
    this._verbunden = true;
    this._abonnieren();
    if (!this._groesse) {
      this._groesse = () => this._layoutPruefen();
      this._ro = new ResizeObserver(() => this._groesse());
    }
    this._ro.observe(this);
    window.addEventListener("resize", this._groesse);
    setTimeout(() => this._layoutPruefen(), 50);
  }

  disconnectedCallback() {
    this._verbunden = false;
    this._abmelden();
    this._ro?.disconnect();
    window.removeEventListener("resize", this._groesse);
  }

  getCardSize() {
    return 12;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  _abonnieren() {
    if (!this._hass || !this._config || !this._verbunden || this._abo) return;
    this._fehler = null;
    if (!this._config.entity && !this._aktiv) {
      // Ohne feste Liste: das eigene Kind (oder für Eltern das erste) automatisch wählen
      if (this._kinderLaden) return;
      this._kinderLaden = true;
      this._hass.callWS({ type: "hausaufgaben/kinder" }).then((kinder) => {
        this._kinderLaden = false;
        this._kinder = kinder;
        if (!kinder.length) {
          this._fehler = t("keineKinder");
          this._render();
          return;
        }
        let gemerkt = null;
        try { gemerkt = localStorage.getItem("hausaufgaben-kind"); } catch (e) { /* egal */ }
        this._aktiv = (kinder.find((k) => k.entity_id === gemerkt) || kinder[0]).entity_id;
        this._abonnieren();
      }).catch((err) => {
        this._kinderLaden = false;
        this._fehler = err?.message || String(err);
        this._render();
      });
      return;
    }
    const entity = this._config.entity || this._aktiv;
    this._abo = this._hass.connection
      .subscribeMessage((d) => this._neueDaten(d), { type: "hausaufgaben/subscribe", entity_id: entity })
      .catch((err) => {
        this._fehler = err?.code === "unauthorized" ? t("gesperrt") : err?.message || String(err);
        this._abo = null;
        this._render();
      });
  }

  _kindWechseln(entity) {
    if (!entity || entity === this._aktiv) return;
    this._abmelden();
    this._aktiv = entity;
    this._erst = true;
    this._ringAlt = 0;
    try { localStorage.setItem("hausaufgaben-kind", entity); } catch (e) { /* egal */ }
    this._abonnieren();
  }

  _abmelden() {
    if (this._abo) {
      this._abo.then((u) => u && u()).catch(() => {});
      this._abo = null;
    }
  }

  _neueDaten(d) {
    const warFertig = this._daten && this._daten.entity_id === d.entity_id ? this._daten.fertig : null;
    this._daten = d;
    const k = (this._kinder || []).find((x) => x.entity_id === d.entity_id);
    if (k) k.offen = d.offen.length;
    this._render();
    if (this._erst) {
      clearTimeout(this._erstTimer);
      this._erstTimer = setTimeout(() => { this._erst = false; if (this._tablet) this._anpassen(); }, 1500);
    }
    if (this._dlg?.modus === "liste") this._erledigtListe();
    if (warFertig === false && d.fertig && this._geklickt) this._feiern();
  }

  // ------------------------------------------------------------------ Rendern
  _fach(name) {
    if (!name || !this._daten) return null;
    return this._daten.faecher.find((f) => f.name.toLowerCase() === name.toLowerCase()) || null;
  }

  _render() {
    if (!this._config) return;
    if (this._fehler) {
      const hinweis = this._config.entity ? `<br><small>${t("keineListe", esc(this._config.entity))}</small>` : "";
      this._inhalt.innerHTML = `<div class="hinweisbox">⚠️ ${esc(this._fehler)}${hinweis}</div>`;
      return;
    }
    const d = this._daten;
    if (!d) {
      this._inhalt.innerHTML = `<div class="hinweisbox hand" style="font-size:1.4em">${t("laden")}</div>`;
      return;
    }
    const titel = this._config.titel || t("titel");
    this._tablet = this._tabletModus();
    const design = this._design(d);
    if (design !== "schule") {
      this._renderModern(d, design);
      return;
    }
    if (this._tablet) {
      this._renderTablet(d, titel);
      return;
    }
    const darf = d.rechte?.eintragen !== false;
    this._inhalt.innerHTML = `
      ${this._kidsLeiste(false)}
      ${this._tafel(d, titel)}
      <div class="papier">
        ${this._config.stundenplan && d.faecher.length ? this._plan(d) : ""}
        ${this._schulZettel(d)}
        <h3><span class="mark">${t("hausaufgaben")}</span><span class="hinweis">${d.rechte?.bearbeiten !== false ? t("tippenBearbeiten") : ""}</span></h3>
        ${d.offen.length ? this._hefte(d) : this._leer()}
        ${this._config.erledigte && d.erledigt.length ? this._erledigt(d) : ""}
        ${darf ? `<div class="stift-wrap">${this._stift()}</div>` : ""}
      </div>`;
  }

  _stift() {
    return `<button class="stift" data-neu="1" aria-label="${t("eintragenLang")}">
      <span class="radierer"></span><span class="zwinge"></span>
      <span class="koerper"><ha-icon icon="mdi:plus-circle-outline"></ha-icon>${this._tablet ? t("eintragenKurz") : t("eintragenLang")}</span>
      <span class="spitze"></span></button>`;
  }

  // ------------------------------------------------------- Tablet-Ansicht
  _tabletModus() {
    const a = String(this._config.ansicht || "auto").toLowerCase();
    if (a === "tablet") return true;
    if (a === "normal") return false;
    return window.innerWidth >= 700;
  }

  _layoutPruefen() {
    if (!this._daten || !this._config) return;
    if (this._tabletModus() !== !!this._tablet) return this._render();
    if (this._tablet) this._anpassen();
  }

  _renderTablet(d, titel) {
    const hoch = window.innerHeight > window.innerWidth * 1.05;
    const plan = this._config.stundenplan && d.faecher.length ? this._plan(d) : "";
    const erl = this._config.erledigte && d.erledigt.length
      ? `<button class="erl-chip" data-dlg-erledigt="1"><ha-icon icon="mdi:check-all"></ha-icon>${t("erledigtN", d.erledigt.length)}</button>` : "";
    const kids = this._kidsLeiste(false);
    const links = `<div class="fit-links">${kids}${this._tafel(d, titel)}${plan}</div>`;
    const stift = d.rechte?.eintragen !== false ? this._stift() : "";
    const rechts = `<div class="fit-rechts">
        <div class="r-kopf"><h3><span class="mark">${t("hausaufgaben")}</span></h3>${erl}${stift}</div>
        ${this._schulZettel(d)}
        ${d.offen.length ? this._hefte(d) : this._leer()}
      </div>`;
    this._inhalt.innerHTML = `<div class="fit ${hoch ? "hoch" : ""}"><div class="fit-in">${links + rechts}</div></div>`;
    this._anpassen();
    // Schrift und Symbole laden evtl. später: noch einmal nachmessen
    requestAnimationFrame(() => this._anpassen());
    clearTimeout(this._nachmessen);
    this._nachmessen = setTimeout(() => this._anpassen(), 400);
    document.fonts?.ready?.then(() => this._anpassen());
  }

  _ueberlauf(inn) {
    // Spalten nur senkrecht prüfen (Klebestreifen ragen absichtlich etwas heraus)
    const senkrecht = [inn, ...inn.querySelectorAll(".fit-links,.fit-rechts")];
    const beides = [...inn.querySelectorAll(".hefte,.blatt .scroll")];
    // Während der Einblend-Animation ragen verschobene Karten kurz über den Rand
    const toleranz = this._erst ? 20 : 2;
    return senkrecht.some((el) => el.scrollHeight > el.clientHeight + toleranz)
      || beides.some((el) => el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2);
  }

  _anpassen() {
    if (!this._fontHorcher && document.fonts?.addEventListener) {
      this._fontHorcher = true;
      document.fonts.addEventListener("loadingdone", () => { if (this._tablet) this._anpassen(); });
    }
    const fit = this._inhalt.querySelector(".fit");
    const inn = fit?.querySelector(".fit-in");
    if (!fit || !inn || !this.isConnected) return;
    const rect = this.getBoundingClientRect();
    const breite = Math.max(rect.width, 300);
    const oben = Math.max(0, rect.top + (window.scrollY || 0));
    const hoehe = Math.max(380, window.innerHeight - oben - (Number(this._config.abstand) || 0) - 1);
    fit.style.height = `${hoehe}px`;
    const hefte = inn.querySelector(".hefte");
    hefte?.classList.toggle("eins", breite < 900 && !fit.classList.contains("hoch"));
    // Größter Maßstab, bei dem alles hineinpasst
    const hoch = fit.classList.contains("hoch");
    const basis = hoch ? Math.min(hoehe / 1150, breite / 760) : Math.min(hoehe / 700, breite / 1150);
    let s = Math.min(1.45, Math.max(0.75, basis * 1.12));
    const setzen = (wert) => {
      inn.style.transform = `scale(${wert})`;
      inn.style.width = `${breite / wert}px`;
      inn.style.height = `${hoehe / wert}px`;
    };
    if (hefte) hefte.style.overflow = "hidden";
    setzen(s);
    for (let i = 0; i < 24 && this._ueberlauf(inn) && s > 0.5; i++) {
      s = Math.round((s - 0.04) * 100) / 100;
      setzen(s);
    }
    if (this._ueberlauf(inn) && hefte) hefte.style.overflow = "auto";  // Notlösung bei sehr vielen Aufgaben
    this._massstab = s;
  }

  _erledigtListe() {
    const d = this._daten;
    const design = this._design(d);
    this._dlgRoot.className = `dlg ${design === "schule" ? "" : design}`;
    const zeilen = d.erledigt.slice(0, 40).map((a) => `<div style="${fachVars(a.farbe)}">${this._zeile(a, true)}</div>`).join("");
    this._dlgRoot.innerHTML = `<div class="overlay"><div class="block erl-liste" role="dialog">
      <div class="spirale">${"<i></i>".repeat(9)}</div>
      <div class="b-inhalt"><h4>${t("erledigtTitel")}</h4>
        <div class="tipp" style="margin-bottom:6px">${t("hakenTipp")}</div>
        <div class="seite">${zeilen}</div>
        <div class="aktionen"><div class="rechts"><button class="knopf k-ab" data-dlg="abbrechen">${t("schliessen")}</button></div></div>
      </div></div></div>`;
    this._dlg = { modus: "liste" };
  }

  // =====================================================================
  //  Modernes Design (glas / hell)
  // =====================================================================
  _design(d) {
    const w = String(this._config.design || d?.design || "glas").toLowerCase();
    return ["glas", "hell", "schule"].includes(w) ? w : "glas";
  }

  _kidsLeiste(modern) {
    const k = this._kinder || [];
    if (this._config.entity || k.length < 2) return "";
    const aktiv = this._aktiv;
    if (modern) {
      return `<div class="kids ani" style="--i:0">${k.map((x) => `<button class="kid ${x.entity_id === aktiv ? "an" : ""}" data-kind="${esc(x.entity_id)}">
        <span class="av">${esc(initial(x.kind))}</span>${esc(x.kind)}${x.offen ? `<span class="n">${x.offen}</span>` : ""}</button>`).join("")}</div>`;
    }
    return `<div class="tabs">${k.map((x) => `<button class="tab ${x.entity_id === aktiv ? "an" : ""}" data-kind="${esc(x.entity_id)}">${esc(x.kind)}${x.offen ? ` · ${x.offen}` : ""}</button>`).join("")}</div>`;
  }

  _tagText(isoStr) {
    const d = this._daten;
    if (d && isoStr === plusTage(d.heute, 1)) return t("morgen");
    if (d && isoStr === d.heute) return t("heute");
    return kurz(isoStr);
  }

  _chipText(a) {
    if (!a.faellig) return t("ohneDatum");
    if (a.kategorie === "überfällig") return t("seit", kurz(a.faellig));
    if (a.kategorie === "heute") return t("heute");
    if (a.kategorie === "morgen") return t("morgen");
    return kurz(a.faellig);
  }

  _katKlasse(a) {
    return { "überfällig": "k-ueberfaellig", heute: "k-heute", morgen: "k-morgen", "später": "k-spaeter" }[a.kategorie] || "k-ohne";
  }

  _mxItem(a) {
    const r = this._daten?.rechte || {};
    const edit = r.bearbeiten !== false ? `data-edit="${a.uid}"` : "";
    return `<div class="it" style="${fachVars(a.farbe)}" data-uid="${a.uid}">
      <button class="chk" data-toggle="${a.uid}" data-status="completed" aria-label="${t("erledigt")}"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
      <div class="it-t" ${edit}><div class="a">${esc(a.aufgabe)}</div>
        <div class="m"><span class="dot"></span>${esc(a.fach || t("sonstiges"))}<span class="due due-m ${this._katKlasse(a)}">${esc(this._chipText(a))}</span>${a.notiz ? ` · <ha-icon icon="mdi:paperclip"></ha-icon>${esc(a.notiz)}` : ""}</div></div>
      <span class="due ${this._katKlasse(a)}" ${edit}>${esc(this._chipText(a))}</span></div>`;
  }

  _mxHero(d, fokus, mitKnopf = false) {
    const p = d.fortschritt || { erledigt: 0, gesamt: 0 };
    const frac = p.gesamt ? p.erledigt / p.gesamt : 1;
    const umfang = 2 * Math.PI * 40;
    const alt = this._ringAlt ?? 0;
    this._ringNeu = frac;
    const stunde = new Date().getHours();
    const gruss = stunde < 11 ? t("grussMorgen") : stunde < 17 ? t("grussTag") : t("grussAbend");
    const ueber = d.offen.filter((a) => a.kategorie === "überfällig").length;
    const pills = [];
    if (d.frei_heute) pills.push(`<span class="pill ok">🏖️ ${esc(d.frei_heute)}</span>`);
    else if (!fokus.length) pills.push(`<span class="pill ok"><ha-icon icon="mdi:check-decagram"></ha-icon>${t("allesFertigTitel")}</span>`);
    else pills.push(`<span class="pill warn"><ha-icon icon="mdi:pencil"></ha-icon>${t("nochOffen", fokus.length, this._tagText(d.fokus_tag || d.naechster_schultag))}</span>`);
    if (ueber) pills.push(`<span class="pill bad"><ha-icon icon="mdi:alert"></ha-icon>${t("ueberfaelligN", ueber)}</span>`);
    if (d.extras?.tests && d.tests.length && d.tests[0].tage != null && d.tests[0].tage <= 3) {
      pills.push(`<span class="pill warn">📝 ${esc(d.tests[0].fach || t("test"))} · ${esc(this._testTage(d.tests[0]))}</span>`);
    }
    const mitte = fokus.length
      ? `<b>${fokus.length}</b><span>${t("offen")}</span>`
      : `<b>✓</b><span>${t("fertigKurz")}</span>`;
    return `<section class="pn hero ani" style="--i:1">
      <div class="av">${esc(initial(d.kind))}</div>
      <div class="hero-t"><div class="gruss">${gruss}</div><div class="hname">${esc(d.kind)}</div>
        <div class="hstat">${pills.join("")}</div></div>
      ${mitKnopf && d.rechte?.eintragen !== false ? `<button class="neu-btn" data-neu="1"><ha-icon icon="mdi:plus"></ha-icon>${t("eintragenLang")}</button>` : ""}
      <div class="ring ${fokus.length ? "" : "voll"}"><svg viewBox="0 0 100 100"><circle class="spur" cx="50" cy="50" r="40"/>
        <circle class="wert" cx="50" cy="50" r="40" stroke-dasharray="${umfang}" stroke-dashoffset="${umfang * (1 - alt)}" data-ziel="${umfang * (1 - frac)}"/></svg>
        <div class="mitte">${mitte}</div></div>
    </section>`;
  }

  _testTage(a) {
    if (a.tage == null) return t("ohneDatum");
    if (a.tage <= 0) return t("heute");
    if (a.tage === 1) return t("morgen");
    return t("inTagen", a.tage);
  }

  // Kopf einer Stundenplan-Spalte: Wochentag aus dem Datum, Markierung beim Wechsel in die nächste Woche
  _spalte(d, w, i) {
    const tag = (datum(w).getDay() + 6) % 7;
    const neu = i > 0 && datum(w) - datum(d.woche[i - 1]) > 864e5 * 1.5;
    const ab = d.woche_ab_tage && d.woche_ab_tage[i] && d.woche_ab_tage[i] !== d.woche_ab_tage[0]
      ? `<span class="ab-mini">${esc(d.woche_ab_tage[i])}</span>` : "";
    return { kurz: t("tage")[tag], neu, ab };
  }

  _mxPlan(d) {
    const r = d.rechte || {};
    const zaehler = {};
    const tests = {};
    for (const a of d.offen) {
      const tg = a.faellig && a.fach ? d.woche.indexOf(a.faellig.slice(0, 10)) : -1;
      if (tg >= 0) zaehler[`${tg}|${a.fach.toLowerCase()}`] = (zaehler[`${tg}|${a.fach.toLowerCase()}`] || 0) + 1;
    }
    for (const a of d.tests || []) {
      const tg = a.faellig && a.fach ? d.woche.indexOf(a.faellig.slice(0, 10)) : -1;
      if (tg >= 0) tests[`${tg}|${a.fach.toLowerCase()}`] = true;
    }
    let zeilen = 0;
    d.stundenplan.forEach((tag) => tag.forEach((f, i) => { if (f) zeilen = Math.max(zeilen, i + 1); }));
    zeilen = Math.max(zeilen, 1);
    let html = `<div class="nr" style="grid-column:1;grid-row:1"></div>`;
    d.woche.forEach((w, tg) => {
      const sp = this._spalte(d, w, tg);
      html += `<div class="kopf ${w === d.heute ? "heute" : ""} ${sp.neu ? "neue-woche" : ""}" style="grid-column:${tg + 2};grid-row:1">${sp.kurz}${sp.ab}<small>${datum(w).toLocaleDateString(t("locale"), { day: "2-digit", month: "2-digit" })}</small></div>`;
    });
    for (let s = 0; s < zeilen; s++) html += `<div class="nr" style="grid-column:1;grid-row:${s + 2}">${s + 1}</div>`;
    const gezeigt = new Set();
    d.woche.forEach((w, tg) => {
      if (d.woche_frei && d.woche_frei[tg]) {
        html += `<div class="frei-spalte" style="grid-column:${tg + 2};grid-row:2 / span ${zeilen}">${esc(d.woche_frei[tg])}</div>`;
        return;
      }
      for (let s = 0; s < zeilen; s++) {
        const name = d.stundenplan[tg][s] || "";
        const pos = `grid-column:${tg + 2};grid-row:${s + 2}`;
        if (!name) { html += `<div class="zl leer" style="${pos}"></div>`; continue; }
        const fach = this._fach(name);
        const k = `${tg}|${name.toLowerCase()}`;
        let badge = "";
        if (!gezeigt.has(k) && (zaehler[k] || tests[k])) {
          gezeigt.add(k);
          badge = tests[k] ? `<span class="hw2" style="background:var(--bad);color:#fff">!</span>` : `<span class="hw2">${zaehler[k]}</span>`;
        }
        const neu = r.eintragen !== false ? `data-neu="1" data-fach="${esc(name)}" data-datum="${w}"` : "";
        html += `<div class="zl ${w < d.heute ? "vorbei" : ""}" style="${fachVars(fach?.farbe)};${pos}" ${neu} title="${esc(name)}">
          <ha-icon icon="${esc(fach?.icon || "mdi:notebook")}"></ha-icon><span class="n">${esc(name)}</span><span class="ab2">${esc(abkuerzung(name))}</span>${badge}</div>`;
      }
    });
    const ab = d.woche_ab ? `<span class="ab-chip">${esc(d.woche_ab)}</span>` : "";
    return `<section class="pn ani" style="--i:4"><h4><ha-icon icon="mdi:timetable"></ha-icon>${t("stundenplan")} ${ab}<span class="rechts hint-lang">${r.eintragen !== false ? t("fachAntippenKurz") : ""}</span></h4>
      <div class="wo" style="grid-template-rows:auto repeat(${zeilen},minmax(30px,1fr))">${html}</div></section>`;
  }

  _mxWeitere(spaeter) {
    if (!spaeter.length) return "";
    const r = this._daten?.rechte || {};
    const gruppen = this._gruppen(spaeter).map((g) => {
      const name = g.fach || t("sonstiges");
      const plus = r.eintragen !== false ? `<button class="plus2" data-neu="1" data-fach="${esc(g.fach || "")}" title="${esc(t("neuIn", name))}"><ha-icon icon="mdi:plus"></ha-icon></button>` : "";
      return `<div class="gruppe" style="${fachVars(g.farbe)}"><div class="gkopf"><ha-icon icon="${esc(g.icon || "mdi:notebook")}"></ha-icon>${esc(name)}<span class="z">${g.items.length}</span>${plus}</div>
        <div class="liste">${g.items.map((a) => this._mxItem(a)).join("")}</div></div>`;
    }).join("");
    return `<section class="pn ani weitere" style="--i:5"><h4><ha-icon icon="mdi:calendar-clock"></ha-icon>${t("spaeter")}<span class="rechts">${spaeter.length}</span></h4>${gruppen}</section>`;
  }

  _mxTests(d) {
    if (!d.extras?.tests || !d.tests?.length) return "";
    const r = d.rechte || {};
    const karten = d.tests.map((a) => {
      const edit = r.bearbeiten !== false ? `data-edit="${a.uid}"` : "";
      const zahl = a.tage == null ? "?" : a.tage <= 0 ? "!" : a.tage;
      const einheit = a.tage == null ? "" : a.tage <= 0 ? t("heute") : a.tage === 1 ? t("tag") : t("tageWort");
      return `<div class="tst ${a.tage != null && a.tage <= 2 ? "bald" : ""}" style="${fachVars(a.farbe)}" ${edit}>
        <div class="cd"><b>${zahl}</b><span>${esc(einheit)}</span></div>
        <div style="min-width:0"><div class="tt">${esc(a.fach ? `${a.fach} · ${t("test")}` : t("test"))}</div><div class="ts">${esc(a.aufgabe)}${a.faellig ? ` · ${esc(kurz(a.faellig))}` : ""}</div></div></div>`;
    }).join("");
    return `<section class="pn ani" style="--i:3"><h4><ha-icon icon="mdi:file-document-edit-outline"></ha-icon>${t("tests")}<span class="rechts">${d.tests.length}</span></h4><div class="tests">${karten}</div></section>`;
  }

  _gepackt() {
    if (!this._packSet) {
      try { this._packSet = new Set(JSON.parse(localStorage.getItem("hausaufgaben-gepackt") || "[]")); } catch (e) { this._packSet = new Set(); }
    }
    return this._packSet;
  }

  _mxPack(d) {
    const liste = d.extras?.packliste ? d.packliste?.liste || [] : [];
    if (!liste.length) return "";
    const tag = d.packliste.tag;
    const set = this._gepackt();
    const dinge = [];
    for (const e of liste) for (const ding of e.dinge) dinge.push({ ding, farbe: e.farbe });
    const chips = dinge.map(({ ding, farbe }) => {
      const key = `${tag}|${ding}`;
      return `<button class="pk ${set.has(key) ? "an" : ""}" style="${fachVars(farbe || "#8b7bff")}" data-pack="${esc(key)}"><span class="dot"></span>${esc(ding)}</button>`;
    }).join("");
    return `<section class="pn ani" style="--i:3"><h4><ha-icon icon="mdi:bag-personal"></ha-icon>${t("einpacken", this._tagText(tag))}</h4><div class="pack">${chips}</div></section>`;
  }

  _renderModern(d, design) {
    const r = d.rechte || {};
    const tablet = this._tablet;
    const hoch = tablet && window.innerHeight > window.innerWidth * 1.05;
    const fokusTag = d.fokus_tag || d.naechster_schultag;
    const fokus = d.offen.filter((a) => !a.faellig || a.faellig <= fokusTag);
    const spaeter = d.offen.filter((a) => a.faellig && a.faellig > fokusTag);
    const kids = this._kidsLeiste(true);
    const banner = d.frei_heute
      ? `<section class="pn frei-banner ani" style="--i:2"><div class="emo">🏖️</div><div><b>${esc(d.frei_heute)}</b><span>${d.frei_bis ? esc(t("ferienBis", lang(d.frei_bis))) : ""}</span></div></section>` : "";
    const leer = d.frei_heute
      ? `<div class="leer2"><div class="gross">🏖️</div><b>${t("ferienGenuss")}</b><span>${t("naechsteSchule", lang(fokusTag))}</span></div>`
      : `<div class="leer2"><div class="gross">🎉</div><b>${t("allesFertigTitel")}</b><span>${t("allesFertigSub", this._tagText(fokusTag))}</span></div>`;
    const fokusHtml = `<section class="pn ani" style="--i:2"><h4><ha-icon icon="mdi:target"></ha-icon>${t("fuer", this._tagText(fokusTag))}<span class="rechts">${fokus.length || ""}</span></h4>
      ${fokus.length ? `<div class="liste">${fokus.map((a) => this._mxItem(a)).join("")}</div>` : leer}</section>`;
    const plan = this._config.stundenplan && d.faecher.length ? this._mxPlan(d) : "";
    const erl = this._config.erledigte && d.erledigt.length
      ? `<button class="erl2" data-dlg-erledigt="1"><ha-icon icon="mdi:check-all"></ha-icon>${t("erledigtN", d.erledigt.length)}</button>` : "";
    // Spalten ausgleichen: Ist links wenig los (z. B. morgens vor der Schule), wandert „Später“ nach links
    const testsHtml = this._mxTests(d), packHtml = this._mxPack(d), weitereHtml = this._mxWeitere(spaeter);
    const gruppen = new Set(spaeter.map((a) => a.fach || "")).size;
    const hLinks = (banner ? 1.6 : 0) + 1.2 + Math.max(fokus.length, 1.6) + (testsHtml ? 2.6 : 0) + (packHtml ? 1.6 : 0);
    const hPlan = plan ? 1.2 + d.stunden * 0.9 : 0;
    const hSpaeter = spaeter.length ? 1.2 + spaeter.length + gruppen * 0.55 : 0;
    const nachLinks = !hoch && Math.max(hLinks + hSpaeter, hPlan) < Math.max(hLinks, hPlan + hSpaeter);
    const colA = `${banner}${fokusHtml}${testsHtml}${packHtml}${nachLinks ? weitereHtml : ""}`;
    const colB = `${plan}${nachLinks ? "" : weitereHtml}${erl}`;
    const fab = r.eintragen !== false ? `<button class="fab" data-neu="1" aria-label="${t("eintragenLang")}"><ha-icon icon="mdi:plus"></ha-icon></button>` : "";
    const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="mxVerlauf" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color:var(--akzent)"/><stop offset="1" style="stop-color:var(--akzent2)"/></linearGradient></defs></svg>`;
    const erst = this._erst ? "erst" : "";
    const hero = this._mxHero(d, fokus, tablet);
    if (tablet) {
      this._inhalt.innerHTML = `<div class="mx ${design} fit ${hoch ? "hoch" : ""} ${erst}"><div class="mx-bg"><i></i><i></i><i></i></div>${defs}
        <div class="fit-in mx-in ${kids ? "" : "ohne-kids"}">${kids}${hero}
          <div class="mx-grid"><div class="fit-links col-a">${colA}</div><div class="fit-rechts col-b">${colB}</div></div></div>
        <div class="feier"></div></div>`;
      this._anpassen();
      requestAnimationFrame(() => this._anpassen());
      clearTimeout(this._nachmessen);
      this._nachmessen = setTimeout(() => this._anpassen(), 400);
      document.fonts?.ready?.then(() => this._anpassen());
    } else {
      this._inhalt.innerHTML = `<div class="mx ${design} ${erst}"><div class="mx-bg"><i></i><i></i><i></i></div>${defs}
        <div class="mx-in">${kids}${hero}<div class="mx-grid"><div class="col-a">${colA}</div><div class="col-b">${colB}</div></div></div>
        ${fab}<div class="feier"></div></div>`;
    }
    this._ringAnimieren();
  }

  _ringAnimieren() {
    const ring = this._inhalt.querySelector(".ring .wert");
    if (!ring) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      ring.style.strokeDashoffset = ring.dataset.ziel;
      this._ringAlt = this._ringNeu;
    }));
  }

  _funken(el) {
    const farbe = getComputedStyle(el).getPropertyValue("--f") || "#8b7bff";
    for (let i = 0; i < 12; i++) {
      const f = document.createElement("span");
      f.className = "funke";
      const w = (Math.PI * 2 * i) / 12 + Math.random() * 0.4;
      const weite = 22 + Math.random() * 16;
      f.style.setProperty("--dx", `${Math.cos(w) * weite}px`);
      f.style.setProperty("--dy", `${Math.sin(w) * weite}px`);
      f.style.background = farbe;
      el.appendChild(f);
      setTimeout(() => f.remove(), 700);
    }
  }

  // =====================================================================
  //  Schul-Look
  // =====================================================================
  _schulZettel(d) {
    const r = d.rechte || {};
    let tests = "";
    if (d.extras?.tests && d.tests?.length) {
      tests = `<div class="testkarten">${d.tests.map((a) => {
        const edit = r.bearbeiten !== false ? `data-edit="${a.uid}"` : "";
        const zahl = a.tage == null ? "?" : a.tage <= 0 ? "!" : a.tage;
        const einheit = a.tage == null ? "" : a.tage <= 0 ? t("heute") : a.tage === 1 ? t("tag") : t("tageWort");
        return `<div class="testkarte" style="${fachVars(a.farbe)}" ${edit}><span class="stempel">${esc(t("test").toUpperCase())}</span>
          <div class="tg">${zahl}<small>${esc(einheit)}</small></div>
          <div class="tx">${esc(a.fach || t("test"))}<small>${esc(a.aufgabe)}${a.faellig ? ` · ${esc(kurz(a.faellig))}` : ""}</small></div></div>`;
      }).join("")}</div>`;
    }
    let pack = "";
    const liste = d.extras?.packliste ? d.packliste?.liste || [] : [];
    if (liste.length) {
      const set = this._gepackt();
      const tag = d.packliste.tag;
      const dinge = [];
      for (const e of liste) for (const ding of e.dinge) if (!dinge.includes(ding)) dinge.push(ding);
      pack = `<div class="postit"><h5>🎒 ${esc(t("einpacken", this._tagText(tag)))}</h5>${dinge.map((ding) => {
        const key = `${tag}|${ding}`;
        return `<button class="pk ${set.has(key) ? "an" : ""}" data-pack="${esc(key)}">${esc(ding)}</button>`;
      }).join("")}</div>`;
    }
    if (!tests && !pack) return "";
    return `<div class="zettel-reihe">${pack}${tests}</div>`;
  }

  _tafel(d, titel) {
    const ueber = d.offen.filter((a) => a.kategorie === "überfällig").length;
    const rechts = d.offen.length === 0
      ? `<div class="stern"><ha-icon icon="mdi:star"></ha-icon>${t("allesErledigt")}</div>`
      : d.fertig
        ? `<div class="stern"><ha-icon icon="mdi:thumb-up"></ha-icon>${t("morgenFertig", this._tagText(d.fokus_tag || d.naechster_schultag))}</div>`
        : `<div class="kreis"><b>${d.offen.length}</b><span>${t("offen")}</span></div>${ueber ? `<div class="rotkreide">${t("ueberfaelligN", ueber)}</div>` : ""}`;
    return `<div class="rahmen"><div class="tafel">
        <div class="t-links">
          <div class="t-klein">${esc(titel)}</div>
          <div class="t-name"><u>${esc(d.kind)}</u></div>
          <div class="t-datum">${esc(lang(d.heute))}</div>
          ${d.frei_heute ? `<div class="ferien">🏖️ ${esc(d.frei_heute)}${d.frei_bis ? ` · ${esc(t("ferienBis", kurz(d.frei_bis)))}` : ""}</div>` : ""}
        </div>
        <div class="t-rechts">${rechts}</div>
        <div class="ablage"></div><span class="kreide k1"></span><span class="kreide k2"></span><span class="kreide k3"></span><span class="schwamm"></span>
        <div class="feier"></div>
      </div></div>`;
  }

  _plan(d) {
    // Hausaufgaben je Tag und Fach in der angezeigten Woche zählen
    const zaehler = {};
    for (const a of d.offen) {
      if (!a.faellig || !a.fach) continue;
      const tg = d.woche.indexOf(a.faellig.slice(0, 10));
      if (tg >= 0) {
        const k = `${tg}|${a.fach.toLowerCase()}`;
        zaehler[k] = (zaehler[k] || 0) + 1;
      }
    }
    let zeilenAnzahl = 0;
    d.stundenplan.forEach((tag) => tag.forEach((f, i) => { if (f) zeilenAnzahl = Math.max(zeilenAnzahl, i + 1); }));
    zeilenAnzahl = Math.max(zeilenAnzahl, 1);
    const kopf = d.woche.map((w, i) => {
      const heute = w === d.heute ? "heute" : "";
      const sp = this._spalte(d, w, i);
      return `<th class="${heute} ${sp.neu ? "neue-woche" : ""}"><span class="tg">${sp.kurz}</span>${sp.ab}<small>${datum(w).toLocaleDateString(t("locale"), { day: "2-digit", month: "2-digit" })}</small></th>`;
    }).join("");
    const gezeigt = new Set();
    const darf = d.rechte?.eintragen !== false;
    let zeilen = "";
    for (let s = 0; s < zeilenAnzahl; s++) {
      let z = `<tr><td class="nr">${s + 1}.</td>`;
      for (let tg = 0; tg < 5; tg++) {
        if (d.woche_frei && d.woche_frei[tg]) {
          if (s === 0) z += `<td class="ferien-zelle" rowspan="${zeilenAnzahl}">${esc(d.woche_frei[tg])}</td>`;
          continue;
        }
        const name = d.stundenplan[tg][s] || "";
        const vorbei = d.woche[tg] < d.heute ? "vorbei" : "";
        if (!name) {
          z += `<td class="frei ${vorbei}"></td>`;
          continue;
        }
        const fach = this._fach(name);
        const k = `${tg}|${name.toLowerCase()}`;
        let badge = "";
        if (zaehler[k] && !gezeigt.has(k)) {
          gezeigt.add(k);
          badge = `<span class="hw" title="${t("hwFaellig", zaehler[k])}"><ha-icon icon="mdi:pencil"></ha-icon>${zaehler[k]}</span>`;
        }
        const neu = darf ? `data-neu="1" data-fach="${esc(name)}" data-datum="${d.woche[tg]}"` : "";
        z += `<td class="${vorbei}"><button class="zelle" style="${fachVars(fach?.farbe)}" ${neu}
          title="${esc(t("hwFuer", name, kurz(d.woche[tg])))}"><ha-icon icon="${esc(fach?.icon || "mdi:notebook")}"></ha-icon><span class="n">${esc(name.length > 15 ? abkuerzung(name) : name)}</span><span class="ab">${esc(abkuerzung(name))}</span>${badge}</button></td>`;
      }
      zeilen += z + "</tr>";
    }
    const legende = d.faecher.map((f) => `<span style="${fachVars(f.farbe)}"><i></i>${esc(f.name)}</span>`).join("");
    const ab = d.woche_ab ? `<span class="ab-badge">${esc(t("woche", d.woche_ab))}</span>` : "";
    return `<h3><span class="mark">${t("stundenplan")}</span>${ab}<span class="hinweis">${darf ? t("fachAntippen") : ""}</span></h3>
      <div class="blatt"><span class="tape l"></span><span class="tape r"></span>
        <div class="scroll"><table><thead><tr><th></th>${kopf}</tr></thead><tbody>${zeilen}</tbody></table></div>
        <div class="legende">${legende}</div>
      </div>`;
  }

  _gruppen(liste) {
    const gruppen = new Map();
    for (const a of liste) {
      const key = (a.fach || "").toLowerCase();
      if (!gruppen.has(key)) gruppen.set(key, { fach: a.fach, farbe: a.farbe, icon: a.icon, items: [] });
      gruppen.get(key).items.push(a);
    }
    return [...gruppen.values()];
  }

  _chip(a) {
    const k = { "überfällig": "k-ueberfaellig", heute: "k-heute", morgen: "k-morgen", "später": "k-spaeter" }[a.kategorie] || "k-ohne";
    let text;
    if (!a.faellig) text = t("ohneDatum");
    else if (a.kategorie === "überfällig") text = t("seit", kurz(a.faellig));
    else if (a.kategorie === "heute") text = t("heute");
    else if (a.kategorie === "morgen") text = t("morgen");
    else text = kurz(a.faellig);
    return `<span class="chip ${k}" ${this._daten?.rechte?.bearbeiten !== false ? `data-edit="${a.uid}"` : ""}>${esc(text)}</span>`;
  }

  _zeile(a, erledigt) {
    return `<div class="zeile ${erledigt ? "weg" : ""}">
      <button class="haken ${erledigt ? "an" : ""}" data-toggle="${a.uid}" data-status="${erledigt ? "needs_action" : "completed"}" aria-label="${erledigt ? t("wiederOeffnen") : t("erledigt")}"><ha-icon icon="mdi:check-bold"></ha-icon></button>
      <div class="z-text" ${this._daten?.rechte?.bearbeiten !== false ? `data-edit="${a.uid}"` : ""}>${esc(a.aufgabe)}${a.notiz ? `<div class="z-notiz"><ha-icon icon="mdi:paperclip"></ha-icon> ${esc(a.notiz)}</div>` : ""}</div>
      ${erledigt ? "" : this._chip(a)}
    </div>`;
  }

  _hefte(d) {
    const hefte = this._gruppen(d.offen).map((g) => {
      const name = g.fach || t("sonstiges");
      return `<div class="heft" style="${fachVars(g.farbe)}">
        <div class="umschlag"><ha-icon icon="${esc(g.icon || (g.fach ? "mdi:notebook" : "mdi:clipboard-text-outline"))}"></ha-icon>
          <div class="etikett"><span class="nm">${esc(name)}</span><span class="zahl">${g.items.length}</span></div>
          ${d.rechte?.eintragen !== false ? `<button class="plus" data-neu="1" data-fach="${esc(g.fach || "")}" title="${esc(t("neuIn", name))}"><ha-icon icon="mdi:plus"></ha-icon></button>` : ""}
        </div>
        <div class="seite">${g.items.map((a) => this._zeile(a, false)).join("")}</div>
      </div>`;
    });
    return `<div class="hefte">${hefte.join("")}</div>`;
  }

  _leer() {
    return `<div class="leer"><div class="sticker"><ha-icon icon="mdi:star"></ha-icon></div>
      <div class="hand">${t("leer")}<small>${t("leerKlein")}</small></div></div>`;
  }

  _erledigt(d) {
    const zeilen = d.erledigt.slice(0, 30).map((a) => `<div style="${fachVars(a.farbe)}">${this._zeile(a, true)}</div>`).join("");
    return `<details class="erledigt" ${this._erledigtOffen ? "open" : ""}><summary><ha-icon icon="mdi:check-all"></ha-icon>${t("erledigtN", d.erledigt.length)}</summary>
      <div class="seite">${zeilen}</div></details>`;
  }

  // ------------------------------------------------------------------ Aktionen
  _entity() {
    return this._config.entity || this._aktiv;
  }

  _klick(e) {
    const el = e.target.closest("[data-toggle],[data-edit],[data-neu],[data-dlg],[data-dlg-erledigt],[data-kind],[data-pack]");
    if (!el) {
      if (e.target.classList?.contains("overlay")) this._dlgZu();
      return;
    }
    if (el.dataset.kind) return this._kindWechseln(el.dataset.kind);
    if (el.dataset.pack) {
      const set = this._gepackt();
      if (set.has(el.dataset.pack)) set.delete(el.dataset.pack); else set.add(el.dataset.pack);
      // Nur die letzten Einträge behalten
      const liste = [...set].slice(-60);
      try { localStorage.setItem("hausaufgaben-gepackt", JSON.stringify(liste)); } catch (err) { /* egal */ }
      el.classList.toggle("an", set.has(el.dataset.pack));
      return;
    }
    if (el.dataset.dlgErledigt) return this._erledigtListe();
    if (el.dataset.toggle) return this._umschalten(el);
    if (el.dataset.edit) return this._bearbeiten(el.dataset.edit);
    if (el.dataset.neu) return this._neu(el.dataset.fach || "", el.dataset.datum || "");
    if (el.dataset.dlg) return this._dlgAktion(el.dataset.dlg, el);
  }

  async _umschalten(el) {
    this._geklickt = true;
    const zu = el.dataset.status;
    if (el.classList.contains("chk")) {
      if (el.classList.contains("an")) return;
      el.classList.add("an");
      this._funken(el);
      const zeile = el.closest(".it");
      setTimeout(() => zeile?.classList.add("weg"), 420);
    } else {
      el.classList.toggle("an", zu === "completed");
      el.closest(".zeile")?.classList.toggle("weg", zu === "completed");
    }
    try {
      await this._hass.callService("todo", "update_item", { item: el.dataset.toggle, status: zu }, { entity_id: this._entity() });
    } catch (err) {
      this._render();
      alert(t("konnteNicht", err.message || err));
    }
  }

  _alle() {
    return [...(this._daten?.offen || []), ...(this._daten?.tests || []), ...(this._daten?.erledigt || [])];
  }

  _neu(fach, datumWert) {
    // Vergangener Tag im Stundenplan angetippt: nächste Stunde in diesem Fach nehmen
    if (datumWert && this._daten && datumWert < this._daten.heute) datumWert = "";
    this._dlg = { modus: "neu", fach, text: "", notiz: "", datum: datumWert || this._vorschlag(fach), manuell: !!datumWert, fehler: "", art: "hausaufgabe" };
    this._dlgRender(true);
  }

  _bearbeiten(uid) {
    const a = this._alle().find((x) => x.uid === uid);
    if (!a) return;
    this._dlg = { modus: "bearbeiten", uid, fach: a.fach || "", text: a.aufgabe, notiz: a.notiz || "", datum: (a.faellig || "").slice(0, 10), manuell: true, fehler: "", loeschen: false, art: a.art || "hausaufgabe", artAlt: a.art || "hausaufgabe" };
    this._dlgRender(true);
  }

  _vorschlag(fach) {
    const d = this._daten;
    if (!d) return "";
    const f = this._fach(fach);
    return (f && d.vorschlag[f.name]) || d.naechster_schultag;
  }

  _dlgRender(fokus) {
    const s = this._dlg;
    if (!s) {
      this._dlgRoot.innerHTML = "";
      return;
    }
    const d = this._daten;
    const faecher = [...d.faecher];
    if (s.fach && !this._fach(s.fach)) faecher.push({ name: s.fach, farbe: GRAU, icon: "mdi:notebook" });
    const wahl = faecher.map((f) => `<button class="${f.name.toLowerCase() === s.fach.toLowerCase() ? "an" : ""}" style="${fachVars(f.farbe)}" data-dlg="fach" data-wert="${esc(f.name)}"><ha-icon icon="${esc(f.icon)}"></ha-icon>${esc(f.name)}</button>`).join("")
      + `<button class="${s.fach ? "" : "an"}" style="${fachVars(GRAU)}" data-dlg="fach" data-wert=""><ha-icon icon="mdi:clipboard-text-outline"></ha-icon>${t("ohneFach")}</button>`;
    const fach = this._fach(s.fach);
    const vorschlag = this._vorschlag(s.fach);
    const schnell = [
      fach && d.vorschlag[fach.name] ? [d.vorschlag[fach.name], t("naechsteStunde", fach.name)] : null,
      [d.naechster_schultag, t("naechsterSchultag")],
      [plusTage(d.heute, 7), t("inWoche")],
    ].filter(Boolean);
    const gesehen = new Set();
    const schnellHtml = schnell.filter(([w]) => !gesehen.has(w) && gesehen.add(w))
      .map(([w, text]) => `<button class="schnell ${s.datum === w ? "an" : ""}" data-dlg="datum" data-wert="${w}">${esc(text)} · ${esc(kurz(w))}</button>`).join("");
    const hatPlan = fach && d.vorschlag[fach.name] && d.stundenplan.some((tag) => tag.some((x) => x && x.toLowerCase() === fach.name.toLowerCase()));
    const design = this._design(d);
    this._dlgRoot.className = `dlg ${design === "schule" ? "" : design}`;
    const artWahl = d.extras?.tests
      ? `<span class="lbl">${t("art")}</span><div class="art-wahl"><button class="${s.art !== "test" ? "an" : ""}" data-dlg="art" data-wert="hausaufgabe">📚 ${t("hausaufgabe")}</button><button class="${s.art === "test" ? "an" : ""}" data-dlg="art" data-wert="test">📝 ${t("test")}</button></div>`
      : "";
    const darfLoeschen = d.rechte?.loeschen !== false;
    this._dlgRoot.innerHTML = `<div class="overlay"><div class="block" role="dialog">
      <div class="spirale">${"<i></i>".repeat(9)}</div>
      <div class="b-inhalt">
        <h4>${s.modus === "neu" ? t("neu") : t("bearbeiten")}</h4>
        ${artWahl}
        <span class="lbl">${t("fach")}</span><div class="wahl">${wahl}</div>
        <span class="lbl">${t("wasAuf")}</span>
        <textarea data-feld="text" placeholder="${t("wasAufPh")}">${esc(s.text)}</textarea>
        <span class="lbl">${t("bisWann")}</span>
        <div class="reihe"><input type="date" data-feld="datum" value="${esc(s.datum)}">${schnellHtml}</div>
        ${hatPlan && !s.manuell ? `<div class="tipp">${esc(t("laut", fach.name, lang(vorschlag)))}</div>` : ""}
        <span class="lbl">${t("notiz")} <small style="font-family:inherit;font-size:.7em;color:#90a4ae">${t("optional")}</small></span>
        <input type="text" data-feld="notiz" value="${esc(s.notiz)}" placeholder="${t("notizPh")}">
        ${s.fehler ? `<div class="fehler">${esc(s.fehler)}</div>` : ""}
        <div class="aktionen">
          ${s.modus === "bearbeiten" && darfLoeschen ? `<button class="knopf k-weg ${s.loeschen ? "sicher" : ""}" data-dlg="loeschen"><ha-icon icon="mdi:delete-outline"></ha-icon>${s.loeschen ? t("wirklich") : t("loeschen")}</button>` : ""}
          <div class="rechts">
            <button class="knopf k-ab" data-dlg="abbrechen">${t("abbrechen")}</button>
            <button class="knopf k-ok" data-dlg="speichern"><ha-icon icon="mdi:check"></ha-icon>${s.modus === "neu" ? t("eintragenKurz") : t("speichern")}</button>
          </div>
        </div>
      </div></div></div>`;
    if (fokus) setTimeout(() => this._dlgRoot.querySelector("textarea")?.focus(), 60);
  }

  _eingabe(e) {
    const feld = e.target.dataset?.feld;
    if (!feld || !this._dlg) return;
    this._dlg[feld] = e.target.value;
    if (feld === "datum") {
      this._dlg.manuell = true;
      this._dlgRoot.querySelectorAll(".schnell").forEach((b) => b.classList.toggle("an", b.dataset.wert === e.target.value));
    }
  }

  _taste(e) {
    if (!this._dlg) return;
    if (e.key === "Escape") this._dlgZu();
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) this._speichern();
  }

  _dlgAktion(aktion, el) {
    const s = this._dlg;
    if (!s) return;
    if (aktion === "fach") {
      s.fach = el.dataset.wert;
      if (!s.manuell) s.datum = this._vorschlag(s.fach);
      return this._dlgRender(false);
    }
    if (aktion === "art") {
      s.art = el.dataset.wert;
      return this._dlgRender(false);
    }
    if (aktion === "datum") {
      s.datum = el.dataset.wert;
      s.manuell = true;
      return this._dlgRender(false);
    }
    if (aktion === "abbrechen") return this._dlgZu();
    if (aktion === "speichern") return this._speichern();
    if (aktion === "loeschen") {
      if (!s.loeschen) {
        s.loeschen = true;
        return this._dlgRender(false);
      }
      return this._loeschen();
    }
  }

  _dlgZu() {
    this._dlg = null;
    this._dlgRender();
  }

  async _speichern() {
    const s = this._dlg;
    if (!s || (s.modus !== "neu" && s.modus !== "bearbeiten")) return;
    const text = (s.text || "").trim();
    if (!text) {
      const ta = this._dlgRoot.querySelector("textarea");
      ta?.classList.remove("wackel");
      void ta?.offsetWidth;
      ta?.classList.add("wackel");
      ta?.focus();
      return;
    }
    try {
      if (s.modus === "neu") {
        const data = { entity_id: this._entity(), aufgabe: text };
        if (s.fach) data.fach = s.fach;
        if (s.datum) data.faellig = s.datum;
        if (s.notiz.trim()) data.notiz = s.notiz.trim();
        if (this._daten?.extras?.tests) data.art = s.art || "hausaufgabe";
        await this._hass.callService("hausaufgaben", "eintragen", data);
      } else {
        const data = { item: s.uid, rename: s.fach ? `${s.fach}: ${text}` : text, description: s.notiz.trim() };
        if (s.datum) data.due_date = s.datum;
        await this._hass.callService("todo", "update_item", data, { entity_id: this._entity() });
        if (s.art !== s.artAlt) {
          await this._hass.callWS({ type: "hausaufgaben/art", entity_id: this._entity(), uid: s.uid, art: s.art });
        }
      }
      this._dlgZu();
    } catch (err) {
      s.fehler = t("speichernFehler", err.message || err);
      this._dlgRender(false);
    }
  }

  async _loeschen() {
    try {
      await this._hass.callService("todo", "remove_item", { item: [this._dlg.uid] }, { entity_id: this._entity() });
      this._dlgZu();
    } catch (err) {
      this._dlg.fehler = t("loeschenFehler", err.message || err);
      this._dlgRender(false);
    }
  }

  _feiern() {
    this._geklickt = false;
    const box = this._inhalt.querySelector(".feier");
    if (!box) return;
    const zeichen = ["⭐", "🎉", "✨", "🌟", "✏️", "📚"];
    box.innerHTML = Array.from({ length: 26 }, (_, i) =>
      `<i style="left:${Math.random() * 96}%;animation-delay:${(Math.random() * 0.6).toFixed(2)}s">${zeichen[i % zeichen.length]}</i>`).join("");
    setTimeout(() => { if (box.isConnected) box.innerHTML = ""; }, 3400);
  }
}

if (!customElements.get("hausaufgaben-card")) {
  customElements.define("hausaufgaben-card", HausaufgabenCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "hausaufgaben-card",
    name: SPRACHE === "de" ? "Hausaufgaben" : "Homework",
    description: SPRACHE === "de" ? "Hausaufgabenheft mit Stundenplan im Schul-Look" : "Homework planner with timetable in a school look",
    preview: false,
  });
  console.info(`%c HAUSAUFGABEN-CARD %c ${HA_VERSION} `, "background:#2e4d3f;color:#fff;border-radius:3px 0 0 3px", "background:#ffca28;color:#4e342e;border-radius:0 3px 3px 0");
}
