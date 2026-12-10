# Write function (experimental)

> **Status: experimental, one installation, one pump.** Everything here was verified on a single Thermia iTec XT10 (display firmware CM930 2.4.0). The write build is **not published** (the firmware YAML and the handshake code are still unpublished, see the [README](../README.md)). This page describes what it does and how it protects the pump, so the result can be compared and discussed. It is not a how-to. Writing settings to a heat pump can change how it heats and can cause damage or extra cost if misused. Use of any such feature is entirely at your own risk.

Until v41i the gateway was strictly read-only. The write build (`V41i-WRITE-IDLE5M-BETA1`) adds a guarded way to change a small, fixed set of menu settings from Home Assistant. It uses the same path the pump already uses for the real online gateway: the ESP does not push a value on its own, it hands the pump the changed settings page when the pump asks for it, and then checks what the pump reports back.

![Home Assistant, write control tab (V51)](images/dashboard-write-controls-v51.png)

*The write control tab in Home Assistant. The write permission switch is off, so every target field is locked. The status panel shows the last write: `CONFIRMED / controller republished exact desired page`.*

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
| Hot water | Hot water on / off | 0 / 1 |
| | STOPP (hot water stop temperature, from V44) | 46 to 60 °C |
| | Hot water mode | KOMFORT, EKO, BORTA |
| | TOP-UP | one start pulse |

