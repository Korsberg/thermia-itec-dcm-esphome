# Guarded write controls (V80a)

> **Test scope.** The write functions have been exercised on one Thermia iTec XT10 with display firmware CM930 2.4.0, mostly with earlier builds. V79 added one reception time stamp used by the calendar checks; V80 and V80a did not change the write, lock or calendar code. TOP-UP remains experimental. Writing settings to a heat pump can change how it heats and can cause damage or extra cost. Use at your own risk. The firmware source is not yet published.

The gateway uses the same path the pump uses for the real online gateway: the ESP does not push a value on its own, it hands the pump the changed page when the pump asks for it, and then checks what the pump reports back.

<!-- SCREENSHOT 2: V80a dashboard, "Skriv" view -> docs/images/dashboard-v80a-write.png -->

## What can be changed

| Group | Settings | Allowed range |
|---|---|---|
| Heating curve | KURVA | 22 to 56 |
| | MIN BÖR / MAX BÖR | 10 to 50 / 40 to 85 (min may never exceed max) |
| | KURVA +5 / 0 / -5 | -5 to +5 each |
| Other heating | VÄRMESTOPP | 0 to 40 °C, and **AV** (off) through a separate button |
| | SÄNKNINGSTEMP | 10 to 30 |
| | RUM FAKTOR | 0 to 4 |
| | Room setpoint | 15 to 25 °C |
| Hot water | On / off | 0 / 1 |
| | STOPP temperature | 46 to 60 °C |
| | Mode | KOMFORT, EKO, BORTA |
| | TOP-UP | one start pulse |
| Calendar | Dated hot water block (calendar 1, slots 1 and 2) | start and stop date and time |
| | Dated heat reduction (calendar 4, periods 1 and 2) | start and stop date and time |
| | Weekly periods (slots 3 to 8, heat reduction and hot water block) | weekdays 1 to 7 and same-day start and stop; create in the next free slot, edit, or pause with `0` |
| Clock | Pump clock | synchronised from a fresh Home Assistant time |

Alarms, calendars 2 and 3, service menus, additional heat and defrost settings are never written. Ranges are enforced in the firmware, not only in Home Assistant.

## How the protection works

1. **Permission is off by default.** It is off after every ESP restart and is never restored. There are two switches: one for settings (**Thermia Enable Room Setpoint Write**, despite its name it covers all settings) and one for calendar and clock (**Thermia Kalender 1 tillåt testskrivning**). A permission expires after 5 minutes and is used up by the attempt.
2. **One change at a time.** A second request while one is running is refused.
3. **Session guards.** Nothing is sent unless the session is armed and healthy.
4. **Fresh baseline first.** The current page is read from the pump just before writing. A calendar write is refused unless the pump still holds what you were shown.
5. **One transmission per page, never repeated.**
6. **Confirmation from the pump.** A change counts as done only when the pump reports exactly the requested value. A mismatch or an uncertain outcome is reported and not retried. Check the pump display.
7. **TOP-UP** is allowed only when not already active. It stays locked after the pulse until the pump's activity has ended or, if that could not be observed, until the ESP is restarted.
8. **A new pump session** in the middle of a run (`04A6`) locks all writes until a healthy read has followed.

### Calendar notes

- Dated periods use slots 1 and 2, weekly periods slots 3 to 8. Weekly creation never uses slots 1 and 2.
- Times in the skipped hour at a clock change and overlapping periods are refused.
- When a heat reduction change spans two pages, the order is planned so that every in-between state is a complete period that cannot start by accident; if no safe order exists, nothing is written. An interrupted save is reported as possibly partial.
- **Thermia Läs kalendrarna** reads both calendars again. **Thermia Kalenderhinder** shows which slot blocks writes and until when.

## What was verified

These results come from earlier builds on the reference installation.

- Settings: 64 confirmed writes with no read-back mismatch between 30 November and 3 December 2026 (`V41i-WRITE-IDLE5M-BETA1`).
- Dated hot water block slots 1 and 2: 9 and 10 December 2026 (V50c to V52), confirmed on the pump display.
- Dated heat reduction periods 1 and 2: 11 December 2026 (V59), periods in the past.
- Weekly editing (V65, 14 December) and weekly creation and pause (V70, 15 December), confirmed by a separate read-back.
- Clock: V70 reported correctly when the pump was already within one minute; V71 confirmed an offset of about 31 seconds and left the clock unchanged.

## Not verified

- V80a itself has not repeated these write tests.
- What the pump does with a hot water charge that would start inside an active block.
- Other pump models, display versions and circuit setups.
- Long-term effects of automating settings.
- There is no authentication beyond Home Assistant. Restrict access to the write view.

See the [changelog](../CHANGELOG.md).
