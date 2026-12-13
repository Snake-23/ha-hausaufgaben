<p align="center"><img src="bilder/logo.png" alt="Hausaufgaben" width="420"></p>

[![Version](https://img.shields.io/github/v/release/Snake-23/ha-hausaufgaben)](https://github.com/Snake-23/ha-hausaufgaben/releases)
[![Marketplace](https://img.shields.io/badge/Home%20Assistant-Marketplace-41BDF5.svg)](https://github.com/Snake-23/ha-hausaufgaben)

**Deutsch** · [English](#-english)

# 📚 Hausaufgaben für Home Assistant

Ein digitales Hausaufgabenheft mit Stundenplan: Jedes Kind bekommt seine Fächer mit eigenen Farben, einen Stundenplan und eine Hausaufgabenliste. Dazu gibt es eine Dashboard-Karte im Schul-Look mit Tafel, Stundenplan auf Karopapier und einem farbigen Heft pro Fach.

<p align="center"><img src="bilder/tablet.jpg" alt="Tablet-Ansicht" width="720"> <img src="bilder/handy.jpg" alt="Handy-Ansicht" width="200"></p>

Ausführliche Schritt-für-Schritt-Anleitung als PDF (Deutsch und Englisch): [anleitung/Installationsanleitung.pdf](anleitung/Installationsanleitung.pdf)

## Was die Integration kann

* **Fächer mit Farben**: typische Schulfächer (auch Werken und Klassenleiterstunde) sind vorbereitet, eigene Fächer lassen sich ergänzen, jede Farbe ist änderbar
* **Stundenplan Mo bis Fr**: bis zu 10 Stunden pro Tag
* **Fertige Dashboard-YAML**: Nach dem Eintragen des Kindes zeigt die Einrichtung den passenden Dashboard-Code zum Kopieren an
* **Automatische Zuordnung**: `Mathe: S. 42` oder kurz `Ma: S. 42` landet im Heft „Mathe“
* **Kluges Fälligkeitsdatum**: ohne Datum wird die nächste Stunde in diesem Fach laut Stundenplan gesetzt
* **Schul-Karte** mit Tafel, Stundenplan und einem Heft pro Fach. Fach im Stundenplan antippen = Hausaufgabe für genau diese Stunde eintragen
* **Tablet-Ansicht ohne Scrollen**: auf Tablet und PC passt alles automatisch auf einen Bildschirm
* **Deutsch und Englisch**: Einrichtung, Fächer und Karte richten sich nach der Sprache von Home Assistant
* **Keine weiteren Karten nötig**: die Schul-Karte ist eingebaut, Bubble Card, Mushroom oder Ähnliches werden nicht gebraucht
* Alles lokal, keine Cloud, im normalen Backup enthalten

## Installation über den Marketplace (Home Assistant 2026.11 und neuer)

1. *Einstellungen › Marketplace* öffnen.
2. **Über Link hinzufügen** antippen und `https://github.com/Snake-23/ha-hausaufgaben` eintragen.
3. **Hausaufgaben** installieren und Home Assistant **neu starten**.

Neue Versionen erscheinen danach automatisch oben in den Einstellungen bei den Updates.

Ältere Home Assistant Versionen mit HACS: in HACS ⋮ › *Benutzerdefinierte Repositories*, gleiche Adresse, Typ **Integration**.

## Manuelle Installation

Ordner `custom_components/hausaufgaben` nach `/config/custom_components/hausaufgaben` kopieren (z. B. mit dem Add-on *Samba share*) und Home Assistant neu starten.

## Einrichten

1. *Einstellungen › Geräte & Dienste › Integration hinzufügen › „Hausaufgaben“*: Name, Fächer, Farben, Stundenplan. Für jedes Kind einmal.
2. Im letzten Fenster steht die **fertige Dashboard-YAML**. Neues Dashboard anlegen, *Raw-Konfigurationseditor* öffnen, einfügen, speichern. Die YAML lässt sich später über *Konfigurieren › Dashboard-YAML anzeigen* wieder abrufen.

Nur die Karte in ein bestehendes Dashboard:

```yaml
type: custom:hausaufgaben-card
entity: todo.hausaufgaben_mia
```

| Option | Standard | Bedeutung |
|---|---|---|
| `ansicht` | `auto` | `tablet` = alles auf einen Bildschirm, `normal` = lange Seite, `auto` = Tablet-Ansicht ab 700 px Breite |
| `abstand` | `0` | Pixel, die unten frei bleiben (Tablet-Ansicht) |
| `stundenplan` | `true` | Stundenplan anzeigen |
| `erledigte` | `true` | Erledigte Aufgaben anzeigen |
| `sprache` | HA-Sprache | `de` oder `en` |
| `titel` | `Hausaufgaben von` | Text über dem Namen |

Für das Tablet die Karte in einer Ansicht vom Typ **Panel** verwenden.

## Entitäten (Beispiel „Mia“)

| Entität | Bedeutung |
|---|---|
| `todo.hausaufgaben_mia` | Die Liste, Zustand = Anzahl offener Aufgaben |
| `sensor.hausaufgaben_mia_offen` | Offene Aufgaben, Attribut `aufgaben` mit Fach, Farbe, Datum, Notiz |
| `sensor.hausaufgaben_mia_heute_faellig` / `_morgen_faellig` / `_ueberfaellig` | Zähler |
| `sensor.hausaufgaben_mia_naechste_faelligkeit` | Datum der nächsten fälligen Aufgabe |
| `sensor.hausaufgaben_mia_stundenplan` | Fächer des nächsten Schultags |
| `binary_sensor.hausaufgaben_mia_fertig` | **An**, wenn bis zum nächsten Schultag alles erledigt ist |

## Dienst

```yaml
action: hausaufgaben.eintragen
data:
  entity_id: todo.hausaufgaben_mia
  fach: Mathe
  aufgabe: Buch S. 42 Nr. 3
  faellig: "2026-12-16"    # optional, sonst nächste Mathe-Stunde
  notiz: Rechenweg aufschreiben   # optional
```

## Vorlagen im Ordner `dashboard`

* `dashboard/dashboard.yaml`: Dashboard mit der Schul-Karte, ein Reiter pro Kind
* `dashboard/dashboard_standardkarten.yaml`: Alternative nur mit Standardkarten
* `dashboard/automation_erinnerung.yaml`: Push-Nachricht um 16:30 Uhr, wenn noch etwas offen ist

---

## 🇬🇧 English

A digital homework planner with timetable for Home Assistant. Each child gets subjects with their own colours, a timetable and a homework list, plus a dashboard card in a school look: a chalkboard, the timetable on squared paper and a coloured exercise book for each subject.

Full step-by-step guide (German and English): [anleitung/Installationsanleitung.pdf](anleitung/Installationsanleitung.pdf)

**Features:** subjects with colours (English defaults when Home Assistant runs in English), timetable Monday to Friday, ready-made dashboard YAML shown right after setup, homework automatically assigned to a subject (`Maths: p. 42`), due date set to the next lesson of that subject, school-style card with a no-scroll tablet layout, card and setup in German or English, no other cards needed (no Bubble Card or Mushroom).

**Install via the Marketplace (Home Assistant 2026.11 or newer):** *Settings › Marketplace › Add from link*, enter `https://github.com/Snake-23/ha-hausaufgaben`, install **Hausaufgaben**, restart Home Assistant. Older versions with HACS: ⋮ › *Custom repositories*, same address, type **Integration**.

**Set up:** *Settings › Devices & services › Add integration › “Hausaufgaben”*, once per child. The last step shows the dashboard YAML to copy into a new dashboard (*Raw configuration editor*). Show it again any time via *Configure › Show dashboard YAML*.

Card: `type: custom:hausaufgaben-card` with `entity: todo.hausaufgaben_<name>`. Options as in the table above (`sprache: en` forces English).

## Lizenz / License

MIT, siehe [LICENSE](LICENSE). Schriftart der Karte / card font: Patrick Hand von Patrick Wagesreiter, SIL Open Font License 1.1 (liegt bei / included).

Fehler oder Ideen / bugs or ideas: [Issues](https://github.com/Snake-23/ha-hausaufgaben/issues)
