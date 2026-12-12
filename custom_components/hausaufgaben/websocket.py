"""Websocket-Schnittstelle für die Dashboard-Karte."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_connect

from .const import DOMAIN
from .data import HausaufgabenData


def _entry_id(hass: HomeAssistant, entity_id: str) -> str | None:
    eintrag = er.async_get(hass).async_get(entity_id)
    if eintrag is None or eintrag.platform != DOMAIN:
        return None
    return eintrag.config_entry_id


def finde_daten(hass: HomeAssistant, entity_id: str) -> HausaufgabenData | None:
    """Daten zu einer Entität dieser Integration (Liste oder Sensor) finden."""
    entry_id = _entry_id(hass, entity_id)
    entry = hass.config_entries.async_get_entry(entry_id) if entry_id else None
    if (
        entry is None
        or entry.domain != DOMAIN
        or entry.state not in (ConfigEntryState.LOADED, ConfigEntryState.SETUP_IN_PROGRESS)
    ):
        return None
    return getattr(entry, "runtime_data", None)


@callback
def async_setup_websocket(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_abonnieren)


@callback
@websocket_api.websocket_command(
    {
        vol.Required("type"): "hausaufgaben/subscribe",
        vol.Required("entity_id"): str,
    }
)
def ws_abonnieren(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Schickt alle Daten eines Kindes und danach jede Änderung."""
    entity_id = msg["entity_id"]
    entry_id = _entry_id(hass, entity_id)
    if entry_id is None or finde_daten(hass, entity_id) is None:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND,
            f"{entity_id} ist keine Hausaufgabenliste",
        )
        return

    @callback
    def senden() -> None:
        data = finde_daten(hass, entity_id)
        if data is not None:
            connection.send_message(websocket_api.event_message(msg["id"], data.als_dict()))

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(
        hass, f"{DOMAIN}_update_{entry_id}", senden
    )
    connection.send_result(msg["id"])
    senden()
