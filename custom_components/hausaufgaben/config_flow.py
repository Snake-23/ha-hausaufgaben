"""Einrichtung über die Oberfläche: Kind, Fächer, Stundenplan, Extras, Benachrichtigungen, Rechte."""

from __future__ import annotations

from copy import deepcopy
from datetime import date, timedelta
from typing import Any

import voluptuous as vol

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.core import callback
from homeassistant.helpers.selector import (
    BooleanSelector,
    ColorRGBSelector,
    DateSelector,
    NumberSelector,
    NumberSelectorConfig,
    NumberSelectorMode,
    SelectOptionDict,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
    TextSelector,
    TimeSelector,
)
from homeassistant.util import dt as dt_util
from homeassistant.util import slugify

from .const import (
    CONF_UMSCHALTEN,
    DEFAULT_UMSCHALTEN,
    CONF_AB,
    CONF_AUTO_DUE,
    CONF_BENACHRICHTIGUNG,
    CONF_CLEANUP_DAYS,
    CONF_DESIGN,
    CONF_EXTRAS,
    CONF_FAECHER,
    CONF_FERIEN,
    CONF_FREIE_TAGE,
    CONF_KIND,
    CONF_PACKLISTE,
    CONF_PLAN_B,
    CONF_PLAN_JETZT,
    CONF_STUNDEN,
    CONF_STUNDENPLAN,
    CONF_TESTS,
    CONF_ZUGRIFF,
    DEFAULT_AUTO_DUE,
    DEFAULT_CLEANUP_DAYS,
    DEFAULT_DESIGN,
    DEFAULT_ERINNERUNG_ZEIT,
    DEFAULT_STUNDEN,
    DEFAULT_TEST_TAGE,
    DESIGNS,
    DOMAIN,
    EXTRAS,
    GRUNDSCHULE,
    GRUNDSCHULE_EN,
    MAX_STUNDEN,
    NOTIFY_PERSISTENT,
    PACKLISTE_IMMER,
    STANDARD_FAECHER,
    STANDARD_FAECHER_EN,
)
from .dashboard import platzhalter, todo_entity_id
from .faecher import bereinige_namen, hex_zu_rgb, standard_farbe
from .ferien import ferien_dienst

STUNDEN_SELECTOR = NumberSelector(
    NumberSelectorConfig(min=1, max=MAX_STUNDEN, step=1, mode=NumberSelectorMode.BOX)
)

PLAN_A = [f"plan_{i}" for i in range(5)]
PLAN_B = [f"plan_b_{i}" for i in range(5)]
REIHENFOLGE = [
    "faecher", "farben", "extras", "ab", *PLAN_A, *PLAN_B,
    "ferien", "region", "freie_tage", "packliste", "tests",
    "benachrichtigung", "zugriff", "dashboard",
]
PACK_VORSCHLAG = {"sport": "Sportzeug, Turnschuhe", "pe": "PE kit, trainers"}


def standard_optionen() -> dict[str, Any]:
    return {
        CONF_AUTO_DUE: DEFAULT_AUTO_DUE,
        CONF_CLEANUP_DAYS: DEFAULT_CLEANUP_DAYS,
        CONF_STUNDEN: DEFAULT_STUNDEN,
        CONF_FAECHER: [],
        CONF_STUNDENPLAN: {},
        CONF_PLAN_B: {},
        CONF_DESIGN: DEFAULT_DESIGN,
        CONF_EXTRAS: {e: False for e in EXTRAS},
        CONF_FERIEN: {},
        CONF_FREIE_TAGE: [],
        CONF_PACKLISTE: {},
        CONF_AB: {},
        CONF_TESTS: {"tage": DEFAULT_TEST_TAGE},
        CONF_BENACHRICHTIGUNG: {},
        CONF_ZUGRIFF: {},
        CONF_UMSCHALTEN: DEFAULT_UMSCHALTEN,
    }


