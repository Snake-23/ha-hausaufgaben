"""Fächer, Farben und Stundenplan."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from .const import PALETTE, STANDARD_FAECHER, STANDARD_FAECHER_EN, STANDARD_ICON


def hex_zu_rgb(farbe: str) -> list[int]:
    farbe = farbe.lstrip("#")
    return [int(farbe[i : i + 2], 16) for i in (0, 2, 4)]


def rgb_zu_hex(rgb: Any) -> str | None:
    try:
        r, g, b = (max(0, min(255, int(x))) for x in rgb)
    except (TypeError, ValueError):
        return None
    return f"#{r:02X}{g:02X}{b:02X}"


def _standard(name: str) -> tuple[str, str] | None:
    for std, werte in (STANDARD_FAECHER | STANDARD_FAECHER_EN).items():
        if std.casefold() == name.casefold():
            return werte
    return None


def standard_farbe(name: str, index: int) -> str:
    std = _standard(name)
    return std[0] if std else PALETTE[index % len(PALETTE)]


def standard_icon(name: str) -> str:
    std = _standard(name)
    return std[1] if std else STANDARD_ICON


def bereinige_namen(namen: list[str]) -> list[str]:
    """Leerzeichen entfernen, Doppelte (ohne Groß/Klein) entfernen, Reihenfolge behalten."""
    gesehen: set[str] = set()
    ergebnis = []
    for name in namen:
        name = " ".join(str(name).split())[:30]
        if name and name.casefold() not in gesehen:
            gesehen.add(name.casefold())
            ergebnis.append(name)
    return ergebnis


@dataclass(frozen=True)
class Fach:
    name: str
    farbe: str
    icon: str

    def als_dict(self) -> dict[str, str]:
        return {"name": self.name, "farbe": self.farbe, "icon": self.icon}


def lade_faecher(roh: list[dict] | None) -> list[Fach]:
    faecher = []
    for i, eintrag in enumerate(roh or []):
        name = str(eintrag.get("name", "")).strip()
        if not name:
            continue
        farbe = rgb_zu_hex(eintrag.get("farbe")) or standard_farbe(name, i)
        icon = eintrag.get("icon") or standard_icon(name)
        faecher.append(Fach(name, farbe, icon))
    return faecher


def finde_fach(faecher: list[Fach], text: str) -> Fach | None:
    """Fach über Namen oder eindeutige Abkürzung finden ("Ma" -> Mathe)."""
    suche = text.strip().casefold()
    if not suche:
        return None
    for fach in faecher:
        if fach.name.casefold() == suche:
            return fach
    treffer = [f for f in faecher if f.name.casefold().startswith(suche)]
    return treffer[0] if len(treffer) == 1 else None
