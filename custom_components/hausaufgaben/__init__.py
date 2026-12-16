"""Hausaufgaben: Hausaufgabenheft mit Stundenplan für Kinder in Home Assistant."""

from __future__ import annotations

from datetime import datetime
import logging
from pathlib import Path

import voluptuous as vol

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import ATTR_ENTITY_ID, Platform
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.typing import ConfigType

from .const import (
    ATTR_AUFGABE,
    ATTR_FACH,
    ATTR_FAELLIG,
    ATTR_NOTIZ,
    CARD_URL,
    FRONTEND_URL,
    DOMAIN,
    SERVICE_EINTRAGEN,
    VERSION,
)
from .benachrichtigung import Benachrichtiger
from .data import AKTION_EINTRAGEN, HausaufgabenData
from .websocket import async_setup_websocket, finde_daten

_LOGGER = logging.getLogger(__name__)

PLATFORMS = [Platform.TODO, Platform.SENSOR, Platform.BINARY_SENSOR]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

EINTRAGEN_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_ENTITY_ID): cv.entity_id,
        vol.Optional(ATTR_FACH): cv.string,
        vol.Required(ATTR_AUFGABE): cv.string,
        vol.Optional(ATTR_FAELLIG): cv.date,
        vol.Optional(ATTR_NOTIZ): cv.string,
        vol.Optional("art"): vol.In(["hausaufgabe", "test"]),
    }
)


async def _karte_registrieren(hass: HomeAssistant) -> None:
    """Dashboard-Karte bereitstellen, ohne dass man sie als Ressource eintragen muss."""
    try:
        from homeassistant.components.frontend import add_extra_js_url
        from homeassistant.components.http import StaticPathConfig

        ordner = Path(__file__).parent / "frontend"
        await hass.http.async_register_static_paths(
            [StaticPathConfig(FRONTEND_URL, str(ordner), False)]
        )
        add_extra_js_url(hass, f"{CARD_URL}?v={VERSION}")
    except Exception:  # noqa: BLE001
        _LOGGER.warning(
            "Dashboard-Karte konnte nicht automatisch geladen werden. "
            "Bitte %s als Ressource (JavaScript-Modul) eintragen.", CARD_URL
        )


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Dienst, Websocket und Dashboard-Karte registrieren."""

    async def _eintragen(call: ServiceCall) -> None:
        entity_id = call.data[ATTR_ENTITY_ID]
        data = finde_daten(hass, entity_id)
        if data is None:
            raise ServiceValidationError(
                translation_domain=DOMAIN,
                translation_key="keine_liste",
                translation_placeholders={"entity_id": entity_id},
            )
        if not data.darf(call.context.user_id, AKTION_EINTRAGEN):
            raise ServiceValidationError(
                translation_domain=DOMAIN,
                translation_key="keine_berechtigung",
                translation_placeholders={"kind": data.kind},
            )
        await data.async_add(
            call.data[ATTR_AUFGABE],
            call.data.get(ATTR_FAELLIG),
            call.data.get(ATTR_NOTIZ),
            fach=call.data.get(ATTR_FACH),
            art=call.data.get("art"),
        )

    hass.services.async_register(
        DOMAIN, SERVICE_EINTRAGEN, _eintragen, schema=EINTRAGEN_SCHEMA
    )
    async_setup_websocket(hass)
    if hass.http is not None:
        await _karte_registrieren(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    data = HausaufgabenData(hass, entry)
    await data.async_load()
    entry.runtime_data = data
    # Ferien/Feiertage: Zwischenspeicher sofort, aus dem Internet im Hintergrund (max. 1x pro Woche)
    await data.async_ferien_aktualisieren(nur_cache=True)

    async def _ferien_holen() -> None:
        vorher = dict(data.api_frei)
        await data.async_ferien_aktualisieren()
        if data.api_frei != vorher:
            data.notify()

    entry.async_create_background_task(hass, _ferien_holen(), "hausaufgaben_ferien")
    await data.async_cleanup()
    entry.async_on_unload(Benachrichtiger(hass, data).starten())

    async def _tageswechsel(now: datetime) -> None:
        # Nach Mitternacht: Ferien prüfen, Erledigtes aufräumen, "heute/morgen" neu berechnen
        await data.async_ferien_aktualisieren()
        await data.async_cleanup()
        data.notify()

    entry.async_on_unload(
        async_track_time_change(hass, _tageswechsel, hour=0, minute=0, second=5)
    )
    async def _umschalten(now: datetime) -> None:
        # Ab der Umschaltzeit (Standard 10 Uhr) gilt der nächste Schultag
        data.notify()

    umschalt = data.umschaltzeit()
    entry.async_on_unload(
        async_track_time_change(hass, _umschalten, hour=umschalt.hour, minute=umschalt.minute, second=2)
    )
    entry.async_on_unload(entry.add_update_listener(_optionen_geaendert))

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    data.notify()  # offene Dashboard-Karten nach Neuladen aktualisieren
    return True


async def _optionen_geaendert(hass: HomeAssistant, entry: ConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Gespeicherte Aufgaben löschen, wenn ein Kind entfernt wird."""
    await HausaufgabenData(hass, entry).async_remove_store()
