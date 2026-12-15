"""To-do-Liste mit den Hausaufgaben eines Kindes."""

from __future__ import annotations

from datetime import datetime

from homeassistant.components.todo import (
    TodoItem,
    TodoItemStatus,
    TodoListEntity,
    TodoListEntityFeature,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN
from .data import (
    AKTION_ABHAKEN,
    AKTION_BEARBEITEN,
    AKTION_EINTRAGEN,
    AKTION_LOESCHEN,
    STATUS_OFFEN,
    HausaufgabenData,
)
from .entity import HausaufgabenEntity


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    async_add_entities([HausaufgabenTodo(entry.runtime_data)])


def _als_datum(due):
    if isinstance(due, datetime):
        return due.date()
    return due


class HausaufgabenTodo(HausaufgabenEntity, TodoListEntity):
    """Die Hausaufgabenliste (Status = Anzahl offener Aufgaben)."""

    _attr_name = None
    _attr_icon = "mdi:book-open-variant"
    _attr_supported_features = (
        TodoListEntityFeature.CREATE_TODO_ITEM
        | TodoListEntityFeature.UPDATE_TODO_ITEM
        | TodoListEntityFeature.DELETE_TODO_ITEM
        | TodoListEntityFeature.MOVE_TODO_ITEM
        | TodoListEntityFeature.SET_DUE_DATE_ON_ITEM
        | TodoListEntityFeature.SET_DESCRIPTION_ON_ITEM
    )

    def __init__(self, data: HausaufgabenData) -> None:
        super().__init__(data)
        self._attr_unique_id = f"{data.entry.entry_id}_todo"
        self.entity_id = f"todo.hausaufgaben_{data.slug}"

    @property
    def todo_items(self) -> list[TodoItem]:
        return [
            TodoItem(
                summary=a.summary,
                uid=a.uid,
                status=TodoItemStatus(a.status),
                due=a.due_date,
                description=a.description,
            )
            for a in self._data.items
        ]

    def _pruefen(self, aktion: str) -> None:
        """Rechte des angemeldeten Benutzers prüfen (Kinder nur ihre eigene Liste)."""
        user_id = self._context.user_id if self._context else None
        if not self._data.darf(user_id, aktion):
            raise ServiceValidationError(
                translation_domain=DOMAIN,
                translation_key="keine_berechtigung",
                translation_placeholders={"kind": self._data.kind},
            )

    async def async_create_todo_item(self, item: TodoItem) -> None:
        self._pruefen(AKTION_EINTRAGEN)
        status = str(item.status) if item.status else STATUS_OFFEN
        await self._data.async_add(
            item.summary or "", _als_datum(item.due), item.description, status
        )

    async def async_update_todo_item(self, item: TodoItem) -> None:
        alt = self._data.finde(item.uid)
        nur_status = alt is not None and (
            (item.summary or "").strip() == alt.summary
            and _als_datum(item.due) == alt.due_date
            and (item.description or None) == alt.description
        )
        self._pruefen(AKTION_ABHAKEN if nur_status else AKTION_BEARBEITEN)
        await self._data.async_update(
            item.uid,
            item.summary,
            str(item.status) if item.status else None,
            _als_datum(item.due),
            item.description,
        )

    async def async_delete_todo_items(self, uids: list[str]) -> None:
        self._pruefen(AKTION_LOESCHEN)
        await self._data.async_delete(uids)

    async def async_move_todo_item(
        self, uid: str, previous_uid: str | None = None
    ) -> None:
        self._pruefen(AKTION_BEARBEITEN)
        await self._data.async_move(uid, previous_uid)
