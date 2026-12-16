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

# Version 2.0
CONF_DESIGN = "design"
CONF_EXTRAS = "extras"
CONF_FERIEN = "ferien"
CONF_FREIE_TAGE = "freie_tage"
CONF_PACKLISTE = "packliste"
CONF_PLAN_B = "stundenplan_b"
CONF_AB = "ab_wochen"
CONF_TESTS = "tests"
CONF_BENACHRICHTIGUNG = "benachrichtigung"
CONF_ZUGRIFF = "zugriff"
CONF_UMSCHALTEN = "umschalten"
DEFAULT_UMSCHALTEN = "10:00:00"

DESIGNS = ["glas", "hell", "schule"]
DEFAULT_DESIGN = "glas"
EXTRAS = ["ferien", "tests", "packliste", "ab_wochen"]

ART_HAUSAUFGABE = "hausaufgabe"
ART_TEST = "test"
# Wörter, an denen ein Test / eine Klassenarbeit erkannt wird
TEST_WOERTER = [
    "test", "klassenarbeit", "arbeit", "klausur", "lernkontrolle", "lzk", "kontrolle",
    "vokabeltest", "diktat", "quiz", "exam", "prüfung", "pruefung", "leistungskontrolle",
]

PACKLISTE_IMMER = "_immer"
DEFAULT_TEST_TAGE = 3
DEFAULT_ERINNERUNG_ZEIT = "17:00:00"
NOTIFY_PERSISTENT = "persistent_notification"

OPENHOLIDAYS_URL = "https://openholidaysapi.org"
# Ersatz, falls die Ferien-Schnittstelle bei der Einrichtung nicht erreichbar ist
BUNDESLAENDER = {
    "DE-BW": "Baden-Württemberg", "DE-BY": "Bayern", "DE-BE": "Berlin", "DE-BB": "Brandenburg",
    "DE-HB": "Bremen", "DE-HH": "Hamburg", "DE-HE": "Hessen", "DE-MV": "Mecklenburg-Vorpommern",
    "DE-NI": "Niedersachsen", "DE-NW": "Nordrhein-Westfalen", "DE-RP": "Rheinland-Pfalz",
    "DE-SL": "Saarland", "DE-SN": "Sachsen", "DE-ST": "Sachsen-Anhalt",
    "DE-SH": "Schleswig-Holstein", "DE-TH": "Thüringen",
}
LAENDER = {"DE": "Deutschland", "AT": "Österreich", "CH": "Schweiz", "LI": "Liechtenstein",
           "LU": "Luxemburg", "NL": "Niederlande", "BE": "Belgien", "FR": "Frankreich",
           "IT": "Italien", "ES": "Spanien", "PT": "Portugal", "PL": "Polen", "CZ": "Tschechien",
           "SK": "Slowakei", "HU": "Ungarn", "SI": "Slowenien", "HR": "Kroatien", "IE": "Irland"}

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

# Englische Fächer (wenn Home Assistant auf Englisch eingestellt ist)
STANDARD_FAECHER_EN: dict[str, tuple[str, str]] = {
    "English": ("#E53935", "mdi:book-open-page-variant"),
    "Maths": ("#1E88E5", "mdi:calculator-variant"),
    "Science": ("#43A047", "mdi:leaf"),
    "German": ("#FBC02D", "mdi:translate"),
    "French": ("#3949AB", "mdi:alpha-f-box"),
    "Spanish": ("#F4511E", "mdi:alpha-s-box"),
    "Art": ("#8E24AA", "mdi:palette"),
    "Music": ("#EC407A", "mdi:music"),
    "PE": ("#FB8C00", "mdi:run-fast"),
    "Religious Education": ("#6D4C41", "mdi:candle"),
    "Design & Technology": ("#8D6E63", "mdi:hammer-screwdriver"),
    "Form Time": ("#00897B", "mdi:account-group-outline"),
    "History": ("#A1887F", "mdi:castle"),
    "Geography": ("#26A69A", "mdi:earth"),
    "Computing": ("#546E7A", "mdi:laptop"),
    "Biology": ("#7CB342", "mdi:sprout"),
    "Chemistry": ("#00ACC1", "mdi:flask"),
    "Physics": ("#5E35B1", "mdi:atom"),
    "Citizenship": ("#D81B60", "mdi:account-group"),
}

GRUNDSCHULE_EN = [
    "English", "Maths", "Science", "Art", "Music", "PE",
    "Religious Education", "Design & Technology", "Form Time",
]

GRUNDSCHULE = [
    "Deutsch", "Mathe", "Sachunterricht", "Englisch", "Kunst", "Musik",
    "Sport", "Religion", "Werken", "Klassenleiterstunde",
]

PALETTE = [
    "#E53935", "#1E88E5", "#43A047", "#FBC02D", "#8E24AA", "#FB8C00",
    "#00ACC1", "#EC407A", "#6D4C41", "#3949AB", "#7CB342", "#546E7A",
]

STANDARD_ICON = "mdi:notebook"
