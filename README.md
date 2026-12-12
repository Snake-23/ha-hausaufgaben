# 📚 Hausaufgaben für Home Assistant

<p align="center"><img src="bilder/logo.png" alt="Hausaufgaben" width="420"></p>

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz/)
[![Version](https://img.shields.io/github/v/release/Snake-23/ha-hausaufgaben)](https://github.com/Snake-23/ha-hausaufgaben/releases)

Ein digitales Hausaufgabenheft mit Stundenplan: Jedes Kind bekommt seine Fächer mit eigenen Farben, einen Stundenplan und eine Hausaufgabenliste. Dazu gibt es eine Dashboard-Karte im Schul-Look mit Tafel, Stundenplan auf Karopapier und einem farbigen Heft pro Fach.

<p align="center"><img src="bilder/tablet.jpg" alt="Tablet-Ansicht" width="720"> <img src="bilder/handy.jpg" alt="Handy-Ansicht" width="200"></p>

Ausführliche Schritt-für-Schritt-Anleitung als PDF: [anleitung/Installationsanleitung.pdf](anleitung/Installationsanleitung.pdf)

## Was die Integration kann

* **Eigenes Symbol** in der Integrationsübersicht (ab Home Assistant 2026.3)
* **Fächer mit Farben**: typische Schulfächer (auch Werken und Klassenleiterstunde) sind schon vorbereitet (mit passender Farbe und Symbol), eigene Fächer lassen sich ergänzen, jede Farbe ist änderbar
* **Stundenplan Mo bis Fr**: bis zu 10 Stunden pro Tag
* **Automatische Zuordnung**: `Mathe: S. 42` oder kurz `Ma: S. 42` landet im Heft „Mathe“
* **Kluges Fälligkeitsdatum**: ohne Datum wird automatisch die nächste Stunde in diesem Fach laut Stundenplan gesetzt (ohne Fach: nächster Schultag)
* **Tablet-Ansicht ohne Scrollen**: auf Tablet und PC passt die Karte alles automatisch auf einen Bildschirm (links Tafel und Stundenplan, rechts die Hefte, im Hochformat untereinander)
* **Schul-Karte** fürs Dashboard: Tafel mit Status, Stundenplan mit ✏️-Markierung an den Tagen, an denen etwas fällig ist, ein Heft pro Fach, Bleistift-Knopf zum Eintragen. Fach im Stundenplan antippen = Hausaufgabe für genau diese Stunde eintragen. Wenn alles erledigt ist, regnet es Sterne ⭐
* **Erledigtes räumt sich selbst auf** (Standard: nach 7 Tagen)
* **Sensoren** für Automationen, z. B. Erinnerung aufs Handy oder Konsole erst nach den Hausaufgaben
* Alles lokal, keine Cloud, im normalen HA-Backup enthalten

## Installation über HACS (empfohlen, mit automatischen Updates)

[![In Home Assistant öffnen](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=Snake-23&repository=ha-hausaufgaben&category=integration)

1. Knopf oben antippen **oder** in HACS oben rechts ⋮ › *Benutzerdefinierte Repositories* öffnen, `https://github.com/Snake-23/ha-hausaufgaben` eintragen, Typ **Integration**, *Hinzufügen*.
2. In HACS nach **Hausaufgaben** suchen, *Herunterladen*.
3. Home Assistant **neu starten**.

Neue Versionen erscheinen danach automatisch unter *Einstellungen › Updates*.

## Manuelle Installation

1. Ordner `custom_components/hausaufgaben` nach `/config/custom_components/hausaufgaben` kopieren (am einfachsten mit dem Add-on *Samba share*).
2. Home Assistant **neu starten**.

## Einrichten

1. *Einstellungen → Geräte & Dienste → Integration hinzufügen → „Hausaufgaben“*: Name, Fächer, Farben, Stundenplan. Für jedes Kind einmal.
2. Dashboard anlegen mit der Vorlage `beispiele/dashboard.yaml` oder auf einem bestehenden Dashboard eine Karte hinzufügen:

```yaml
type: custom:hausaufgaben-card
entity: todo.hausaufgaben_mia
```

Die Karte lädt die Integration selbst, eine Ressource muss nicht eingetragen werden.

Optionen der Karte:

| Option | Standard | Bedeutung |
|---|---|---|
| `ansicht` | `auto` | `tablet` = alles auf einen Bildschirm ohne Scrollen, `normal` = lange Seite, `auto` = Tablet-Ansicht ab 700 px Breite |
| `abstand` | `0` | Pixel, die unten frei bleiben (Tablet-Ansicht) |
| `stundenplan` | `true` | Stundenplan anzeigen |
| `erledigte` | `true` | Erledigte Aufgaben anzeigen |
| `titel` | `Hausaufgaben von` | Text über dem Namen |

Für das Tablet die Karte in einer Ansicht vom Typ **Panel** verwenden (siehe `beispiele/dashboard.yaml`).

## Später ändern

*Geräte & Dienste → Hausaufgaben → Kind → Konfigurieren*: Fächer und Farben, Stundenplan, Allgemein. **Zum Schluss „Speichern und schließen“ wählen.**

## Entitäten (Beispiel „Mia“)

| Entität | Bedeutung |
|---|---|
| `todo.hausaufgaben_mia` | Die Liste, Zustand = Anzahl offener Aufgaben |
| `sensor.hausaufgaben_mia_offen` | Offene Aufgaben, Attribut `aufgaben` mit Fach, Farbe, Datum, Notiz |
| `sensor.hausaufgaben_mia_heute_faellig` / `_morgen_faellig` / `_ueberfaellig` | Zähler |
| `sensor.hausaufgaben_mia_naechste_faelligkeit` | Datum der nächsten fälligen Aufgabe |
| `sensor.hausaufgaben_mia_stundenplan` | Fächer des nächsten Schultags, Attribut `woche` mit dem ganzen Plan |
| `binary_sensor.hausaufgaben_mia_fertig` | **An**, wenn bis zum nächsten Schultag alles erledigt ist |

## Dienst

```yaml
action: hausaufgaben.eintragen
data:
  entity_id: todo.hausaufgaben_mia
  fach: Mathe              # optional, auch Abkürzung wie "Ma"
  aufgabe: Buch S. 42 Nr. 3
  faellig: "2026-12-16"    # optional, sonst nächste Mathe-Stunde
  notiz: Rechenweg aufschreiben   # optional
```

## Beispiele

* `beispiele/dashboard.yaml`: Dashboard mit der Schul-Karte, ein Reiter pro Kind
* `beispiele/dashboard_standardkarten.yaml`: Alternative nur mit Standardkarten
* `beispiele/automation_erinnerung.yaml`: Push-Nachricht um 16:30 Uhr, wenn noch etwas offen ist

Voraussetzung: Home Assistant 2024.12 oder neuer. Getestet mit 2026.2.

## Lizenz

MIT, siehe [LICENSE](LICENSE). Schriftart der Karte: Patrick Hand von Patrick Wagesreiter, SIL Open Font License 1.1 (liegt bei).

Fehler gefunden oder Idee? Gerne als [Issue](https://github.com/Snake-23/ha-hausaufgaben/issues) melden.
