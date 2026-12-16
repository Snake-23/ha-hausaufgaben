<p align="center"><img src="bilder/logo.png" alt="Hausaufgaben" width="420"></p>

<p align="center">
<a href="https://github.com/Snake-23/ha-hausaufgaben/releases"><img src="https://img.shields.io/github/v/release/Snake-23/ha-hausaufgaben?style=for-the-badge&color=6d5dfc" alt="Version"></a>
<a href="https://github.com/Snake-23/ha-hausaufgaben"><img src="https://img.shields.io/badge/Home%20Assistant-Marketplace-22c1ee?style=for-the-badge" alt="Marketplace"></a>
<img src="https://img.shields.io/badge/Sprache-DE%20%7C%20EN-ff6fb5?style=for-the-badge" alt="DE EN">
</p>

<p align="center"><b>Deutsch</b> · <a href="#-english">English</a></p>

# 📚 Hausaufgaben für Home Assistant

Das digitale Hausaufgabenheft mit Stundenplan: Fächer mit eigenen Farben, Hausaufgaben eintragen und abhaken, Klassenarbeiten mit Countdown, Ferien, Packliste und Nachrichten an die Eltern. Jedes Kind kann auf seinem eigenen Tablet oder Handy nur seine eigene Liste sehen.

<table>
<tr>
<td width="50%"><img src="bilder/glas.jpg" alt="Design Glas"><br><p align="center">💎 <b>Glas</b> · dunkel und edel</p></td>
<td width="50%"><img src="bilder/hell.jpg" alt="Design Hell"><br><p align="center">🌈 <b>Hell</b> · verspielt und freundlich</p></td>
</tr>
<tr>
<td><img src="bilder/schule.jpg" alt="Schul-Look"><br><p align="center">🏫 <b>Schul-Look</b> · Tafel und Hefte</p></td>
<td><img src="bilder/handys.jpg" alt="Auf dem Handy"><br><p align="center">📱 Auf dem Handy</p></td>
</tr>
</table>

📖 **Ausführliche Anleitung als PDF** (Deutsch und Englisch): [anleitung/Installationsanleitung.pdf](anleitung/Installationsanleitung.pdf)

## ✨ Was die Integration kann

| | |
|---|---|
| 🎨 **Drei Designs** | Glas, Hell oder Schul-Look, mit Animationen beim Abhaken. Pro Kind wählbar |
| 🗓️ **Stundenplan** | Fächer mit Farben, bis zu 10 Stunden. Der aktuelle Tag steht immer links, freitags sieht man schon die nächste Woche. Fach antippen = Hausaufgabe für genau diese Stunde |
| 🧠 **Kluges Fälligkeitsdatum** | Ohne Datum gilt die nächste Stunde in diesem Fach, Ferien und A/B-Wochen werden beachtet |
| 🔔 **Nachrichten an Eltern** | An ein oder mehrere Handys: erledigt, alles fertig und Warnung am Vorabend, wenn noch etwas offen ist |
| 👤 **Eigene Ansicht** | Mit eigenem Benutzerkonto sieht jedes Kind nur seine Liste. Beim Geschwisterkind kann es nichts ändern |
| 🏖️ **Ferien und Feiertage** *(Extra)* | Land und Bundesland wählen, Daten kommen automatisch. Eigene freie Tage eintragbar |
| 📝 **Klassenarbeiten** *(Extra)* | Tests mit Countdown und Lern-Erinnerung |
| 🎒 **Packliste** *(Extra)* | Was am nächsten Schultag in den Ranzen muss |
| 🔁 **A/B-Wochen** *(Extra)* | Zwei Stundenpläne im wöchentlichen Wechsel |
| 🕙 **Morgens heute, später morgen** | Bis 10 Uhr zeigt die Karte Hausaufgaben und Packliste für heute, danach für den nächsten Schultag. Uhrzeit unter *Konfigurieren › Allgemein* einstellbar |
| 📱 **Tablet ohne Scrollen** | Auf Tablet und PC passt alles auf einen Bildschirm, auch im Hochformat |