class _SchulSchritte:
    """Gemeinsame Schritte für Einrichtung und Optionen."""

    _daten: dict[str, Any]
    _plan_jetzt: bool = True

    async def _nach(self, schritt: str) -> ConfigFlowResult:
        raise NotImplementedError

    # ------------------------------------------------------------- Hilfen
    def _sprache(self) -> str:
        return "de" if (self.hass.config.language or "de").lower().startswith("de") else "en"

    def _fachnamen(self) -> list[str]:
        return [f["name"] for f in self._daten[CONF_FAECHER]]

    def _extra(self, name: str) -> bool:
        return bool(self._daten[CONF_EXTRAS].get(name))

    def _passt(self, schritt: str) -> bool:
        """Gehört der Schritt bei den aktuellen Einstellungen dazu?"""
        hat_faecher = bool(self._daten[CONF_FAECHER])
        if schritt in PLAN_A:
            return self._plan_jetzt and hat_faecher
        if schritt in PLAN_B:
            return self._plan_jetzt and hat_faecher and self._extra("ab_wochen")
        if schritt == "farben":
            return hat_faecher
        if schritt == "ab":
            return self._extra("ab_wochen")
        if schritt in ("ferien", "region", "freie_tage"):
            return self._extra("ferien")
        if schritt == "packliste":
            return self._extra("packliste") and hat_faecher
        if schritt == "tests":
            return self._extra("tests")
        return True

    async def _gehe(self, schritt: str) -> ConfigFlowResult:
        return await getattr(self, f"async_step_{schritt}")()

    # ---------------------------------------------------------- Fächer wählen
    async def async_step_faecher(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            namen = bereinige_namen(user_input.get(CONF_FAECHER, []))
            alt = {f["name"].casefold(): f for f in self._daten[CONF_FAECHER]}
            self._daten[CONF_FAECHER] = [
                alt.get(n.casefold(), {"name": n, "farbe": hex_zu_rgb(standard_farbe(n, i))})
                for i, n in enumerate(namen)
            ]
            erlaubt = {n.casefold() for n in namen}
            for schluessel in (CONF_STUNDENPLAN, CONF_PLAN_B):
                for tag, stunden in self._daten[schluessel].items():
                    self._daten[schluessel][tag] = [s if s.casefold() in erlaubt else "" for s in stunden]
            return await self._nach("faecher")

        deutsch = self._sprache() == "de"
        aktuell = self._fachnamen() or (GRUNDSCHULE if deutsch else GRUNDSCHULE_EN)
        katalog = STANDARD_FAECHER if deutsch else STANDARD_FAECHER_EN
        auswahl = bereinige_namen(list(katalog) + aktuell)
        schema = vol.Schema({
            vol.Optional(CONF_FAECHER, default=aktuell): SelectSelector(
                SelectSelectorConfig(options=auswahl, multiple=True, custom_value=True,
                                     mode=SelectSelectorMode.DROPDOWN)
            )
        })
        return self.async_show_form(step_id="faecher", data_schema=schema)

    async def async_step_farben(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            for fach in self._daten[CONF_FAECHER]:
                if fach["name"] in user_input:
                    fach["farbe"] = list(user_input[fach["name"]])
            return await self._nach("farben")
        schema = vol.Schema({
            vol.Optional(fach["name"], default=fach.get("farbe") or hex_zu_rgb(standard_farbe(fach["name"], i))): ColorRGBSelector()
            for i, fach in enumerate(self._daten[CONF_FAECHER])
        })
        return self.async_show_form(step_id="farben", data_schema=schema)

    # -------------------------------------------------------- Design und Extras
    async def async_step_extras(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            gewaehlt = set(user_input.get(CONF_EXTRAS, []))
            self._daten[CONF_EXTRAS] = {e: e in gewaehlt for e in EXTRAS}
            self._daten[CONF_DESIGN] = user_input.get(CONF_DESIGN, DEFAULT_DESIGN)
            return await self._nach("extras")
        an = [e for e in EXTRAS if self._extra(e)]
        schema = vol.Schema({
            vol.Required(CONF_DESIGN, default=self._daten.get(CONF_DESIGN, DEFAULT_DESIGN)): SelectSelector(
                SelectSelectorConfig(options=DESIGNS, translation_key="design", mode=SelectSelectorMode.LIST)
            ),
            vol.Optional(CONF_EXTRAS, default=an): SelectSelector(
                SelectSelectorConfig(options=EXTRAS, translation_key="extras", multiple=True,
                                     mode=SelectSelectorMode.LIST)
            ),
        })
        return self.async_show_form(step_id="extras", data_schema=schema)

    async def async_step_ab(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        heute = dt_util.now().date()
        montag = heute - timedelta(days=heute.weekday())
        if heute.weekday() >= 5:
            montag += timedelta(days=7)
        if user_input is not None:
            self._daten[CONF_AB] = {"montag": montag.isoformat(), "woche": str(user_input["woche"]).upper()}
            return await self._nach("ab")
        aktuell = str(self._daten.get(CONF_AB, {}).get("woche", "A")).lower()
        schema = vol.Schema({
            vol.Required("woche", default=aktuell): SelectSelector(
                SelectSelectorConfig(options=["a", "b"], translation_key="woche", mode=SelectSelectorMode.LIST)
            )
        })
        return self.async_show_form(
            step_id="ab", data_schema=schema,
            description_placeholders={"datum": montag.strftime("%d.%m.%Y")},
        )

    # ---------------------------------------------------------- Stundenplan
    async def _plan_schritt(self, tag: int, user_input: dict[str, Any] | None, b: bool) -> ConfigFlowResult:
        schluessel = CONF_PLAN_B if b else CONF_STUNDENPLAN
        schritt = f"plan_b_{tag}" if b else f"plan_{tag}"
        stunden = int(self._daten[CONF_STUNDEN])
        if user_input is not None:
            plan = [str(user_input.get(f"stunde_{i}") or "") for i in range(1, stunden + 1)]
            while plan and not plan[-1]:
                plan.pop()
            self._daten[schluessel][str(tag)] = plan
            return await self._nach(schritt)
        vorhanden = self._daten[schluessel].get(str(tag), [])
        if b and not vorhanden:
            vorhanden = self._daten[CONF_STUNDENPLAN].get(str(tag), [])  # A-Plan als Vorlage
        auswahl = SelectSelector(SelectSelectorConfig(options=self._fachnamen(), mode=SelectSelectorMode.DROPDOWN))
        felder = {}
        for i in range(1, stunden + 1):
            wert = vorhanden[i - 1] if i - 1 < len(vorhanden) else ""
            felder[vol.Optional(f"stunde_{i}", description={"suggested_value": wert or None})] = auswahl
        woche = ""
        if self._extra("ab_wochen"):
            woche = " · B" if b else " · A"
        return self.async_show_form(
            step_id=schritt, data_schema=vol.Schema(felder), description_placeholders={"woche": woche}
        )

    async def async_step_plan_0(self, user_input=None): return await self._plan_schritt(0, user_input, False)
    async def async_step_plan_1(self, user_input=None): return await self._plan_schritt(1, user_input, False)
    async def async_step_plan_2(self, user_input=None): return await self._plan_schritt(2, user_input, False)
    async def async_step_plan_3(self, user_input=None): return await self._plan_schritt(3, user_input, False)
    async def async_step_plan_4(self, user_input=None): return await self._plan_schritt(4, user_input, False)
    async def async_step_plan_b_0(self, user_input=None): return await self._plan_schritt(0, user_input, True)
    async def async_step_plan_b_1(self, user_input=None): return await self._plan_schritt(1, user_input, True)
    async def async_step_plan_b_2(self, user_input=None): return await self._plan_schritt(2, user_input, True)
    async def async_step_plan_b_3(self, user_input=None): return await self._plan_schritt(3, user_input, True)
    async def async_step_plan_b_4(self, user_input=None): return await self._plan_schritt(4, user_input, True)

    # ------------------------------------------------------ Ferien und freie Tage
    async def async_step_ferien(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            alt = self._daten.get(CONF_FERIEN, {})
            self._daten[CONF_FERIEN] = {
                "land": user_input["land"],
                "region": alt.get("region") if alt.get("land") == user_input["land"] else None,
                "schulferien": user_input.get("schulferien", True),
                "feiertage": user_input.get("feiertage", True),
            }
            return await self._nach("ferien")
        laender = await ferien_dienst(self.hass).async_laender(self._sprache())
        einst = self._daten.get(CONF_FERIEN, {})
        schema = vol.Schema({
            vol.Required("land", default=einst.get("land", "DE" if "DE" in laender else next(iter(laender)))): SelectSelector(
                SelectSelectorConfig(options=[SelectOptionDict(value=k, label=v) for k, v in laender.items()],
                                     mode=SelectSelectorMode.DROPDOWN)
            ),
            vol.Required("schulferien", default=einst.get("schulferien", True)): BooleanSelector(),
            vol.Required("feiertage", default=einst.get("feiertage", True)): BooleanSelector(),
        })
        return self.async_show_form(step_id="ferien", data_schema=schema)

    async def async_step_region(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        einst = self._daten[CONF_FERIEN]
        if user_input is not None:
            einst["region"] = user_input.get("region") or None
            return await self._nach("region")
        regionen = await ferien_dienst(self.hass).async_regionen(einst.get("land", "DE"), self._sprache())
        if not regionen:
            einst["region"] = None
            return await self._nach("region")
        standard = einst.get("region") if einst.get("region") in regionen else None
        schema = vol.Schema({
            vol.Required("region", **({"default": standard} if standard else {})): SelectSelector(
                SelectSelectorConfig(options=[SelectOptionDict(value=k, label=v) for k, v in regionen.items()],
                                     mode=SelectSelectorMode.DROPDOWN)
            )
        })
        return self.async_show_form(step_id="region", data_schema=schema)

    async def async_step_freie_tage(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        tage: list[dict] = self._daten[CONF_FREIE_TAGE]
        fehler: dict[str, str] = {}
        if user_input is not None:
            weg = set(user_input.get("loeschen", []))
            if weg:
                self._daten[CONF_FREIE_TAGE] = tage = [t for i, t in enumerate(tage) if str(i) not in weg]
            von, bis = user_input.get("von"), user_input.get("bis")
            if von:
                bis = bis or von
                if date.fromisoformat(bis) < date.fromisoformat(von):
                    fehler["bis"] = "bis_vor_von"
                else:
                    tage.append({"von": von, "bis": bis, "name": (user_input.get("name") or "").strip()})
                    tage.sort(key=lambda t: t["von"])
            if not fehler:
                if user_input.get("weiter"):
                    return self._freie_tage_form({})
                return await self._nach("freie_tage")
        return self._freie_tage_form(fehler)

    def _freie_tage_form(self, fehler: dict[str, str]) -> ConfigFlowResult:
        tage = self._daten[CONF_FREIE_TAGE]
        felder: dict = {
            vol.Optional("name"): TextSelector(),
            vol.Optional("von"): DateSelector(),
            vol.Optional("bis"): DateSelector(),
            vol.Optional("weiter", default=False): BooleanSelector(),
        }
        if tage:
            optionen = [
                SelectOptionDict(
                    value=str(i),
                    label=f"{t.get('name') or '—'}: {date.fromisoformat(t['von']).strftime('%d.%m.%Y')}"
                    + ("" if t["bis"] == t["von"] else f" – {date.fromisoformat(t['bis']).strftime('%d.%m.%Y')}"),
                )
                for i, t in enumerate(tage)
            ]
            felder[vol.Optional("loeschen", default=[])] = SelectSelector(
                SelectSelectorConfig(options=optionen, multiple=True, mode=SelectSelectorMode.LIST)
            )
        return self.async_show_form(
            step_id="freie_tage", data_schema=vol.Schema(felder), errors=fehler,
            description_placeholders={"anzahl": str(len(tage))},
        )

    # ------------------------------------------------------------- Packliste
    async def async_step_packliste(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            self._daten[CONF_PACKLISTE] = {k: str(v).strip() for k, v in user_input.items() if str(v).strip()}
            return await self._nach("packliste")
        vorhanden = self._daten.get(CONF_PACKLISTE) or {}
        felder: dict = {}
        felder[vol.Optional(PACKLISTE_IMMER, description={"suggested_value": vorhanden.get(PACKLISTE_IMMER)})] = TextSelector()
        for fach in self._fachnamen():
            wert = vorhanden.get(fach) if vorhanden else PACK_VORSCHLAG.get(fach.casefold())
            felder[vol.Optional(fach, description={"suggested_value": wert})] = TextSelector()
        return self.async_show_form(step_id="packliste", data_schema=vol.Schema(felder))

    # ----------------------------------------------------------------- Tests
    async def async_step_tests(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            self._daten[CONF_TESTS] = {"tage": int(user_input["tage"])}
            return await self._nach("tests")
        schema = vol.Schema({
            vol.Required("tage", default=int(self._daten.get(CONF_TESTS, {}).get("tage", DEFAULT_TEST_TAGE))): NumberSelector(
                NumberSelectorConfig(min=1, max=14, step=1, mode=NumberSelectorMode.BOX)
            )
        })
        return self.async_show_form(step_id="tests", data_schema=schema)

    # ------------------------------------------------------ Benachrichtigungen
    async def async_step_benachrichtigung(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            self._daten[CONF_BENACHRICHTIGUNG] = {
                "ziele": list(user_input.get("ziele", [])),
                "erledigt": user_input.get("erledigt", True),
                "alles_fertig": user_input.get("alles_fertig", True),
                "erinnerung": user_input.get("erinnerung", True),
                "zeit": user_input.get("zeit", DEFAULT_ERINNERUNG_ZEIT),
                "packliste_immer": user_input.get("packliste_immer", False),
            }
            return await self._nach("benachrichtigung")
        einst = self._daten.get(CONF_BENACHRICHTIGUNG) or {}
        dienste = sorted(
            n for n in self.hass.services.async_services_for_domain("notify")
            if n not in ("send_message", "persistent_notification", "notify")
        )
        optionen = [SelectOptionDict(value=NOTIFY_PERSISTENT, label="Home Assistant")]
        optionen += [SelectOptionDict(value=f"notify.{n}", label=n.replace("mobile_app_", "📱 ").replace("_", " ")) for n in dienste]
        gueltig = {o["value"] for o in optionen}
        felder: dict = {
            vol.Optional("ziele", default=[z for z in einst.get("ziele", []) if z in gueltig]): SelectSelector(
                SelectSelectorConfig(options=optionen, multiple=True, mode=SelectSelectorMode.LIST)
            ),
            vol.Required("erledigt", default=einst.get("erledigt", True)): BooleanSelector(),
            vol.Required("alles_fertig", default=einst.get("alles_fertig", True)): BooleanSelector(),
            vol.Required("erinnerung", default=einst.get("erinnerung", True)): BooleanSelector(),
            vol.Required("zeit", default=einst.get("zeit", DEFAULT_ERINNERUNG_ZEIT)): TimeSelector(),
        }
        if self._extra("packliste"):
            felder[vol.Required("packliste_immer", default=einst.get("packliste_immer", False))] = BooleanSelector()
        return self.async_show_form(step_id="benachrichtigung", data_schema=vol.Schema(felder))

    # ----------------------------------------------------------------- Rechte
    async def async_step_zugriff(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            self._daten[CONF_ZUGRIFF] = {
                "benutzer": list(user_input.get("benutzer", [])),
                "eintragen": user_input.get("eintragen", True),
                "bearbeiten": user_input.get("bearbeiten", True),
                "loeschen": user_input.get("loeschen", False),
            }
            return await self._nach("zugriff")
        einst = self._daten.get(CONF_ZUGRIFF) or {}
        benutzer = [
            u for u in await self.hass.auth.async_get_users()
            if not u.system_generated and u.is_active
        ]
        optionen = [
            SelectOptionDict(value=u.id, label=f"{u.name}{' (Admin)' if u.is_admin else ''}")
            for u in sorted(benutzer, key=lambda u: (u.name or "").casefold())
        ]
        gueltig = {o["value"] for o in optionen}
        schema = vol.Schema({
            vol.Optional("benutzer", default=[b for b in einst.get("benutzer", []) if b in gueltig]): SelectSelector(
                SelectSelectorConfig(options=optionen, multiple=True, mode=SelectSelectorMode.LIST)
            ),
            vol.Required("eintragen", default=einst.get("eintragen", True)): BooleanSelector(),
            vol.Required("bearbeiten", default=einst.get("bearbeiten", True)): BooleanSelector(),
            vol.Required("loeschen", default=einst.get("loeschen", False)): BooleanSelector(),
        })
        return self.async_show_form(step_id="zugriff", data_schema=schema)


class HausaufgabenConfigFlow(_SchulSchritte, ConfigFlow, domain=DOMAIN):
    """Kind hinzufügen."""

    VERSION = 1

    def __init__(self) -> None:
        self._daten = standard_optionen()
        self._kind = ""
        self._plan_jetzt = True

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            name = user_input[CONF_KIND].strip()
            if not slugify(name):
                errors[CONF_KIND] = "name_ungueltig"
            else:
                await self.async_set_unique_id(slugify(name))
                self._abort_if_unique_id_configured()
                self._kind = name
                self._daten[CONF_STUNDEN] = int(user_input[CONF_STUNDEN])
                self._plan_jetzt = user_input[CONF_PLAN_JETZT]
                return await self.async_step_faecher()
        schema = vol.Schema({
            vol.Required(CONF_KIND): TextSelector(),
            vol.Required(CONF_STUNDEN, default=DEFAULT_STUNDEN): STUNDEN_SELECTOR,
            vol.Required(CONF_PLAN_JETZT, default=True): BooleanSelector(),
        })
        return self.async_show_form(step_id="user", data_schema=schema, errors=errors)

    async def _nach(self, schritt: str) -> ConfigFlowResult:
        for naechster in REIHENFOLGE[REIHENFOLGE.index(schritt) + 1:]:
            if self._passt(naechster):
                return await self._gehe(naechster)
        return await self.async_step_dashboard()

    async def async_step_dashboard(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Zum Schluss die fertige Dashboard-YAML zum Kopieren zeigen."""
        if user_input is not None:
            return self.async_create_entry(title=self._kind, data={CONF_KIND: self._kind}, options=self._daten)
        entity_id = todo_entity_id(self.hass, None, self._kind)
        return self.async_show_form(
            step_id="dashboard", data_schema=vol.Schema({}),
            description_placeholders=platzhalter(self._kind, entity_id, self._daten.get(CONF_DESIGN, DEFAULT_DESIGN)),
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return HausaufgabenOptionsFlow()


GRUPPEN = {
    "m_faecher": ["faecher", "farben"],
    "m_plan": [*PLAN_A, *PLAN_B],
    "m_extras": ["extras", "ab", "ferien", "region", "packliste", "tests"],
    "m_ferien": ["ferien", "region"],
    "m_freie_tage": ["freie_tage"],
    "m_packliste": ["packliste"],
    "m_benachrichtigung": ["benachrichtigung"],
    "m_zugriff": ["zugriff"],
}


class HausaufgabenOptionsFlow(_SchulSchritte, OptionsFlow):
    """Alles nachträglich ändern. Gespeichert wird erst mit „Speichern“."""

    _daten: dict[str, Any] | None = None
    _gruppe: list[str] | None = None

    def _init_daten(self) -> None:
        if self._daten is None:
            daten = standard_optionen()
            daten.update(deepcopy(dict(self.config_entry.options)))
            daten[CONF_DESIGN] = self.config_entry.options.get(CONF_DESIGN, "schule")
            for e in EXTRAS:
                daten[CONF_EXTRAS].setdefault(e, False)
            self._daten = daten
            self._plan_jetzt = True

    def _passt(self, schritt: str) -> bool:
        # Bei „Extras“ nur nachfragen, was neu eingeschaltet und noch leer ist
        if self._gruppe == GRUPPEN["m_extras"] and schritt != "extras":
            if schritt == "ab":
                return self._extra("ab_wochen") and not self._daten.get(CONF_AB)
            if schritt in ("ferien", "region"):
                return self._extra("ferien") and not (self._daten.get(CONF_FERIEN) or {}).get("land")
            if schritt == "packliste":
                return super()._passt(schritt) and not self._daten.get(CONF_PACKLISTE)
        return super()._passt(schritt)

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        self._init_daten()
        self._gruppe = None
        menu = ["m_faecher", "m_plan", "m_extras"]
        if self._extra("ferien"):
            menu += ["m_ferien", "m_freie_tage"]
        if self._extra("packliste"):
            menu.append("m_packliste")
        menu += ["m_benachrichtigung", "m_zugriff", "allgemein", "dashboard", "speichern"]
        return self.async_show_menu(step_id="init", menu_options=menu)

    async def _gruppe_starten(self, name: str) -> ConfigFlowResult:
        self._init_daten()
        self._gruppe = GRUPPEN[name]
        for schritt in self._gruppe:
            if self._passt(schritt):
                return await self._gehe(schritt)
        return await self.async_step_init()

    async def async_step_m_faecher(self, user_input=None): return await self._gruppe_starten("m_faecher")
    async def async_step_m_plan(self, user_input=None): return await self._gruppe_starten("m_plan")
    async def async_step_m_extras(self, user_input=None): return await self._gruppe_starten("m_extras")
    async def async_step_m_ferien(self, user_input=None): return await self._gruppe_starten("m_ferien")
    async def async_step_m_freie_tage(self, user_input=None): return await self._gruppe_starten("m_freie_tage")
    async def async_step_m_packliste(self, user_input=None): return await self._gruppe_starten("m_packliste")
    async def async_step_m_benachrichtigung(self, user_input=None): return await self._gruppe_starten("m_benachrichtigung")
    async def async_step_m_zugriff(self, user_input=None): return await self._gruppe_starten("m_zugriff")

    async def _nach(self, schritt: str) -> ConfigFlowResult:
        gruppe = self._gruppe or []
        if schritt in gruppe:
            for naechster in gruppe[gruppe.index(schritt) + 1:]:
                if self._passt(naechster):
                    return await self._gehe(naechster)
        return await self.async_step_init()

    async def async_step_allgemein(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        self._init_daten()
        if user_input is not None:
            self._daten[CONF_AUTO_DUE] = user_input[CONF_AUTO_DUE]
            self._daten[CONF_CLEANUP_DAYS] = int(user_input[CONF_CLEANUP_DAYS])
            self._daten[CONF_STUNDEN] = int(user_input[CONF_STUNDEN])
            if "tage" in user_input:
                self._daten[CONF_TESTS] = {"tage": int(user_input["tage"])}
            self._daten[CONF_UMSCHALTEN] = user_input.get(CONF_UMSCHALTEN, DEFAULT_UMSCHALTEN)
            return await self.async_step_init()
        felder: dict = {
            vol.Required(CONF_STUNDEN, default=self._daten[CONF_STUNDEN]): STUNDEN_SELECTOR,
            vol.Required(CONF_AUTO_DUE, default=self._daten[CONF_AUTO_DUE]): BooleanSelector(),
            vol.Required(CONF_CLEANUP_DAYS, default=self._daten[CONF_CLEANUP_DAYS]): NumberSelector(
                NumberSelectorConfig(min=0, max=60, step=1, mode=NumberSelectorMode.BOX, unit_of_measurement="d")
            ),
            vol.Required(CONF_UMSCHALTEN, default=self._daten.get(CONF_UMSCHALTEN) or DEFAULT_UMSCHALTEN): TimeSelector(),
        }
        if self._extra("tests"):
            felder[vol.Required("tage", default=int(self._daten[CONF_TESTS].get("tage", DEFAULT_TEST_TAGE)))] = NumberSelector(
                NumberSelectorConfig(min=1, max=14, step=1, mode=NumberSelectorMode.BOX)
            )
        return self.async_show_form(step_id="allgemein", data_schema=vol.Schema(felder))

    async def async_step_dashboard(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        self._init_daten()
        if user_input is not None:
            return await self.async_step_init()
        kind = self.config_entry.data[CONF_KIND]
        entity_id = todo_entity_id(self.hass, self.config_entry.entry_id, kind)
        return self.async_show_form(
            step_id="dashboard", data_schema=vol.Schema({}),
            description_placeholders=platzhalter(kind, entity_id, self._daten.get(CONF_DESIGN, DEFAULT_DESIGN)),
        )

    async def async_step_speichern(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        self._init_daten()
        return self.async_create_entry(data=self._daten)
