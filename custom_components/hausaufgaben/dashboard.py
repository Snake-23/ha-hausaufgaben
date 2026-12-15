"""Fertige Dashboard-YAML erzeugen."""

from __future__ import annotations

from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.util import slugify

from .const import DOMAIN


def todo_entity_id(hass: HomeAssistant, entry_id: str | None, kind: str) -> str:
    """Tatsächliche Entitäts-ID der Liste, sonst die erwartete."""
    if entry_id:
        echte = er.async_get(hass).async_get_entity_id("todo", DOMAIN, f"{entry_id}_todo")
        if echte:
            return echte
    return f"todo.hausaufgaben_{slugify(kind)}"


def dashboard_yaml() -> str:
    """Ein Dashboard für alle: Kinder sehen ihre eigene Liste, Eltern können umschalten."""
    return (
        "views:\n"
        "  - title: Hausaufgaben\n"
        "    path: hausaufgaben\n"
        "    icon: mdi:school\n"
        "    type: panel\n"
        "    cards:\n"
        "      - type: custom:hausaufgaben-card\n"
    )


def karten_yaml(entity_id: str, design: str) -> str:
    return f"type: custom:hausaufgaben-card\nentity: {entity_id}\ndesign: {design}\n"


def platzhalter(kind: str, entity_id: str, design: str) -> dict[str, str]:
    """Platzhalter für die Beschreibung im Einrichtungsdialog."""
    return {
        "kind": kind,
        "dashboard": f"```yaml\n{dashboard_yaml()}```",
        "karte": f"```yaml\n{karten_yaml(entity_id, design)}```",
    }
