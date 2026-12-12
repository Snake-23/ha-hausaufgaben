"""Datenhaltung: speichert die Hausaufgaben eines Kindes dauerhaft in .storage."""

from __future__ import annotations

from dataclasses import asdict, dataclass, fields
from datetime import date, timedelta
from typing import Any
import uuid

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util
from homeassistant.util import slugify

from .const import (
    CONF_AUTO_DUE,
    CONF_CLEANUP_DAYS,
    CONF_FAECHER,
    CONF_KIND,
    CONF_STUNDEN,
    CONF_STUNDENPLAN,
    DEFAULT_AUTO_DUE,
    DEFAULT_CLEANUP_DAYS,
    DEFAULT_STUNDEN,
    DOMAIN,
    STORAGE_VERSION,
    WOCHENTAGE,
)
from .faecher import Fach, finde_fach, lade_faecher

STATUS_OFFEN = "needs_action"
STATUS_ERLEDIGT = "completed"


def heute() -> date:
    """Heutiges Datum in der Zeitzone von Home Assistant."""
    return dt_util.now().date()


def naechster_schultag(ab: date | None = None) -> date:
    """Nächster Werktag (Mo-Fr) nach dem angegebenen Tag."""
    tag = (ab or heute()) + timedelta(days=1)
    while tag.weekday() >= 5:
        tag += timedelta(days=1)
    return tag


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
    """Eine einzelne Hausaufgabe (summary z. B. 'Mathe: S. 42')."""

    uid: str
    summary: str
    status: str = STATUS_OFFEN
    due: str | None = None
    description: str | None = None
    created: str | None = None
    completed_at: str | None = None

    @classmethod
    def from_dict(cls, raw: dict) -> Aufgabe:
        bekannt = {f.name for f in fields(cls)}
        return cls(**{k: v for k, v in raw.items() if k in bekannt})

    @property
    def erledigt(self) -> bool:
        return self.status == STATUS_ERLEDIGT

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


class HausaufgabenData:
    """Alle Hausaufgaben eines Kindes plus Speicher, Fächer und Stundenplan."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        self.hass = hass
        self.entry = entry
        self.kind: str = entry.data[CONF_KIND]
        self.slug: str = slugify(self.kind) or entry.entry_id[:8]
        self.signal = f"{DOMAIN}_update_{entry.entry_id}"
        self.items: list[Aufgabe] = []
        self._store: Store = Store(hass, STORAGE_VERSION, f"{DOMAIN}.{entry.entry_id}")
        self.faecher: list[Fach] = lade_faecher(entry.options.get(CONF_FAECHER))

    # ------------------------------------------------------------------ Optionen
    @property
    def auto_due(self) -> bool:
        return bool(self.entry.options.get(CONF_AUTO_DUE, DEFAULT_AUTO_DUE))

    @property
    def cleanup_days(self) -> int:
        return int(self.entry.options.get(CONF_CLEANUP_DAYS, DEFAULT_CLEANUP_DAYS))

    @property
    def stunden(self) -> int:
        return int(self.entry.options.get(CONF_STUNDEN, DEFAULT_STUNDEN))

    def plan_tag(self, wochentag: int) -> list[str]:
        """Fächer eines Wochentags (0 = Montag), leere Stunden als ''."""
        if wochentag > 4:
            return []
        plan = self.entry.options.get(CONF_STUNDENPLAN, {}).get(str(wochentag), [])
        plan = list(plan)[: self.stunden]
        return plan + [""] * (self.stunden - len(plan))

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
        """Nächster Tag mit Unterricht in diesem Fach, sonst nächster Schultag."""
        ab = ab or heute()
        if fach:
            gesucht = fach.casefold()
            for i in range(1, 15):
                tag = ab + timedelta(days=i)
                if any(f.casefold() == gesucht for f in self.plan_tag(tag.weekday())):
                    return tag
        return naechster_schultag(ab)

    def anzeige_woche(self) -> list[date]:
        """Mo-Fr der aktuellen Woche, am Wochenende die nächste Woche."""
        tag = heute()
        montag = tag - timedelta(days=tag.weekday())
        if tag.weekday() >= 5:
            montag += timedelta(days=7)
        return [montag + timedelta(days=i) for i in range(5)]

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

    # ------------------------------------------------------------ Bearbeiten
    async def async_add(
        self,
        summary: str,
        due: date | None = None,
        description: str | None = None,
        status: str = STATUS_OFFEN,
        fach: str | None = None,
    ) -> Aufgabe:
        summary = summary.strip()
        if fach and fach.strip():
            bekannt = self.fach(fach)
            summary = f"{bekannt.name if bekannt else fach.strip()}: {summary}"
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
    ) -> None:
        aufgabe = self._find(uid)
        if aufgabe is None:
            raise KeyError(uid)
        if summary is not None:
            aufgabe.summary = summary.strip()
        if status is not None and status != aufgabe.status:
            aufgabe.status = status
            aufgabe.completed_at = (
                dt_util.now().isoformat() if status == STATUS_ERLEDIGT else None
            )
        aufgabe.due = due.isoformat() if due else None
        aufgabe.description = description or None
        await self._async_save()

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
        """Erledigte Aufgaben nach X Tagen automatisch löschen (0 = nie)."""
        tage = self.cleanup_days
        if tage <= 0:
            return
        grenze = dt_util.now() - timedelta(days=tage)
        vorher = len(self.items)

        def behalten(a: Aufgabe) -> bool:
            if not a.erledigt or not a.completed_at:
                return True
            zeitpunkt = dt_util.parse_datetime(a.completed_at)
            return zeitpunkt is None or zeitpunkt > grenze

        self.items = [a for a in self.items if behalten(a)]
        if len(self.items) != vorher:
            await self._async_save()

    # ---------------------------------------------------------------- Abfragen
    def offen(self) -> list[Aufgabe]:
        return [a for a in self.items if not a.erledigt]

    def offen_sortiert(self) -> list[Aufgabe]:
        return sorted(self.offen(), key=lambda a: (a.due_date or date.max, a.summary))

    def fertig(self) -> bool:
        stichtag = naechster_schultag()
        return not any(a.due_date is None or a.due_date <= stichtag for a in self.offen())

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
            "notiz": a.description,
            "erledigt": a.erledigt,
        }

    def als_dict(self) -> dict[str, Any]:
        """Alles, was die Dashboard-Karte braucht."""
        tag = heute()
        offen = self.offen_sortiert()
        erledigt = [a for a in self.items if a.erledigt]
        erledigt.sort(key=lambda a: a.completed_at or "", reverse=True)
        return {
            "kind": self.kind,
            "heute": tag.isoformat(),
            "naechster_schultag": naechster_schultag(tag).isoformat(),
            "stunden": self.stunden,
            "woche": [d.isoformat() for d in self.anzeige_woche()],
            "wochentage": WOCHENTAGE,
            "stundenplan": [self.plan_tag(i) for i in range(5)],
            "faecher": [f.als_dict() for f in self.faecher],
            "vorschlag": {
                f.name: self.faellig_fuer(f.name, tag).isoformat() for f in self.faecher
            },
            "fertig": self.fertig(),
            "offen": [self.aufgabe_dict(a, tag) for a in offen],
            "erledigt": [self.aufgabe_dict(a, tag) for a in erledigt],
        }
