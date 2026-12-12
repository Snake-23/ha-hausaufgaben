"""Gemeinsame Basis für alle Entitäten eines Kindes."""

from __future__ import annotations

from homeassistant.core import callback
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity import Entity

from .const import DOMAIN
from .data import HausaufgabenData


class HausaufgabenEntity(Entity):
    """Basisklasse: ein Gerät pro Kind, Update per Signal."""

    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, data: HausaufgabenData) -> None:
        self._data = data
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, data.entry.entry_id)},
            name=f"Hausaufgaben {data.kind}",
            manufacturer="Hausaufgaben",
            model="Hausaufgabenheft",
            entry_type=DeviceEntryType.SERVICE,
        )

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self.async_on_remove(
            async_dispatcher_connect(self.hass, self._data.signal, self._handle_update)
        )

    @callback
    def _handle_update(self) -> None:
        self.async_write_ha_state()