Die Karte ist eingebaut: **Bubble Card, Mushroom oder andere Karten werden nicht gebraucht.** Alles läuft lokal und ist im normalen Backup enthalten. Nur für Ferien und Feiertage wird einmal pro Woche der kostenlose Dienst [OpenHolidays](https://openholidaysapi.org) abgefragt (nur Land und Region).

## 📦 Installation

**Über den Marketplace (Home Assistant 2026.11 und neuer)**

1. *Einstellungen › Marketplace* öffnen.
2. **Über Link hinzufügen** antippen und `https://github.com/Snake-23/ha-hausaufgaben` eintragen.
3. **Hausaufgaben** installieren und Home Assistant **neu starten**.

Neue Versionen erscheinen danach automatisch bei den Updates.

Ältere Versionen mit HACS: ⋮ › *Benutzerdefinierte Repositories*, gleiche Adresse, Typ **Integration**. Von Hand: Ordner `custom_components/hausaufgaben` nach `/config/custom_components/` kopieren und neu starten.

> **Update von 1.x:** Alles bleibt erhalten, der Schul-Look bleibt eingestellt. Nach dem Neustart die Seite neu laden (Strg + F5 bzw. in der App den Frontend-Cache zurücksetzen). Neue Designs und Extras unter *Konfigurieren › Design und Extras*.

## 🚀 Einrichten

1. *Einstellungen › Geräte & Dienste › Integration hinzufügen › „Hausaufgaben“*, für jedes Kind einmal. Die Einrichtung führt durch Fächer, Farben, Design, Extras, Stundenplan, Benachrichtigungen und eigene Ansicht.
2. Im letzten Schritt steht die Dashboard-YAML. Ein Dashboard reicht für alle Kinder:

```yaml
views:
  - title: Hausaufgaben
    path: hausaufgaben
    icon: mdi:school
    type: panel
    cards:
      - type: custom:hausaufgaben-card
```

| Option | Standard | Bedeutung |
|---|---|---|
| `entity` | | Immer diese Liste zeigen, z. B. `todo.hausaufgaben_mia`. Ohne Angabe wählt die Karte selbst |
| `design` | aus der Einrichtung | `glas`, `hell` oder `schule` |
| `ansicht` | `auto` | `tablet` = alles auf einen Bildschirm, `normal` = lange Seite |
| `stundenplan` / `erledigte` | `true` | `false` blendet Stundenplan bzw. erledigte Aufgaben aus |
| `sprache` | HA-Sprache | `de` oder `en` |
| `abstand` | `0` | Pixel, die unten frei bleiben |

## 👤 Eigene Ansicht für Kinder

1. *Einstellungen › Personen › Person hinzufügen*, **Anmelden erlauben**, **kein Administrator**.
2. Bei der Integration des Kindes *Konfigurieren › Eigene Ansicht für das Kind* das Konto auswählen und festlegen, ob das Kind eintragen, ändern oder löschen darf.
3. Auf dem Tablet oder Handy des Kindes mit diesem Konto anmelden.

Das Kind sieht dann nur seine Liste. Eintragen, Abhaken, Ändern und Löschen bei anderen Kindern wird überall abgelehnt (Karte, Aufgabenliste von Home Assistant und Dienste). Nur das reine **Ansehen** lässt sich in Home Assistant nicht pro Benutzer sperren.

## 🧩 Entitäten (Beispiel „Mia“)

| Entität | Bedeutung |
|---|---|
| `todo.hausaufgaben_mia` | Die Liste, Zustand = Anzahl offener Aufgaben |
| `sensor.hausaufgaben_mia_offen` | Offene Aufgaben, Attribut `aufgaben` mit Fach, Farbe, Datum, Notiz |
| `sensor.hausaufgaben_mia_heute_faellig` / `_morgen_faellig` / `_ueberfaellig` | Zähler |
| `sensor.hausaufgaben_mia_naechste_faelligkeit` | Datum der nächsten fälligen Aufgabe |
| `sensor.hausaufgaben_mia_stundenplan` | Fächer des nächsten Schultags |
| `sensor.hausaufgaben_mia_naechster_test` | Datum des nächsten Tests *(Extra)* |
| `sensor.hausaufgaben_mia_packliste` | Was für den nächsten Schultag mit muss *(Extra)* |
| `binary_sensor.hausaufgaben_mia_fertig` | **An**, wenn bis zum nächsten Schultag alles erledigt ist |

## ⚙️ Dienst

```yaml
action: hausaufgaben.eintragen
data:
  entity_id: todo.hausaufgaben_mia
  fach: Mathe
  aufgabe: Buch S. 42 Nr. 3
  faellig: "2026-12-16"   # optional, sonst nächste Mathe-Stunde
  notiz: Rechenweg aufschreiben   # optional
  art: test               # optional: hausaufgabe oder test
```

Vorlagen: [`dashboard/dashboard.yaml`](dashboard/dashboard.yaml) und eine Variante nur mit Standardkarten [`dashboard/dashboard_standardkarten.yaml`](dashboard/dashboard_standardkarten.yaml).

---

## 🇬🇧 English

The digital homework planner with timetable for Home Assistant: colourful subjects, homework to add and tick off, tests with a countdown, holidays, a packing list and messages for parents. Each child can see just their own list on their own tablet or phone.

📖 **Full step-by-step guide** (German and English): [anleitung/Installationsanleitung.pdf](anleitung/Installationsanleitung.pdf)

**Features**

* 🎨 Three designs: Glass, Bright or School look, with animations, per child
* 🗓️ Timetable with colours, today always on the left (on Friday you already see next week), tap a subject to add homework for that lesson
* 🧠 Smart due date: the next lesson of that subject, holidays and A/B weeks included
* 🔔 Messages for parents to one or more phones: task done, all finished, warning the evening before
* 👤 Own view: with their own user account a child only sees their own list and cannot change a sibling's
* 🏖️ Holidays, 📝 tests and exams, 🎒 packing list, 🔁 A/B weeks as optional extras
* 🕙 Until 10 am the card shows homework and packing list for today, afterwards for the next school day (time adjustable under *Configure › General*)
* 📱 Tablet layout without scrolling, landscape and portrait
* No other cards needed (no Bubble Card or Mushroom), everything local

**Install via the Marketplace (Home Assistant 2026.11 or newer):** *Settings › Marketplace › Add from link*, enter `https://github.com/Snake-23/ha-hausaufgaben`, install **Hausaufgaben**, restart. Older versions with HACS: ⋮ › *Custom repositories*, same address, type **Integration**.

**Set up:** *Settings › Devices & services › Add integration › “Hausaufgaben”*, once per child. The last step shows the dashboard YAML (see above, one dashboard for all children). Card options as in the table above.

**Child accounts:** *Settings › People › Add person*, allow login, no administrator. Then *Configure › Child's own view* at the child's integration. The child only sees their own list, changes to other children are rejected everywhere. Only plain reading cannot be restricted per user in Home Assistant.

## Lizenz / License

MIT, siehe [LICENSE](LICENSE). Schriftarten der Karte / card fonts: Patrick Hand, Plus Jakarta Sans und Nunito, jeweils SIL Open Font License 1.1 (liegen bei / included).

Fehler oder Ideen / bugs or ideas: [Issues](https://github.com/Snake-23/ha-hausaufgaben/issues)
