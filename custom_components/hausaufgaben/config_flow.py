"""Einrichtung über die Oberfläche: Kind, Fächer mit Farben, Stundenplan."""

from __future__ import annotations

from copy import deepcopy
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
    NumberSelector,
    NumberSelectorConfig,
    NumberSelectorMode,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
    TextSelector,
)
from homeassistant.util import slugify

from .const import (
    CONF_AUTO_DUE,
    CONF_CLEANUP_DAYS,
    CONF_FAECHER,
    CONF_KIND,
    CONF_PLAN_JETZT,
    CONF_STUNDEN,
    CONF_STUNDENPLAN,
    DEFAULT_AUTO_DUE,
    DEFAULT_CLEANUP_DAYS,
    DEFAULT_STUNDEN,
    DOMAIN,
    GRUNDSCHULE,
    GRUNDSCHULE_EN,
    MAX_STUNDEN,
    STANDARD_FAECHER,
    STANDARD_FAECHER_EN,
    WOCHENTAGE,
)
from .dashboard import platzhalter, todo_entity_id
from .faecher import bereinige_namen, hex_zu_rgb, standard_farbe

STUNDEN_SELECTOR = NumberSelector(
    NumberSelectorConfig(min=1, max=MAX_STUNDEN, step=1, mode=NumberSelectorMode.BOX)
)


def standard_optionen() -> dict[str, Any]:
    return {
        CONF_AUTO_DUE: DEFAULT_AUTO_DUE,
        CONF_CLEANUP_DAYS: DEFAULT_CLEANUP_DAYS,
        CONF_STUNDEN: DEFAULT_STUNDEN,
        CONF_FAECHER: [],
        CONF_STUNDENPLAN: {},
    }


