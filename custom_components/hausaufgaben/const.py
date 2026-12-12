"""Konstanten für die Hausaufgaben-Integration."""

import json
from pathlib import Path

DOMAIN = "hausaufgaben"
# Versionsnummer steht nur an einer Stelle: in der manifest.json
VERSION: str = json.loads((Path(__file__).parent / "manifest.json").read_text("utf-8"))["version"]

CONF_KIND = "kind"
CONF_AUTO_DUE = "auto_faellig"
CONF_CLEANUP_DAYS = "erledigte_loeschen_nach"
CONF_STUNDEN = "stunden"
CONF_FAECHER = "faecher"
CONF_STUNDENPLAN = "stundenplan"
CONF_PLAN_JETZT = "stundenplan_jetzt"

DEFAULT_AUTO_DUE = True
DEFAULT_CLEANUP_DAYS = 7
DEFAULT_STUNDEN = 6
MAX_STUNDEN = 10

STORAGE_VERSION = 1

SERVICE_EINTRAGEN = "eintragen"

ATTR_FACH = "fach"
ATTR_AUFGABE = "aufgabe"
ATTR_FAELLIG = "faellig"
ATTR_NOTIZ = "notiz"

FRONTEND_URL = "/hausaufgaben"
CARD_URL = f"{FRONTEND_URL}/hausaufgaben-card.js"

WOCHENTAGE = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag"]

# Typische Schulfächer mit Standardfarbe und Symbol
STANDARD_FAECHER: dict[str, tuple[str, str]] = {
    "Deutsch": ("#E53935", "mdi:book-open-page-variant"),
    "Mathe": ("#1E88E5", "mdi:calculator-variant"),
    "Sachunterricht": ("#43A047", "mdi:leaf"),
    "Englisch": ("#FBC02D", "mdi:translate"),
    "Kunst": ("#8E24AA", "mdi:palette"),
    "Musik": ("#EC407A", "mdi:music"),
    "Sport": ("#FB8C00", "mdi:run-fast"),
    "Religion": ("#6D4C41", "mdi:candle"),
    "Ethik": ("#5C6BC0", "mdi:head-lightbulb"),
    "Werken": ("#8D6E63", "mdi:hammer-screwdriver"),
    "Klassenleiterstunde": ("#00897B", "mdi:account-group-outline"),
    "Französisch": ("#3949AB", "mdi:alpha-f-box"),
    "Latein": ("#795548", "mdi:pillar"),
    "Biologie": ("#7CB342", "mdi:sprout"),
    "Physik": ("#5E35B1", "mdi:atom"),
    "Chemie": ("#00ACC1", "mdi:flask"),
    "Geschichte": ("#A1887F", "mdi:castle"),
    "Erdkunde": ("#26A69A", "mdi:earth"),
    "Informatik": ("#546E7A", "mdi:laptop"),
    "Sozialkunde": ("#D81B60", "mdi:account-group"),
    "Förderunterricht": ("#78909C", "mdi:hand-heart"),
}

GRUNDSCHULE = [
    "Deutsch", "Mathe", "Sachunterricht", "Englisch", "Kunst", "Musik",
    "Sport", "Religion", "Werken", "Klassenleiterstunde",
]

PALETTE = [
    "#E53935", "#1E88E5", "#43A047", "#FBC02D", "#8E24AA", "#FB8C00",
    "#00ACC1", "#EC407A", "#6D4C41", "#3949AB", "#7CB342", "#546E7A",
]

STANDARD_ICON = "mdi:notebook"
