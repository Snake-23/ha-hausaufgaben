"""Benachrichtigungen an die Eltern: erledigt, alles fertig, Erinnerung am Vorabend."""

from __future__ import annotations

from datetime import datetime, time, timedelta
import logging

from homeassistant.components import persistent_notification
from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.event import async_track_time_change

from .const import CONF_BENACHRICHTIGUNG, DEFAULT_ERINNERUNG_ZEIT, NOTIFY_PERSISTENT
from .data import Aufgabe, HausaufgabenData, heute

_LOGGER = logging.getLogger(__name__)

TEXTE = {
    "de": {
        "titel": "📚 Hausaufgaben {kind}",
        "erledigt": "✅ {kind} hat erledigt: {aufgabe}",
        "alles_fertig": "🌟 {kind} hat alles für {tag} erledigt!",
        "offen": "⚠️ Für {tag} ist noch offen: {liste}",
        "ueberfaellig": "⏰ Überfällig: {liste}",
        "test": "📝 {fach}{art} in {tage} Tagen ({datum}): {text}",
        "test_morgen": "📝 Morgen ist {fach}{art}: {text}",
        "art": "-Test",
        "pack": "🎒 Für {tag} einpacken: {liste}",
        "tage": ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"],
        "morgen": "morgen",
        "heute": "heute",
    },
    "en": {
        "titel": "📚 Homework {kind}",
        "erledigt": "✅ {kind} finished: {aufgabe}",
        "alles_fertig": "🌟 {kind} has finished everything for {tag}!",
        "offen": "⚠️ Still open for {tag}: {liste}",
        "ueberfaellig": "⏰ Overdue: {liste}",
        "test": "📝 {fach}{art} in {tage} days ({datum}): {text}",
        "test_morgen": "📝 Tomorrow: {fach}{art}: {text}",
        "art": " test",
        "pack": "🎒 Pack for {tag}: {liste}",
        "tage": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        "morgen": "tomorrow",
        "heute": "today",
    },
}


class Benachrichtiger:
    """Schickt Nachrichten an die eingestellten Ziele."""

    def __init__(self, hass: HomeAssistant, data: HausaufgabenData) -> None:
        self.hass = hass
        self.data = data
        self._abmelden: CALLBACK_TYPE | None = None

    @property
    def einst(self) -> dict:
        return self.data.opt(CONF_BENACHRICHTIGUNG) or {}

    @property
    def t(self) -> dict:
        return TEXTE[self.data.sprache]

    @callback
    def starten(self) -> CALLBACK_TYPE:
        """Ereignisse abonnieren und die tägliche Erinnerung planen."""
        self.data.melder = self._ereignis
        if self.einst.get("ziele") and self.einst.get("erinnerung", True):
            try:
                zeit = time.fromisoformat(str(self.einst.get("zeit", DEFAULT_ERINNERUNG_ZEIT)))
            except ValueError:
                zeit = time(17, 0)
            self._abmelden = async_track_time_change(
                self.hass, self._abends, hour=zeit.hour, minute=zeit.minute, second=0
            )

        @callback
        def stoppen() -> None:
            self.data.melder = None
            if self._abmelden:
                self._abmelden()

        return stoppen

    # ------------------------------------------------------------------ Senden
    async def async_senden(self, nachricht: str) -> None:
        titel = self.t["titel"].format(kind=self.data.kind)
        for ziel in self.einst.get("ziele", []):
            try:
                if ziel == NOTIFY_PERSISTENT:
                    persistent_notification.async_create(
                        self.hass, nachricht, titel, f"hausaufgaben_{self.data.slug}"
                    )
                else:
                    dienst = ziel.removeprefix("notify.")
                    await self.hass.services.async_call(
                        "notify", dienst, {"title": titel, "message": nachricht}, blocking=False
                    )
            except Exception as err:  # noqa: BLE001
                _LOGGER.warning("Benachrichtigung an %s fehlgeschlagen: %s", ziel, err)

    def _tag_text(self, tag) -> str:
        if tag == heute():
            return self.t["heute"]
        if tag == heute() + timedelta(days=1):
            return self.t["morgen"]
        return f"{self.t['tage'][tag.weekday()]} {tag.strftime('%d.%m.')}"

    # ---------------------------------------------------------------- Ereignisse
    @callback
    def _ereignis(self, ereignis: str, aufgabe: Aufgabe | None) -> None:
        if not self.einst.get("ziele"):
            return
        if ereignis == "erledigt" and aufgabe and self.einst.get("erledigt", True):
            z = self.data.zuordnung(aufgabe.summary)
            text = f"{z.fach}: {z.text}" if z.fach else z.text
            self.hass.async_create_task(
                self.async_senden(self.t["erledigt"].format(kind=self.data.kind, aufgabe=text))
            )
        elif ereignis == "alles_fertig" and self.einst.get("alles_fertig", True):
            tag = self._tag_text(self.data.stichtag())
            self.hass.async_create_task(
                self.async_senden(self.t["alles_fertig"].format(kind=self.data.kind, tag=tag))
            )

    async def _abends(self, jetzt: datetime) -> None:
        """Am Vorabend eines Schultags: offene Aufgaben, Tests, Packliste."""
        nachricht = self.erinnerung_text()
        if nachricht:
            await self.async_senden(nachricht)

    def erinnerung_text(self) -> str | None:
        data = self.data
        morgen = heute() + timedelta(days=1)
        if not data.ist_schultag(morgen):
            return None
        teile: list[str] = []
        tag = self._tag_text(morgen)

        def kurz(a: Aufgabe) -> str:
            z = data.zuordnung(a.summary)
            return f"{z.fach}: {z.text}" if z.fach else z.text

        offen = [a for a in data.offen_sortiert() if a.due_date is None or a.due_date <= morgen]
        ueber = [a for a in offen if a.due_date and a.due_date < heute()]
        rest = [a for a in offen if a not in ueber]
        if rest:
            teile.append(self.t["offen"].format(tag=tag, liste=", ".join(kurz(a) for a in rest)))
        if ueber:
            teile.append(self.t["ueberfaellig"].format(liste=", ".join(kurz(a) for a in ueber)))
        if data.extra("tests"):
            for test in data.tests():
                if not test.due_date:
                    continue
                tage = (test.due_date - heute()).days
                z = data.zuordnung(test.summary)
                fach = z.fach or ""
                if tage == 1:
                    teile.append(self.t["test_morgen"].format(fach=fach, art=self.t["art"] if fach else "", text=z.text))
                elif tage == data.test_tage:
                    teile.append(self.t["test"].format(
                        fach=fach, art=self.t["art"] if fach else "", tage=tage,
                        datum=test.due_date.strftime("%d.%m."), text=z.text))
        if data.extra("packliste") and self.einst.get("packliste", True) and (teile or self.einst.get("packliste_immer", False)):
            dinge: list[str] = []
            for eintrag in data.packliste_fuer(morgen):
                for d in eintrag["dinge"]:
                    if d not in dinge:
                        dinge.append(d)
            if dinge:
                teile.append(self.t["pack"].format(tag=tag, liste=", ".join(dinge)))
        return "\n".join(teile) if teile else None