class _SchulSchritte:
    """Gemeinsame Schritte für Einrichtung und Optionen."""

    _daten: dict[str, Any]

    async def _nach_faechern(self) -> ConfigFlowResult:
        raise NotImplementedError

    async def _nach_plan(self) -> ConfigFlowResult:
        raise NotImplementedError

    def _fachnamen(self) -> list[str]:
        return [f["name"] for f in self._daten[CONF_FAECHER]]

    # ---------------------------------------------------------- Fächer wählen
    async def async_step_faecher(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        if user_input is not None:
            namen = bereinige_namen(user_input.get(CONF_FAECHER, []))
            alt = {f["name"].casefold(): f for f in self._daten[CONF_FAECHER]}
            self._daten[CONF_FAECHER] = [
                alt.get(n.casefold(), {"name": n, "farbe": hex_zu_rgb(standard_farbe(n, i))})
                for i, n in enumerate(namen)
            ]
            # Entfernte Fächer aus dem Stundenplan streichen
            erlaubt = {n.casefold() for n in namen}
            for tag, stunden in self._daten[CONF_STUNDENPLAN].items():
                self._daten[CONF_STUNDENPLAN][tag] = [
                    s if s.casefold() in erlaubt else "" for s in stunden
                ]
            if not namen:
                return await self._nach_faechern()
            return await self.async_step_farben()

        deutsch = (self.hass.config.language or "de").lower().startswith("de")
        aktuell = self._fachnamen() or (GRUNDSCHULE if deutsch else GRUNDSCHULE_EN)
        katalog = STANDARD_FAECHER if deutsch else STANDARD_FAECHER_EN
        auswahl = bereinige_namen(list(katalog) + aktuell)
        schema = vol.Schema(
            {
                vol.Optional(CONF_FAECHER, default=aktuell): SelectSelector(
                    SelectSelectorConfig(
                        options=auswahl,
                        multiple=True,
                        custom_value=True,
                        mode=SelectSelectorMode.DROPDOWN,
                    )
                )
            }
        )
        return self.async_show_form(step_id="faecher", data_schema=schema)

    # ------------------------------------------------------------- Farben
    async def async_step_farben(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        if user_input is not None:
            for fach in self._daten[CONF_FAECHER]:
                if fach["name"] in user_input:
                    fach["farbe"] = list(user_input[fach["name"]])
            return await self._nach_faechern()

        schema = vol.Schema(
            {
                vol.Optional(
                    fach["name"],
                    default=fach.get("farbe") or hex_zu_rgb(standard_farbe(fach["name"], i)),
                ): ColorRGBSelector()
                for i, fach in enumerate(self._daten[CONF_FAECHER])
            }
        )
        return self.async_show_form(step_id="farben", data_schema=schema)

    # ---------------------------------------------------------- Stundenplan
    async def _plan_schritt(
        self, tag: int, user_input: dict[str, Any] | None
    ) -> ConfigFlowResult:
        stunden = int(self._daten[CONF_STUNDEN])
        if user_input is not None:
            plan = [str(user_input.get(f"stunde_{i}") or "") for i in range(1, stunden + 1)]
            while plan and not plan[-1]:
                plan.pop()
            self._daten[CONF_STUNDENPLAN][str(tag)] = plan
            if tag < 4:
                return await getattr(self, f"async_step_plan_{tag + 1}")()
            return await self._nach_plan()

        vorhanden = self._daten[CONF_STUNDENPLAN].get(str(tag), [])
        auswahl = SelectSelector(
            SelectSelectorConfig(options=self._fachnamen(), mode=SelectSelectorMode.DROPDOWN)
        )
        felder = {}
        for i in range(1, stunden + 1):
            wert = vorhanden[i - 1] if i - 1 < len(vorhanden) else ""
            felder[
                vol.Optional(
                    f"stunde_{i}", description={"suggested_value": wert or None}
                )
            ] = auswahl
        return self.async_show_form(
            step_id=f"plan_{tag}",
            data_schema=vol.Schema(felder),
            description_placeholders={"tag": WOCHENTAGE[tag]},
        )

    async def async_step_plan_0(self, user_input=None) -> ConfigFlowResult:
        return await self._plan_schritt(0, user_input)

    async def async_step_plan_1(self, user_input=None) -> ConfigFlowResult:
        return await self._plan_schritt(1, user_input)

    async def async_step_plan_2(self, user_input=None) -> ConfigFlowResult:
        return await self._plan_schritt(2, user_input)

    async def async_step_plan_3(self, user_input=None) -> ConfigFlowResult:
        return await self._plan_schritt(3, user_input)

    async def async_step_plan_4(self, user_input=None) -> ConfigFlowResult:
        return await self._plan_schritt(4, user_input)


class HausaufgabenConfigFlow(_SchulSchritte, ConfigFlow, domain=DOMAIN):
    """Kind hinzufügen."""

    VERSION = 1

    def __init__(self) -> None:
        self._daten = standard_optionen()
        self._kind = ""
        self._plan_jetzt = True

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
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

        schema = vol.Schema(
            {
                vol.Required(CONF_KIND): TextSelector(),
                vol.Required(CONF_STUNDEN, default=DEFAULT_STUNDEN): STUNDEN_SELECTOR,
                vol.Required(CONF_PLAN_JETZT, default=True): BooleanSelector(),
            }
        )
        return self.async_show_form(step_id="user", data_schema=schema, errors=errors)

    async def _nach_faechern(self) -> ConfigFlowResult:
        if self._plan_jetzt and self._daten[CONF_FAECHER]:
            return await self.async_step_plan_0()
        return await self._nach_plan()

    async def _nach_plan(self) -> ConfigFlowResult:
        return await self.async_step_dashboard()

    async def async_step_dashboard(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Zum Schluss die fertige Dashboard-YAML zum Kopieren zeigen."""
        if user_input is not None:
            return self.async_create_entry(
                title=self._kind, data={CONF_KIND: self._kind}, options=self._daten
            )
        entity_id = todo_entity_id(self.hass, None, self._kind)
        return self.async_show_form(
            step_id="dashboard",
            data_schema=vol.Schema({}),
            description_placeholders=platzhalter(self._kind, entity_id),
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return HausaufgabenOptionsFlow()


class HausaufgabenOptionsFlow(_SchulSchritte, OptionsFlow):
    """Fächer, Farben, Stundenplan und Einstellungen nachträglich ändern."""

    _daten: dict[str, Any] | None = None

    def _init_daten(self) -> None:
        if self._daten is None:
            daten = standard_optionen()
            daten.update(deepcopy(dict(self.config_entry.options)))
            self._daten = daten

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        self._init_daten()
        return self.async_show_menu(
            step_id="init",
            menu_options=["faecher", "plan_0", "allgemein", "dashboard", "speichern"],
        )

    async def async_step_faecher(self, user_input=None) -> ConfigFlowResult:
        self._init_daten()
        return await super().async_step_faecher(user_input)

    async def async_step_plan_0(self, user_input=None) -> ConfigFlowResult:
        self._init_daten()
        return await super().async_step_plan_0(user_input)

    async def _nach_faechern(self) -> ConfigFlowResult:
        return await self.async_step_init()

    async def _nach_plan(self) -> ConfigFlowResult:
        return await self.async_step_init()

    async def async_step_allgemein(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        self._init_daten()
        if user_input is not None:
            self._daten[CONF_AUTO_DUE] = user_input[CONF_AUTO_DUE]
            self._daten[CONF_CLEANUP_DAYS] = int(user_input[CONF_CLEANUP_DAYS])
            self._daten[CONF_STUNDEN] = int(user_input[CONF_STUNDEN])
            return await self.async_step_init()

        schema = vol.Schema(
            {
                vol.Required(CONF_STUNDEN, default=self._daten[CONF_STUNDEN]): STUNDEN_SELECTOR,
                vol.Required(CONF_AUTO_DUE, default=self._daten[CONF_AUTO_DUE]): BooleanSelector(),
                vol.Required(
                    CONF_CLEANUP_DAYS, default=self._daten[CONF_CLEANUP_DAYS]
                ): NumberSelector(
                    NumberSelectorConfig(
                        min=0, max=60, step=1, mode=NumberSelectorMode.BOX,
                        unit_of_measurement="Tage",
                    )
                ),
            }
        )
        return self.async_show_form(step_id="allgemein", data_schema=schema)

    async def async_step_dashboard(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Dashboard-YAML dieses Kindes noch einmal anzeigen."""
        if user_input is not None:
            return await self.async_step_init()
        kind = self.config_entry.data[CONF_KIND]
        entity_id = todo_entity_id(self.hass, self.config_entry.entry_id, kind)
        return self.async_show_form(
            step_id="dashboard",
            data_schema=vol.Schema({}),
            description_placeholders=platzhalter(kind, entity_id),
        )

    async def async_step_speichern(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        self._init_daten()
        return self.async_create_entry(data=self._daten)
