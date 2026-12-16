"""Datenhaltung: Hausaufgaben, Stundenplan, freie Tage und Rechte eines Kindes."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import asdict, dataclass, fields
from datetime import date, time, timedelta
from typing import Any
import uuid

from homeassistant.config_entries import ConfigEntry, ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util
from homeassistant.util import slugify

from .const import (
    CONF_UMSCHALTEN,
    DEFAULT_UMSCHALTEN,
    ART_HAUSAUFGABE,
    ART_TEST,
    CONF_AB,
    CONF_AUTO_DUE,
    CONF_BENACHRICHTIGUNG,
    CONF_CLEANUP_DAYS,
    CONF_DESIGN,
    CONF_EXTRAS,
    CONF_FAECHER,
    CONF_FERIEN,
    CONF_FREIE_TAGE,
    CONF_KIND,
    CONF_PACKLISTE,
    CONF_PLAN_B,
    CONF_STUNDEN,
    CONF_STUNDENPLAN,
    CONF_TESTS,
    CONF_ZUGRIFF,
    DEFAULT_AUTO_DUE,
    DEFAULT_CLEANUP_DAYS,
    DEFAULT_STUNDEN,
    DEFAULT_TEST_TAGE,
    DOMAIN,
    PACKLISTE_IMMER,
    STORAGE_VERSION,
    TEST_WOERTER,
    WOCHENTAGE,
)
from .faecher import Fach, finde_fach, lade_faecher

STATUS_OFFEN = "needs_action"
STATUS_ERLEDIGT = "completed"

AKTION_ABHAKEN = "abhaken"
AKTION_EINTRAGEN = "eintragen"
AKTION_BEARBEITEN = "bearbeiten"
AKTION_LOESCHEN = "loeschen"


def heute() -> date:
    """Heutiges Datum in der Zeitzone von Home Assistant."""
    return dt_util.now().date()


def kategorie(due: date | None, stichtag: date) -> str:
    if due is None:
        return "ohne Datum"
    if due < stichtag:
        return "überfällig"
    if due == stichtag:
        return "heute"
    if due == stichtag + timedelta(days=1):
        return "morgen"
    return "später"


@dataclass
class Aufgabe:
    """Eine einzelne Hausaufgabe oder ein Test (summary z. B. 'Mathe: S. 42')."""

    uid: str
    summary: str
    status: str = STATUS_OFFEN
    due: str | None = None
    description: str | None = None
    created: str | None = None
    completed_at: str | None = None
    art: str = ART_HAUSAUFGABE

    @classmethod
    def from_dict(cls, raw: dict) -> Aufgabe:
        bekannt = {f.name for f in fields(cls)}
        return cls(**{k: v for k, v in raw.items() if k in bekannt})

    @property
    def erledigt(self) -> bool:
        return self.status == STATUS_ERLEDIGT

    @property
    def ist_test(self) -> bool:
        return self.art == ART_TEST

    @property
    def due_date(self) -> date | None:
        if not self.due:
            return None
        try:
            return date.fromisoformat(self.due[:10])
        except ValueError:
            return None


@dataclass
class Zuordnung:
    fach: str | None
    text: str
    farbe: str | None
    icon: str | None


def alle_daten(hass: HomeAssistant) -> list[HausaufgabenData]:
    """Daten aller geladenen Kinder."""
    return [
        e.runtime_data
        for e in hass.config_entries.async_entries(DOMAIN)
        if e.state in (ConfigEntryState.LOADED, ConfigEntryState.SETUP_IN_PROGRESS)
        and isinstance(getattr(e, "runtime_data", None), HausaufgabenData)
    ]


class HausaufgabenData:
    """Alle Daten eines Kindes plus Speicher, Fächer, Stundenplan und Rechte."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        self.hass = hass
        self.entry = entry
        self.kind: str = entry.data[CONF_KIND]
        self.slug: str = slugify(self.kind) or entry.entry_id[:8]
        self.signal = f"{DOMAIN}_update_{entry.entry_id}"
        self.items: list[Aufgabe] = []
        self._store: Store = Store(hass, STORAGE_VERSION, f"{DOMAIN}.{entry.entry_id}")
        self.faecher: list[Fach] = lade_faecher(self.opt(CONF_FAECHER))
        self.api_frei: dict[str, str] = {}
        # Wird von der Benachrichtigung gesetzt: (Ereignis, Aufgabe) -> None
        self.melder: Callable[[str, Aufgabe | None], None] | None = None

    # ------------------------------------------------------------------ Optionen
    def opt(self, schluessel: str, standard: Any = None) -> Any:
        return self.entry.options.get(schluessel, standard)

    def extra(self, name: str) -> bool:
        return bool((self.opt(CONF_EXTRAS) or {}).get(name, False))

    @property
    def auto_due(self) -> bool:
        return bool(self.opt(CONF_AUTO_DUE, DEFAULT_AUTO_DUE))

    @property
    def cleanup_days(self) -> int:
        return int(self.opt(CONF_CLEANUP_DAYS, DEFAULT_CLEANUP_DAYS))

    @property
    def stunden(self) -> int:
        return int(self.opt(CONF_STUNDEN, DEFAULT_STUNDEN))

    @property
    def design(self) -> str:
        # Einträge aus Version 1.x behalten ihren Schul-Look
        return self.opt(CONF_DESIGN, "schule")

    @property
    def sprache(self) -> str:
        return "de" if (self.hass.config.language or "de").lower().startswith("de") else "en"

    # --------------------------------------------------------- Freie Tage
    @property
    def eigene_frei(self) -> dict[str, str]:
        tage: dict[str, str] = {}
        if not self.extra("ferien"):
            return tage
        for eintrag in self.opt(CONF_FREIE_TAGE) or []:
            try:
                von = date.fromisoformat(eintrag["von"])
                bis = date.fromisoformat(eintrag.get("bis") or eintrag["von"])
            except (KeyError, ValueError):
                continue
            for i in range(min((bis - von).days, 366) + 1):
                tage[(von + timedelta(days=i)).isoformat()] = eintrag.get("name") or ""
        return tage

    def frei_name(self, tag: date) -> str | None:
        """Name des freien Tages (Ferien, Feiertag, eigener Tag) oder None."""
        if not self.extra("ferien"):
            return None
        schluessel = tag.isoformat()
        eigene = self.eigene_frei
        if schluessel in eigene:
            return eigene[schluessel] or ("Frei" if self.sprache == "de" else "Day off")
        return self.api_frei.get(schluessel)

    def ist_schultag(self, tag: date) -> bool:
        return tag.weekday() < 5 and self.frei_name(tag) is None

    def naechster_schultag(self, ab: date | None = None) -> date:
        """Nächster Schultag nach dem angegebenen Tag (Wochenende und freie Tage übersprungen)."""
        tag = (ab or heute()) + timedelta(days=1)
        for _ in range(400):
            if self.ist_schultag(tag):
                return tag
            tag += timedelta(days=1)
        return tag

    def umschaltzeit(self) -> time:
        """Ab dieser Uhrzeit zeigt die Karte den nächsten Schultag statt heute."""
        wert = str(self.opt(CONF_UMSCHALTEN) or DEFAULT_UMSCHALTEN)
        try:
            teile = [int(x) for x in wert.split(":")[:2]]
            return time(teile[0], teile[1] if len(teile) > 1 else 0)
        except (ValueError, IndexError):
            return time(10, 0)

    def stichtag(self) -> date:
        """Der Schultag, für den gerade Hausaufgaben und Packliste gelten.

        An einem Schultag vor der Umschaltzeit (Standard 10 Uhr) ist das heute,
        damit morgens vor der Schule nicht schon der nächste Tag angezeigt wird.
        """
        jetzt = dt_util.now()
        tag = jetzt.date()
        if self.ist_schultag(tag) and jetzt.time() < self.umschaltzeit():
            return tag
        return self.naechster_schultag(tag)

    async def async_ferien_aktualisieren(self, nur_cache: bool = False) -> None:
        if not self.extra("ferien"):
            self.api_frei = {}
            return
        from .ferien import ferien_dienst

        einst = self.opt(CONF_FERIEN) or {}
        if not einst.get("land"):
            self.api_frei = {}
            return
        self.api_frei = await ferien_dienst(self.hass).async_freie_tage(
            einst["land"], einst.get("region"), self.sprache,
            einst.get("schulferien", True), einst.get("feiertage", True), nur_cache,
        )

    # --------------------------------------------------------- A/B-Wochen
    def woche(self, tag: date) -> str | None:
        """'A' oder 'B' für die Woche dieses Tages, None ohne A/B-Wochen."""
        if not self.extra("ab_wochen"):
            return None
        ab = self.opt(CONF_AB) or {}
        try:
            referenz = date.fromisoformat(ab["montag"])
        except (KeyError, ValueError):
            return "A"
        wochen = ((tag - timedelta(days=tag.weekday())) - referenz).days // 7
        gerade = wochen % 2 == 0
        start = ab.get("woche", "A")
        return start if gerade else ("B" if start == "A" else "A")

    def plan_tag(self, wochentag: int, woche: str | None = None) -> list[str]:
        """Fächer eines Wochentags (0 = Montag), leere Stunden als ''."""
        if wochentag > 4:
            return []
        schluessel = CONF_PLAN_B if woche == "B" else CONF_STUNDENPLAN
        plan = list((self.opt(schluessel) or {}).get(str(wochentag), []))[: self.stunden]
        return plan + [""] * (self.stunden - len(plan))

    def plan_fuer(self, tag: date) -> list[str]:
        if not self.ist_schultag(tag):
            return []
        return self.plan_tag(tag.weekday(), self.woche(tag))

    # ------------------------------------------------------------ Zuordnung
    def fach(self, name: str | None) -> Fach | None:
        return finde_fach(self.faecher, name) if name else None

    def zuordnung(self, summary: str) -> Zuordnung:
        """'Mathe: S. 42' oder 'Ma: S. 42' oder 'Mathe S. 42' einem Fach zuordnen."""
        summary = summary.strip()
        if ":" in summary:
            praefix, rest = (t.strip() for t in summary.split(":", 1))
            if 0 < len(praefix) <= 30:
                fach = self.fach(praefix)
                if fach:
                    return Zuordnung(fach.name, rest, fach.farbe, fach.icon)
                return Zuordnung(praefix, rest, None, None)
        erstes, _, rest = summary.partition(" ")
        for fach in self.faecher:
            if fach.name.casefold() == erstes.casefold() and rest.strip():
                return Zuordnung(fach.name, rest.strip(), fach.farbe, fach.icon)
        return Zuordnung(None, summary, None, None)

    def faellig_fuer(self, fach: str | None, ab: date | None = None) -> date:
        """Nächster Schultag mit Unterricht in diesem Fach, sonst nächster Schultag."""
        ab = ab or heute()
        if fach:
            gesucht = fach.casefold()
            tag = ab
            for _ in range(60):
                tag += timedelta(days=1)
                if any(f.casefold() == gesucht for f in self.plan_fuer(tag)):
                    return tag
        return self.naechster_schultag(ab)

    def erkenne_art(self, text: str) -> str:
        if not self.extra("tests"):
            return ART_HAUSAUFGABE
        woerter = {w.strip(".,;:!?()").casefold() for w in text.split()}
        return ART_TEST if woerter & set(TEST_WOERTER) else ART_HAUSAUFGABE

    def anzeige_woche(self) -> list[date]:
        """Fünf Wochentage ab heute (am Wochenende ab Montag).

        Der aktuelle Tag steht immer links, am Freitag sieht man also schon
        Montag bis Donnerstag der nächsten Woche.
        """
        tag = heute()
        tage: list[date] = []
        while len(tage) < 5:
            if tag.weekday() < 5:
                tage.append(tag)
            tag += timedelta(days=1)
        return tage

    # ------------------------------------------------------------ Packliste
    def packliste_fuer(self, tag: date) -> list[dict[str, Any]]:
        """Was für diesen Tag eingepackt werden muss: [{fach, dinge, farbe}]."""
        if not self.extra("packliste"):
            return []
        liste = self.opt(CONF_PACKLISTE) or {}
        ergebnis = []
        immer = [d.strip() for d in str(liste.get(PACKLISTE_IMMER, "")).split(",") if d.strip()]
        if immer and self.ist_schultag(tag):
            ergebnis.append({"fach": None, "dinge": immer, "farbe": None})
        gesehen = set()
        for name in self.plan_fuer(tag):
            if not name or name.casefold() in gesehen:
                continue
            gesehen.add(name.casefold())
            dinge = [d.strip() for d in str(liste.get(name, "")).split(",") if d.strip()]
            if dinge:
                fach = self.fach(name)
                ergebnis.append({"fach": name, "dinge": dinge, "farbe": fach.farbe if fach else None})
        return ergebnis

    @property
    def test_tage(self) -> int:
        return int((self.opt(CONF_TESTS) or {}).get("tage", DEFAULT_TEST_TAGE))

    # ------------------------------------------------------------ Rechte
    def kind_benutzer(self) -> list[str]:
        return list((self.opt(CONF_ZUGRIFF) or {}).get("benutzer", []))

    def rolle(self, user_id: str | None) -> str:
        """'eltern', 'kind' (dieses Kind) oder 'fremd' (ein anderes Kind)."""
        if not user_id:
            return "eltern"
        if user_id in self.kind_benutzer():
            return "kind"
        for andere in alle_daten(self.hass):
            if andere is not self and user_id in andere.kind_benutzer():
                return "fremd"
        return "eltern"

    def darf(self, user_id: str | None, aktion: str) -> bool:
        rolle = self.rolle(user_id)
        if rolle == "eltern":
            return True
        if rolle == "fremd":
            return False
        zugriff = self.opt(CONF_ZUGRIFF) or {}
        if aktion == AKTION_ABHAKEN:
            return True
        if aktion == AKTION_EINTRAGEN:
            return bool(zugriff.get("eintragen", True))
        if aktion == AKTION_BEARBEITEN:
            return bool(zugriff.get("bearbeiten", True))
        if aktion == AKTION_LOESCHEN:
            return bool(zugriff.get("loeschen", False))
        return False

    def darf_sehen(self, user_id: str | None) -> bool:
        return self.rolle(user_id) != "fremd"

    def rechte(self, user_id: str | None) -> dict[str, bool]:
        return {
            a: self.darf(user_id, a)
            for a in (AKTION_ABHAKEN, AKTION_EINTRAGEN, AKTION_BEARBEITEN, AKTION_LOESCHEN)
        } | {"rolle": self.rolle(user_id)}

    # --------------------------------------------------------------- Speichern
    async def async_load(self) -> None:
        raw = await self._store.async_load() or {}
        self.items = [Aufgabe.from_dict(i) for i in raw.get("items", [])]

    async def _async_save(self) -> None:
        await self._store.async_save({"items": [asdict(i) for i in self.items]})
        self.notify()

    async def async_remove_store(self) -> None:
        await self._store.async_remove()

    @callback
    def notify(self) -> None:
        async_dispatcher_send(self.hass, self.signal)

    def _find(self, uid: str) -> Aufgabe | None:
        return next((i for i in self.items if i.uid == uid), None)

    def finde(self, uid: str) -> Aufgabe | None:
        return self._find(uid)

    def _melden(self, ereignis: str, aufgabe: Aufgabe | None = None) -> None:
        if self.melder:
            self.melder(ereignis, aufgabe)

    # ------------------------------------------------------------ Bearbeiten
    async def async_add(
        self,
        summary: str,
        due: date | None = None,
        description: str | None = None,
        status: str = STATUS_OFFEN,
        fach: str | None = None,
        art: str | None = None,
    ) -> Aufgabe:
        summary = summary.strip()
        if fach and fach.strip():
            bekannt = self.fach(fach)
            summary = f"{bekannt.name if bekannt else fach.strip()}: {summary}"
        if art not in (ART_TEST, ART_HAUSAUFGABE) or not self.extra("tests"):
            art = self.erkenne_art(summary)
        if due is None and self.auto_due:
            due = self.faellig_fuer(self.zuordnung(summary).fach)
        jetzt = dt_util.now().isoformat()
        aufgabe = Aufgabe(
            uid=uuid.uuid4().hex,
            summary=summary,
            status=status,
            due=due.isoformat() if due else None,
            description=description or None,
            created=jetzt,
            completed_at=jetzt if status == STATUS_ERLEDIGT else None,
            art=art,
        )
        self.items.append(aufgabe)
        await self._async_save()
        return aufgabe

    async def async_update(
        self,
        uid: str,
        summary: str | None,
        status: str | None,
        due: date | None,
        description: str | None,
        art: str | None = None,
    ) -> None:
        aufgabe = self._find(uid)
        if aufgabe is None:
            raise KeyError(uid)
        war_fertig = self.fertig()
        neu_erledigt = False
        if summary is not None:
            aufgabe.summary = summary.strip()
        if art in (ART_TEST, ART_HAUSAUFGABE) and self.extra("tests"):
            aufgabe.art = art
        if status is not None and status != aufgabe.status:
            aufgabe.status = status
            aufgabe.completed_at = (
                dt_util.now().isoformat() if status == STATUS_ERLEDIGT else None
            )
            neu_erledigt = status == STATUS_ERLEDIGT
        aufgabe.due = due.isoformat() if due else None
        aufgabe.description = description or None
        await self._async_save()
        if neu_erledigt:
            self._melden("erledigt", aufgabe)
            if not war_fertig and self.fertig():
                self._melden("alles_fertig", None)

    async def async_delete(self, uids: list[str]) -> None:
        weg = set(uids)
        self.items = [i for i in self.items if i.uid not in weg]
        await self._async_save()

    async def async_move(self, uid: str, previous_uid: str | None) -> None:
        aufgabe = self._find(uid)
        if aufgabe is None:
            raise KeyError(uid)
        self.items.remove(aufgabe)
        if previous_uid is None:
            self.items.insert(0, aufgabe)
        else:
            vorher = self._find(previous_uid)
            pos = self.items.index(vorher) + 1 if vorher else len(self.items)
            self.items.insert(pos, aufgabe)
        await self._async_save()

    async def async_cleanup(self) -> None:
        """Vergangene Tests abhaken, Erledigtes nach X Tagen löschen (0 = nie)."""
        geaendert = False
        tag = heute()
        for a in self.items:
            if a.ist_test and not a.erledigt and a.due_date and a.due_date < tag:
                a.status = STATUS_ERLEDIGT
                a.completed_at = dt_util.now().isoformat()
                geaendert = True
        tage = self.cleanup_days
        if tage > 0:
            grenze = dt_util.now() - timedelta(days=tage)

            def behalten(a: Aufgabe) -> bool:
                if not a.erledigt or not a.completed_at:
                    return True
                zeitpunkt = dt_util.parse_datetime(a.completed_at)
                return zeitpunkt is None or zeitpunkt > grenze

            vorher = len(self.items)
            self.items = [a for a in self.items if behalten(a)]
            geaendert = geaendert or len(self.items) != vorher
        if geaendert:
            await self._async_save()

    # ---------------------------------------------------------------- Abfragen
    def offen(self) -> list[Aufgabe]:
        """Offene Hausaufgaben (ohne Tests)."""
        return [a for a in self.items if not a.erledigt and not a.ist_test]

    def offen_sortiert(self) -> list[Aufgabe]:
        return sorted(self.offen(), key=lambda a: (a.due_date or date.max, a.summary))

    def tests(self) -> list[Aufgabe]:
        return sorted(
            [a for a in self.items if a.ist_test and not a.erledigt],
            key=lambda a: (a.due_date or date.max, a.summary),
        )

    def fertig(self) -> bool:
        stichtag = self.stichtag()
        return not any(a.due_date is None or a.due_date <= stichtag for a in self.offen())

    def fortschritt(self) -> dict[str, int]:
        """Erledigt/gesamt für alles, was bis zum nächsten Schultag fällig ist."""
        tag = heute()
        stichtag = self.stichtag()
        relevant = [
            a for a in self.items
            if not a.ist_test
            and (
                (not a.erledigt and (a.due_date is None or a.due_date <= stichtag))
                or (a.erledigt and a.due_date and tag <= a.due_date <= stichtag)
                or (a.erledigt and a.completed_at and (dt_util.parse_datetime(a.completed_at) or dt_util.now()).date() == tag)
            )
        ]
        fertig = sum(1 for a in relevant if a.erledigt)
        return {"erledigt": fertig, "gesamt": len(relevant)}

    def aufgabe_dict(self, a: Aufgabe, stichtag: date) -> dict[str, Any]:
        z = self.zuordnung(a.summary)
        return {
            "uid": a.uid,
            "summary": a.summary,
            "fach": z.fach,
            "aufgabe": z.text,
            "farbe": z.farbe,
            "icon": z.icon,
            "faellig": a.due,
            "kategorie": kategorie(a.due_date, stichtag),
            "tage": (a.due_date - stichtag).days if a.due_date else None,
            "notiz": a.description,
            "erledigt": a.erledigt,
            "art": a.art,
        }

    def als_dict(self, user_id: str | None = None) -> dict[str, Any]:
        """Alles, was die Dashboard-Karte braucht."""
        tag = heute()
        woche = self.anzeige_woche()
        naechster = self.naechster_schultag(tag)
        fokus = self.stichtag()
        erledigt = [a for a in self.items if a.erledigt]
        erledigt.sort(key=lambda a: a.completed_at or "", reverse=True)
        ab = self.woche(woche[0])
        return {
            "kind": self.kind,
            "entity_id": None,
            "design": self.design,
            "sprache": self.sprache,
            "extras": {e: self.extra(e) for e in ("ferien", "tests", "packliste", "ab_wochen")},
            "rechte": self.rechte(user_id),
            "heute": tag.isoformat(),
            "naechster_schultag": naechster.isoformat(),
            "fokus_tag": fokus.isoformat(),
            "frei_heute": self.frei_name(tag),
            "frei_bis": self._frei_bis(tag),
            "stunden": self.stunden,
            "woche": [d.isoformat() for d in woche],
            "woche_ab": ab,
            "woche_ab_tage": [self.woche(d) for d in woche],
            "woche_frei": [self.frei_name(d) for d in woche],
            "wochentage": WOCHENTAGE,
            "stundenplan": [self.plan_tag(d.weekday(), self.woche(d)) for d in woche],
            "faecher": [f.als_dict() for f in self.faecher],
            "vorschlag": {
                f.name: self.faellig_fuer(f.name, tag).isoformat() for f in self.faecher
            },
            "fertig": self.fertig(),
            "fortschritt": self.fortschritt(),
            "packliste": {"tag": fokus.isoformat(), "liste": self.packliste_fuer(fokus)},
            "tests": [self.aufgabe_dict(a, tag) for a in self.tests()],
            "offen": [self.aufgabe_dict(a, tag) for a in self.offen_sortiert()],
            "erledigt": [self.aufgabe_dict(a, tag) for a in erledigt],
        }

    def _frei_bis(self, tag: date) -> str | None:
        """Wenn heute frei ist: letzter freier Tag dieser Ferien (ohne Wochenende danach)."""
        if self.frei_name(tag) is None:
            return None
        letzter = tag
        pruef = tag
        for _ in range(120):
            pruef += timedelta(days=1)
            if self.ist_schultag(pruef):
                break
            if pruef.weekday() < 5:
                letzter = pruef
        return letzter.isoformat()
