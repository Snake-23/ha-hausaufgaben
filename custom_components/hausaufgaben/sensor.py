"""Sensoren: Zähler und nächste Fälligkeit."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import date, timedelta
from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorEntityDescription,
    SensorStateClass,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .data import HausaufgabenData, heute
from .const import WOCHENTAGE
from .entity import HausaufgabenEntity


def _anzahl(bedingung: Callable[[date | None, date], bool]):
    def fn(data: HausaufgabenData) -> int:
        tag = heute()
        return sum(1 for a in data.offen() if bedingung(a.due_date, tag))

    return fn


def _plan_morgen(data: HausaufgabenData) -> str:
    tag = data.naechster_schultag()
    faecher = [f for f in data.plan_fuer(tag) if f]
    return ", ".join(faecher)[:250] if faecher else "frei"


def _naechster_test(data: HausaufgabenData) -> date | None:
    termine = [a.due_date for a in data.tests() if a.due_date]
    return min(termine) if termine else None


def _packliste(data: HausaufgabenData) -> str:
    dinge = []
    for eintrag in data.packliste_fuer(data.naechster_schultag()):
        for d in eintrag["dinge"]:
            if d not in dinge:
                dinge.append(d)
    return ", ".join(dinge)[:250] if dinge else "-"


def _naechste(data: HausaufgabenData) -> date | None:
    termine = [a.due_date for a in data.offen() if a.due_date]
    return min(termine) if termine else None


@dataclass(frozen=True, kw_only=True)
class HausaufgabenSensorDescription(SensorEntityDescription):
    value_fn: Callable[[HausaufgabenData], Any]
    mit_liste: bool = False


SENSOREN: tuple[HausaufgabenSensorDescription, ...] = (
    HausaufgabenSensorDescription(
        key="offen",
        translation_key="offen",
        icon="mdi:format-list-checks",
        state_class=SensorStateClass.MEASUREMENT,
        value_fn=lambda d: len(d.offen()),
        mit_liste=True,
    ),
    HausaufgabenSensorDescription(
        key="heute_faellig",
        translation_key="heute_faellig",
        icon="mdi:calendar-today",
        state_class=SensorStateClass.MEASUREMENT,
        value_fn=_anzahl(lambda due, tag: due == tag),
    ),
    HausaufgabenSensorDescription(
        key="morgen_faellig",
        translation_key="morgen_faellig",
        icon="mdi:calendar-arrow-right",
        state_class=SensorStateClass.MEASUREMENT,
        value_fn=_anzahl(lambda due, tag: due == tag + timedelta(days=1)),
    ),
    HausaufgabenSensorDescription(
        key="ueberfaellig",
        translation_key="ueberfaellig",
        icon="mdi:alert-circle",
        state_class=SensorStateClass.MEASUREMENT,
        value_fn=_anzahl(lambda due, tag: due is not None and due < tag),
    ),
    HausaufgabenSensorDescription(
        key="naechste_faelligkeit",
        translation_key="naechste_faelligkeit",
        icon="mdi:calendar-clock",
        device_class=SensorDeviceClass.DATE,
        value_fn=_naechste,
    ),
    HausaufgabenSensorDescription(
        key="stundenplan",
        translation_key="stundenplan",
        icon="mdi:timetable",
        value_fn=_plan_morgen,
    ),
)

EXTRA_SENSOREN: dict[str, HausaufgabenSensorDescription] = {
    "tests": HausaufgabenSensorDescription(
        key="naechster_test",
        translation_key="naechster_test",
        icon="mdi:file-document-edit",
        device_class=SensorDeviceClass.DATE,
        value_fn=_naechster_test,
    ),
    "packliste": HausaufgabenSensorDescription(
        key="packliste",
        translation_key="packliste",
        icon="mdi:bag-personal",
        value_fn=_packliste,
    ),
}


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    data: HausaufgabenData = entry.runtime_data
    beschreibungen = list(SENSOREN) + [
        desc for extra, desc in EXTRA_SENSOREN.items() if data.extra(extra)
    ]
    async_add_entities(HausaufgabenSensor(data, desc) for desc in beschreibungen)


class HausaufgabenSensor(HausaufgabenEntity, SensorEntity):
    entity_description: HausaufgabenSensorDescription

    def __init__(
        self, data: HausaufgabenData, description: HausaufgabenSensorDescription
    ) -> None:
        super().__init__(data)
        self.entity_description = description
        self._attr_unique_id = f"{data.entry.entry_id}_{description.key}"
        self.entity_id = f"sensor.hausaufgaben_{data.slug}_{description.key}"

    @property
    def native_value(self) -> Any:
        return self.entity_description.value_fn(self._data)

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        key = self.entity_description.key
        if key == "stundenplan":
            tag = self._data.naechster_schultag()
            return {
                "tag": tag.isoformat(),
                "stunden": self._data.plan_fuer(tag),
                "woche": {
                    name: self._data.plan_tag(i)
                    for i, name in enumerate(WOCHENTAGE)
                },
                "faecher": [f.als_dict() for f in self._data.faecher],
            }
        if key == "naechster_test":
            tag = heute()
            return {"tests": [self._data.aufgabe_dict(a, tag) for a in self._data.tests()]}
        if key == "packliste":
            tag = self._data.naechster_schultag()
            return {"tag": tag.isoformat(), "liste": self._data.packliste_fuer(tag)}
        if not self.entity_description.mit_liste:
            return None
        tag = heute()
        return {
            "kind": self._data.kind,
            "aufgaben": [
                self._data.aufgabe_dict(a, tag) for a in self._data.offen_sortiert()
            ],
        }