Nothing else can be written, with one exception: the dated hot water block periods of calendar 1 (see [Calendar](#calendar-experimental-v50c-and-v50d) below). Registers not in this table (alarms, the other calendars, service menus, additional heat, defrost settings) are never touched. Ranges are enforced in the firmware, not only in the Home Assistant sliders.

## How the protection works

1. **Permission is off by default.** The permission switch is off after every ESP restart and is never restored. It turns itself off 5 minutes after it was switched on, after every finished change, and as soon as any guard fails.
2. **One setting at a time.** A change is a single transaction for a single field. A second request while one is running is refused.
3. **Session guards.** Nothing is sent unless the session with the pump is armed and healthy: no dropped or ambiguous frames, no failed gate checks, no unknown page, and a valid frame heard within the last 2 seconds. If that stops being true during a transaction the transaction is aborted before any value is sent.
4. **Fresh baseline first.** The ESP first asks the pump for the *current* settings page and only continues if the value it reads is inside the allowed range for that field. If the pump already holds the target value, nothing is sent.
5. **Exactly one value transmission.** The changed page is sent once. There is no automatic retry.
6. **Confirmation from the pump.** The change counts as done only when the pump itself republishes the complete page with exactly the requested value. A mismatch is reported (`READBACK_MISMATCH`), is never retried, and is meant to be checked on the pump display.
7. **Hot water TOP-UP** is only allowed when TOP-UP is not already active and the hot water status is fresh. After one pulse the control is locked until the pump's own activity ends or the 90 s observation window has passed. If the result is uncertain (`INCONCLUSIVE`), the lock stays. From V43 it is released by itself only if TOP-UP activity was seen for that pulse, the bus has been healthy for 60 s (counted from the last gate failure), 120 s have passed since the pulse, and a fresh `0864` page shows the TOP-UP flag off. If activity was never seen, the lock stays until the ESP is restarted. While the lock is set, the other write requests are refused too.
8. **Everything is logged** with a status text in Home Assistant (`QUEUED`, `CURRENT PAGE ACKED`, `WAITING`, `CONFIRMED`, `ABORTED`, `MISMATCH`, `DENIED`) and a separate "last denied request" text.

## Calendar (experimental, V50c to V52)

The dated hot water block of calendar 1 (VARMV. BLOCK., menu TIDSINSTÄLLNING with START and STOPP date and time) can be written for **slot 1** (V50c) and **slot 2** (V50d); from V52 the Save is entirely in the firmware (four text fields for the new periods and a Save button). Weekday periods, slot 3, the other calendars and the clock cannot be written. It uses the same mailbox path as the other fields, on page `055A` (33 words), and has its own permission switch (`Tillåt testskrivning`, off after every restart, used up by every attempt). The Home Assistant actions are `calendar_apply_date_slot_1` (slot 1 only, the V50c path) and `calendar_apply_date_slots` (slot 1, slot 2 or both).

1. The ESP reads the page just before writing. A write is refused unless the periods you saw (V52: the ones the card last showed from the pump, kept when the permission is switched on) are exactly what that read shows (empty slots are `2000-12-31 00:00`). Right after a restart, when nothing has been shown, the Save button only reads. The read must be less than 5 minutes old and the bus must have been undisturbed for 60 s.
2. Four empty fields for a slot mean "leave this slot alone". Anything else must be four valid values, with a date that exists, a stop after the start, a start and stop that are not `31 dec 2000`, and no time between 02:00 and 02:59 on the Sunday of a clock change in Swedish time. When both slots are changed, slot 1 must stop no later than slot 2 starts; when only one is changed it must not overlap the other (V52). If any check fails nothing is sent.
3. The ESP copies the page it read and changes only the start and stop words of the chosen slots. The page is sent **once**, and from V52 the age of the permission is checked once more immediately before it. There is no retry.
4. For slot 1 alone the pump's first answer may hold intermediate values in the date fields. For slot 2 and for both slots every one of the 33 words must be either the old or the new value; otherwise the transaction ends.
5. Success needs the pump's answer to match, and then a separate read of the whole page that matches all 33 words (`Bekräftad / 33 ord matchar vid separat återläsning`). If the outcome is uncertain after the send the status says so and nothing is repeated (`Utfall osäkert / kontrollera panelen`).

Verified on the XT10: slot 1 on 9 December, slot 2 on 10 December 2026 (09:31, one transmission, 8 s from the request to the confirmation) and **both slots in one transaction** (09:54 and again 10:26 on V51, 8 to 9 s, one transmission each). The display showed exactly the written times (`KALENDER1` 9-DEC-2026 08:11 to 08:24, `KALENDER2` 20:29 to 20:48) and the other slot was untouched. On V52 (10 December 2026, 12:22 and 12:27) slot 1 alone and both slots were written from the new Save button with a new read, one transmission and a matching read-back. An overlap, a half-filled slot, an invalid time and a Save after the permission had expired were refused without any transmission. A period from 13:16 to 13:26 set the pump's hot water block flag (`05BB`) on at the start and off at the stop. **Not tried:** what the pump does with a hot water charge that would start inside an active block, and other models.

## Home Assistant entities

Entity names are in English in the firmware and Swedish on the dashboard. All write entities are created in addition to the normal read-only sensors, which keep their names.

| Entity | Purpose |
|---|---|
| `switch` Enable Room Setpoint Write | The permission switch (one transaction, 5 min limit). Despite its name it gates every write. |
| `number` ... Write Target (ten of them) | One target field per setting, limited to the ranges above. Shown locked in the dashboard while the permission is off. |
| `button` Heat Stop Write AV | Sets VÄRMESTOPP to AV. |
| `switch` Hot Water Enabled Write, `select` Hot Water Mode Write | Hot water on/off and mode. |
| `button` Hot Water Start Top-Up Beta | One TOP-UP pulse. |
| `sensor` Room Setpoint Write Status, Write Last Denial, Top-Up Lock Status | Transaction state, the last refused request and the TOP-UP lock. |
| `sensor` Firmware Version | Shows the running build, for example `V41i-WRITE-IDLE5M-BETA1`. |

From V42 the status text names the setting and the values, for example `CONFIRMED / Rumsbörvärde 22 -> 20 / controller republished exact desired page`, and every status change also fires the Home Assistant event `esphome.thermia_write` (field `status`). The event needs "Allow the device to perform Home Assistant actions" in the ESPHome integration options; the dashboard does not depend on it. See the [changelog](../CHANGELOG.md).

## What was verified

The numbers below are from the `V41i-WRITE-IDLE5M-BETA1` build. V42 (same write sequence) has been re-tested on the pump for room setpoint and heating curve so far, see the [changelog](../CHANGELOG.md).

Between 30 November and 3 December 2026 the build ran continuously on the pump (with six over-the-air updates in between):

- **64 confirmed writes** (test changes and their restores), **0 read-back mismatches, 0 aborted transactions, 0 timeouts.**
- Every setting in the table was changed and set back, including VÄRMESTOPP to AV and back, hot water on/off, all three hot water modes and one TOP-UP pulse. Each time, the pump republished the complete page with exactly the requested value.
- 4 requests were refused by the guards (`REQUEST_DENIED`), as intended, and the permission switch expired by itself 3 times.
- No bus silence and no lost session. One short burst of 4 failed gate checks in a row on a runtime page was handled by the existing gate logic: the page was not acknowledged, the session stayed armed and the pump sent the page again.

## Not verified

- A TOP-UP pulse was sent once (3 December 2026). The pump started within 16 s and ended the TOP-UP by itself after 28 minutes. The firmware only observes the pump's reaction for timing; it does not claim a full hot water charge. The status turned to `TOP-UP INCONCLUSIVE` after about 6.5 minutes, while the pump was still running, and the lock stays until the ESP is restarted.
- Other pump models, other display firmware versions and installations with a different circuit setup are untested.
- There is no authentication beyond Home Assistant itself. Anyone who can use the switch and the target fields in Home Assistant can change these settings. Limit access to that dashboard.
- Long-term effects of changing settings automatically (for example price-controlled heating curves) are untested.
