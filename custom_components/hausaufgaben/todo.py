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
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .data import STATUS_OFFEN, HausaufgabenData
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

    async def async_create_todo_item(self, item: TodoItem) -> None:
        status = str(item.status) if item.status else STATUS_OFFEN
        await self._data.async_add(
            item.summary or "", _als_datum(item.due), item.description, status
        )

    async def async_update_todo_item(self, item: TodoItem) -> None:
        await self._data.async_update(
            item.uid,
            item.summary,
            str(item.status) if item.status else None,
            _als_datum(item.due),
            item.description,
        )

    async def async_delete_todo_items(self, uids: list[str]) -> None:
        await self._data.async_delete(uids)

    async def async_move_todo_item(
        self, uid: str, previous_uid: str | None = None
    ) -> None:
        await self._data.async_move(uid, previous_uid)
