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
from .data import HausaufgabenData, alle_daten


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


def todo_entity(hass: HomeAssistant, data: HausaufgabenData) -> str | None:
    return er.async_get(hass).async_get_entity_id("todo", DOMAIN, f"{data.entry.entry_id}_todo")


@callback
def async_setup_websocket(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_abonnieren)
    websocket_api.async_register_command(hass, ws_kinder)
    websocket_api.async_register_command(hass, ws_art)


@callback
@websocket_api.websocket_command({vol.Required("type"): "hausaufgaben/kinder"})
def ws_kinder(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Welche Kinder darf der angemeldete Benutzer sehen? Eigene zuerst."""
    user_id = connection.user.id if connection.user else None
    kinder = []
    for data in alle_daten(hass):
        if not data.darf_sehen(user_id):
            continue
        entity_id = todo_entity(hass, data)
        if entity_id:
            kinder.append({
                "entity_id": entity_id,
                "kind": data.kind,
                "design": data.design,
                "rolle": data.rolle(user_id),
                "offen": len(data.offen()),
            })
    kinder.sort(key=lambda k: (k["rolle"] != "kind", k["kind"].casefold()))
    connection.send_result(msg["id"], kinder)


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
    data = finde_daten(hass, entity_id) if entry_id else None
    if data is None:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND, f"{entity_id} ist keine Hausaufgabenliste"
        )
        return
    user_id = connection.user.id if connection.user else None
    if not data.darf_sehen(user_id):
        connection.send_error(
            msg["id"], websocket_api.ERR_UNAUTHORIZED, "Diese Liste gehört einem anderen Kind"
        )
        return

    @callback
    def senden() -> None:
        aktuell = finde_daten(hass, entity_id)
        if aktuell is not None:
            inhalt = aktuell.als_dict(user_id)
            inhalt["entity_id"] = entity_id
            connection.send_message(websocket_api.event_message(msg["id"], inhalt))

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(
        hass, f"{DOMAIN}_update_{entry_id}", senden
    )
    connection.send_result(msg["id"])
    senden()


@websocket_api.websocket_command(
    {
        vol.Required("type"): "hausaufgaben/art",
        vol.Required("entity_id"): str,
        vol.Required("uid"): str,
        vol.Required("art"): vol.In(["hausaufgabe", "test"]),
    }
)
@websocket_api.async_response
async def ws_art(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Hausaufgabe zu Test machen oder umgekehrt."""
    data = finde_daten(hass, msg["entity_id"])
    user_id = connection.user.id if connection.user else None
    if data is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Liste nicht gefunden")
        return
    if not data.darf(user_id, "bearbeiten"):
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, "Keine Berechtigung")
        return
    aufgabe = data.finde(msg["uid"])
    if aufgabe is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Aufgabe nicht gefunden")
        return
    await data.async_update(aufgabe.uid, None, None, aufgabe.due_date, aufgabe.description, art=msg["art"])
    connection.send_result(msg["id"])
