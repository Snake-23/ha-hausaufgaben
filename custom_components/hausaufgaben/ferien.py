"""Feiertage und Schulferien über die freie OpenHolidays-Schnittstelle.

Die Daten werden zwischengespeichert, damit alles auch ohne Internet weiterläuft.
"""

from __future__ import annotations

import asyncio
from datetime import date, timedelta
import logging
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import BUNDESLAENDER, DOMAIN, LAENDER, OPENHOLIDAYS_URL

_LOGGER = logging.getLogger(__name__)

NEU_LADEN_NACH = timedelta(days=7)
ZEITLIMIT = 15


def _name(eintraege: list[dict] | None, sprache: str) -> str:
    """Text in der gewünschten Sprache, sonst den ersten."""
    eintraege = eintraege or []
    for e in eintraege:
        if str(e.get("language", "")).lower() == sprache.lower():
            return str(e.get("text", ""))
    return str(eintraege[0].get("text", "")) if eintraege else ""


def _tage(start: str, ende: str) -> list[date]:
    try:
        von, bis = date.fromisoformat(start[:10]), date.fromisoformat(ende[:10])
    except (TypeError, ValueError):
        return []
    if bis < von or (bis - von).days > 120:
        return []
    return [von + timedelta(days=i) for i in range((bis - von).days + 1)]


def auswerten(eintraege: list[dict], region: str | None, sprache: str) -> dict[str, str]:
    """API-Antwort in {Datum: Name} umwandeln (nur landesweit oder passende Region)."""
    ergebnis: dict[str, str] = {}
    for e in eintraege or []:
        if e.get("regionalScope") == "Local":
            continue
        codes = [s.get("code") for s in e.get("subdivisions") or []]
        if not e.get("nationwide") and region and region not in codes:
            continue
        name = _name(e.get("name"), sprache)
        for tag in _tage(e.get("startDate", ""), e.get("endDate", "")):
            ergebnis.setdefault(tag.isoformat(), name)
    return ergebnis


class FerienDienst:
    """Ein Dienst für alle Kinder, Daten je Land/Region/Sprache."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store: Store = Store(hass, 1, f"{DOMAIN}.ferien")
        self._daten: dict[str, dict[str, Any]] = {}
        self._geladen = False
        self._sperre = asyncio.Lock()

    async def _cache_laden(self) -> None:
        if not self._geladen:
            self._daten = await self._store.async_load() or {}
            self._geladen = True

    async def _get(self, pfad: str, params: dict[str, str]) -> Any:
        session = async_get_clientsession(self.hass)
        async with asyncio.timeout(ZEITLIMIT):
            antwort = await session.get(
                f"{OPENHOLIDAYS_URL}/{pfad}", params=params, headers={"accept": "application/json"}
            )
            antwort.raise_for_status()
            return await antwort.json(content_type=None)

    async def async_freie_tage(
        self, land: str, region: str | None, sprache: str, schulferien: bool, feiertage: bool,
        nur_cache: bool = False,
    ) -> dict[str, str]:
        """{Datum: Name} aller freien Tage. Lädt bei Bedarf neu, sonst aus dem Zwischenspeicher."""
        async with self._sperre:
            await self._cache_laden()
            schluessel = f"{land}|{region or ''}|{sprache}"
            eintrag = self._daten.get(schluessel)
            alt = True
            if eintrag:
                geholt = dt_util.parse_datetime(eintrag.get("geholt", ""))
                alt = geholt is None or dt_util.utcnow() - geholt > NEU_LADEN_NACH
            if alt and not nur_cache:
                neu = await self._holen(land, region, sprache)
                if neu is not None:
                    eintrag = neu
                    self._daten[schluessel] = neu
                    await self._store.async_save(self._daten)
        tage: dict[str, str] = {}
        if eintrag:
            if schulferien:
                tage.update(eintrag.get("ferien", {}))
            if feiertage:
                tage.update(eintrag.get("feiertage", {}))  # Feiertagsname hat Vorrang
        return tage

    async def _holen(self, land: str, region: str | None, sprache: str) -> dict[str, Any] | None:
        heute = dt_util.now().date()
        params = {
            "countryIsoCode": land,
            "languageIsoCode": sprache.upper(),
            "validFrom": (heute - timedelta(days=60)).isoformat(),
            "validTo": (heute + timedelta(days=420)).isoformat(),
        }
        if region:
            params["subdivisionCode"] = region
        try:
            feiertage = await self._get("PublicHolidays", params)
            ferien = await self._get("SchoolHolidays", params)
        except Exception as err:  # noqa: BLE001
            _LOGGER.warning("Ferien und Feiertage konnten nicht geladen werden (%s), nutze gespeicherte Daten", err)
            return None
        return {
            "geholt": dt_util.utcnow().isoformat(),
            "feiertage": auswerten(feiertage, region, sprache),
            "ferien": auswerten(ferien, region, sprache),
        }

    async def async_laender(self, sprache: str) -> dict[str, str]:
        try:
            antwort = await self._get("Countries", {"languageIsoCode": sprache.upper()})
            laender = {str(e["isoCode"]): _name(e.get("name"), sprache) for e in antwort if e.get("isoCode")}
            if laender:
                return dict(sorted(laender.items(), key=lambda x: (x[0] != "DE", x[1])))
        except Exception:  # noqa: BLE001
            pass
        return LAENDER

    async def async_regionen(self, land: str, sprache: str) -> dict[str, str]:
        try:
            antwort = await self._get(
                "Subdivisions", {"countryIsoCode": land, "languageIsoCode": sprache.upper()}
            )
            regionen = {
                str(e["code"]): _name(e.get("name"), sprache) or str(e.get("shortName", e["code"]))
                for e in antwort if e.get("code")
            }
            if regionen:
                return dict(sorted(regionen.items(), key=lambda x: x[1]))
        except Exception:  # noqa: BLE001
            pass
        return BUNDESLAENDER if land == "DE" else {}


def ferien_dienst(hass: HomeAssistant) -> FerienDienst:
    daten = hass.data.setdefault(DOMAIN, {})
    if "ferien" not in daten:
        daten["ferien"] = FerienDienst(hass)
    return daten["ferien"]
