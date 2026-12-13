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
  st.textContent = `@font-face{font-family:"HA Hand";src:url("${BASIS}patrick-hand.woff2") format("woff2");font-display:swap;}`;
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
    allesErledigt: "Alles<br>erledigt!", morgenFertig: "Für morgen<br>fertig!", offen: "offen",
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
  },
  en: {
    locale: "en-GB", tage: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    titel: "Homework of", hausaufgaben: "Homework", stundenplan: "Timetable",
    tippenBearbeiten: "Tap to edit", fachAntippen: "Tap a subject to add homework",
    eintragenLang: "Add homework", eintragenKurz: "Add",
    erledigtN: (n) => `${n} done`, erledigtTitel: "✓ Done",
    hakenTipp: "Tap the tick to reopen a task.", schliessen: "Close",
    allesErledigt: "All<br>done!", morgenFertig: "Ready for<br>tomorrow!", offen: "open",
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

  static getStubConfig(hass) {
    const e = Object.keys(hass?.states || {}).find((id) => id.startsWith("todo.hausaufgaben_"));
    return { entity: e || "todo.hausaufgaben_kind" };
  }

  setConfig(config) {
    if (!config || !config.entity) throw new Error(t("entityFehlt"));
    const neu = !this._config || this._config.entity !== config.entity;
    this._config = { stundenplan: true, erledigte: true, ansicht: "auto", abstand: 0, ...config };
    if (neu) {
      this._abmelden();
      this._daten = null;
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
    this._abo = this._hass.connection
      .subscribeMessage((d) => this._neueDaten(d), { type: "hausaufgaben/subscribe", entity_id: this._config.entity })
      .catch((err) => {
        this._fehler = err?.message || String(err);
        this._abo = null;
        this._render();
      });
  }

  _abmelden() {
    if (this._abo) {
      this._abo.then((u) => u && u()).catch(() => {});
      this._abo = null;
    }
  }

  _neueDaten(d) {
    const warFertig = this._daten ? this._daten.fertig : null;
    this._daten = d;
    this._render();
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
      this._inhalt.innerHTML = `<div class="hinweisbox">⚠️ ${esc(this._fehler)}<br><small>${t("keineListe", esc(this._config.entity))}</small></div>`;
      return;
    }
    const d = this._daten;
    if (!d) {
      this._inhalt.innerHTML = `<div class="hinweisbox hand" style="font-size:1.4em">${t("laden")}</div>`;
      return;
    }
    const titel = this._config.titel || t("titel");
    this._tablet = this._tabletModus();
    if (this._tablet) {
      this._renderTablet(d, titel);
      return;
    }
    this._inhalt.innerHTML = `
      ${this._tafel(d, titel)}
      <div class="papier">
        ${this._config.stundenplan && d.faecher.length ? this._plan(d) : ""}
        <h3><span class="mark">${t("hausaufgaben")}</span><span class="hinweis">${t("tippenBearbeiten")}</span></h3>
        ${d.offen.length ? this._hefte(d) : this._leer()}
        ${this._config.erledigte && d.erledigt.length ? this._erledigt(d) : ""}
        <div class="stift-wrap">${this._stift()}</div>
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
    const links = `<div class="fit-links">${this._tafel(d, titel)}${plan}</div>`;
    const rechts = `<div class="fit-rechts">
        <div class="r-kopf"><h3><span class="mark">${t("hausaufgaben")}</span></h3>${erl}${this._stift()}</div>
        ${d.offen.length ? this._hefte(d) : this._leer()}
      </div>`;
    this._inhalt.innerHTML = `<div class="fit ${hoch ? "hoch" : ""}"><div class="fit-in">${hoch ? links + rechts : links + rechts}</div></div>`;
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
    return senkrecht.some((el) => el.scrollHeight > el.clientHeight + 2)
      || beides.some((el) => el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2);
  }

  _anpassen() {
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

  _tafel(d, titel) {
    const ueber = d.offen.filter((a) => a.kategorie === "überfällig").length;
    const rechts = d.offen.length === 0
      ? `<div class="stern"><ha-icon icon="mdi:star"></ha-icon>${t("allesErledigt")}</div>`
      : d.fertig
        ? `<div class="stern"><ha-icon icon="mdi:thumb-up"></ha-icon>${t("morgenFertig")}</div>`
        : `<div class="kreis"><b>${d.offen.length}</b><span>${t("offen")}</span></div>${ueber ? `<div class="rotkreide">${t("ueberfaelligN", ueber)}</div>` : ""}`;
    return `<div class="rahmen"><div class="tafel">
        <div class="t-links">
          <div class="t-klein">${esc(titel)}</div>
          <div class="t-name"><u>${esc(d.kind)}</u></div>
          <div class="t-datum">${esc(lang(d.heute))}</div>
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
    const kuerzel = t("tage");
    const kopf = d.woche.map((w, i) => {
      const heute = w === d.heute ? "heute" : "";
      return `<th class="${heute}"><span class="tg">${kuerzel[i]}</span><small>${datum(w).toLocaleDateString(t("locale"), { day: "2-digit", month: "2-digit" })}</small></th>`;
    }).join("");
    const gezeigt = new Set();
    let zeilen = "";
    for (let s = 0; s < zeilenAnzahl; s++) {
      let z = `<tr><td class="nr">${s + 1}.</td>`;
      for (let tg = 0; tg < 5; tg++) {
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
        z += `<td class="${vorbei}"><button class="zelle" style="${fachVars(fach?.farbe)}" data-neu="1" data-fach="${esc(name)}" data-datum="${d.woche[tg]}"
          title="${esc(t("hwFuer", name, kurz(d.woche[tg])))}"><ha-icon icon="${esc(fach?.icon || "mdi:notebook")}"></ha-icon><span class="n">${esc(name.length > 15 ? abkuerzung(name) : name)}</span><span class="ab">${esc(abkuerzung(name))}</span>${badge}</button></td>`;
      }
      zeilen += z + "</tr>";
    }
    const legende = d.faecher.map((f) => `<span style="${fachVars(f.farbe)}"><i></i>${esc(f.name)}</span>`).join("");
    return `<h3><span class="mark">${t("stundenplan")}</span><span class="hinweis">${t("fachAntippen")}</span></h3>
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
    return `<span class="chip ${k}" data-edit="${a.uid}">${esc(text)}</span>`;
  }

  _zeile(a, erledigt) {
    return `<div class="zeile ${erledigt ? "weg" : ""}">
      <button class="haken ${erledigt ? "an" : ""}" data-toggle="${a.uid}" data-status="${erledigt ? "needs_action" : "completed"}" aria-label="${erledigt ? t("wiederOeffnen") : t("erledigt")}"><ha-icon icon="mdi:check-bold"></ha-icon></button>
      <div class="z-text" data-edit="${a.uid}">${esc(a.aufgabe)}${a.notiz ? `<div class="z-notiz"><ha-icon icon="mdi:paperclip"></ha-icon> ${esc(a.notiz)}</div>` : ""}</div>
      ${erledigt ? "" : this._chip(a)}
    </div>`;
  }

  _hefte(d) {
    const hefte = this._gruppen(d.offen).map((g) => {
      const name = g.fach || t("sonstiges");
      return `<div class="heft" style="${fachVars(g.farbe)}">
        <div class="umschlag"><ha-icon icon="${esc(g.icon || (g.fach ? "mdi:notebook" : "mdi:clipboard-text-outline"))}"></ha-icon>
          <div class="etikett"><span class="nm">${esc(name)}</span><span class="zahl">${g.items.length}</span></div>
          <button class="plus" data-neu="1" data-fach="${esc(g.fach || "")}" title="Neue Aufgabe in ${esc(name)}"><ha-icon icon="mdi:plus"></ha-icon></button>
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
  _klick(e) {
    const el = e.target.closest("[data-toggle],[data-edit],[data-neu],[data-dlg],[data-dlg-erledigt]");
    if (!el) {
      if (e.target.classList?.contains("overlay")) this._dlgZu();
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
    el.classList.toggle("an", zu === "completed");
    el.closest(".zeile")?.classList.toggle("weg", zu === "completed");
    try {
      await this._hass.callService("todo", "update_item", { item: el.dataset.toggle, status: zu }, { entity_id: this._config.entity });
    } catch (err) {
      this._render();
      alert(t("konnteNicht", err.message || err));
    }
  }

  _alle() {
    return [...(this._daten?.offen || []), ...(this._daten?.erledigt || [])];
  }

  _neu(fach, datumWert) {
    // Vergangener Tag im Stundenplan angetippt: nächste Stunde in diesem Fach nehmen
    if (datumWert && this._daten && datumWert < this._daten.heute) datumWert = "";
    this._dlg = { modus: "neu", fach, text: "", notiz: "", datum: datumWert || this._vorschlag(fach), manuell: !!datumWert, fehler: "" };
    this._dlgRender(true);
  }

  _bearbeiten(uid) {
    const a = this._alle().find((x) => x.uid === uid);
    if (!a) return;
    this._dlg = { modus: "bearbeiten", uid, fach: a.fach || "", text: a.aufgabe, notiz: a.notiz || "", datum: (a.faellig || "").slice(0, 10), manuell: true, fehler: "", loeschen: false };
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
    this._dlgRoot.innerHTML = `<div class="overlay"><div class="block" role="dialog">
      <div class="spirale">${"<i></i>".repeat(9)}</div>
      <div class="b-inhalt">
        <h4>${s.modus === "neu" ? t("neu") : t("bearbeiten")}</h4>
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
          ${s.modus === "bearbeiten" ? `<button class="knopf k-weg ${s.loeschen ? "sicher" : ""}" data-dlg="loeschen"><ha-icon icon="mdi:delete-outline"></ha-icon>${s.loeschen ? t("wirklich") : t("loeschen")}</button>` : ""}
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
        const data = { entity_id: this._config.entity, aufgabe: text };
        if (s.fach) data.fach = s.fach;
        if (s.datum) data.faellig = s.datum;
        if (s.notiz.trim()) data.notiz = s.notiz.trim();
        await this._hass.callService("hausaufgaben", "eintragen", data);
      } else {
        const data = { item: s.uid, rename: s.fach ? `${s.fach}: ${text}` : text, description: s.notiz.trim() };
        if (s.datum) data.due_date = s.datum;
        await this._hass.callService("todo", "update_item", data, { entity_id: this._config.entity });
      }
      this._dlgZu();
    } catch (err) {
      s.fehler = t("speichernFehler", err.message || err);
      this._dlgRender(false);
    }
  }

  async _loeschen() {
    try {
      await this._hass.callService("todo", "remove_item", { item: [this._dlg.uid] }, { entity_id: this._config.entity });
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
