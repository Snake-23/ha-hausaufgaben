"""Binärsensor 'Fertig': alles bis zum nächsten Schultag erledigt."""

from __future__ import annotations

from homeassistant.components.binary_sensor import BinarySensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .data import HausaufgabenData
from .entity import HausaufgabenEntity


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    async_add_entities([HausaufgabenFertig(entry.runtime_data)])


class HausaufgabenFertig(HausaufgabenEntity, BinarySensorEntity):
    """An = nichts Offenes, das bis zum nächsten Schultag fällig ist.

    Überfällige Aufgaben und Aufgaben ohne Datum zählen als offen.
    """

    _attr_translation_key = "fertig"

    def __init__(self, data: HausaufgabenData) -> None:
        super().__init__(data)
        self._attr_unique_id = f"{data.entry.entry_id}_fertig"
        self.entity_id = f"binary_sensor.hausaufgaben_{data.slug}_fertig"

    @property
    def is_on(self) -> bool:
        return self._data.fertig()

    @property
    def icon(self) -> str:
        return "mdi:check-decagram" if self.is_on else "mdi:book-clock"
