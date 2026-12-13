"""Fertige Dashboard-YAML für ein Kind erzeugen."""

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


def _text(wert: str) -> str:
    """Namen sicher als YAML-Text schreiben."""
    return '"' + wert.replace("\\", "\\\\").replace('"', '\\"') + '"'


def dashboard_yaml(kind: str, entity_id: str) -> str:
    """Komplettes Dashboard (eine Ansicht pro Kind), Panel = ganze Bildschirmfläche."""
    pfad = slugify(kind) or "kind"
    return (
        "views:\n"
        f"  - title: {_text(kind)}\n"
        f"    path: {pfad}\n"
        "    icon: mdi:school\n"
        "    type: panel\n"
        "    cards:\n"
        "      - type: custom:hausaufgaben-card\n"
        f"        entity: {entity_id}\n"
    )


def karten_yaml(entity_id: str) -> str:
    return f"type: custom:hausaufgaben-card\nentity: {entity_id}\n"


def platzhalter(kind: str, entity_id: str) -> dict[str, str]:
    """Platzhalter für die Beschreibung im Einrichtungsdialog."""
    return {
        "kind": kind,
        "dashboard": f"```yaml\n{dashboard_yaml(kind, entity_id)}```",
        "karte": f"```yaml\n{karten_yaml(entity_id)}```",
    }
