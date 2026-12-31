# Pages and registers

> Version numbers (V49, v41g and so on) state the build in which a finding was made. The register map is used by the current V80b firmware.

Status words used here:

- **verified**: matched against the pump display, or the display value was changed one step, the register was seen to follow, and the value was changed back (settings), or the value followed a real event (live values)
- **likely**: one consistent reading, not fully proven
- **candidate**: plausible, not confirmed
- **unknown**: not decoded

Word numbers (`word 0`, `ord0`) count from 0 within a page. Temperatures are in 0.1 degrees unless noted. Configuration word index = address - 1000 (decimal).

## Runtime pages (live values)

The ten runtime pages are sent in a ring, a full cycle about every 21 s. See [protocol-dcm.md](protocol-dcm.md).

### `07D0`: system temperatures

| Word | Meaning | Status |
|---|---|---|
| 0 | Supply temperature (framledning) | verified |
| 2 | Return temperature (returledning) | verified |
| 3 | Hot water, top | verified |
| 4 | Hot water, middle (value 48 seen) | candidate |
| 9 | Tank (the TANK row on DRIFTDATA). Checked against the display on 3 December 2026: display `TANK 22 (26)`, word 9 = 22. It follows the return temperature during heating and lags during hot water charging, so it behaves like a buffer (system) tank, but the display only calls it TANK. The Total EQ indoor unit has a built-in 60 litre volume vessel, which is the likely source (not proven). On 2026-12-31 it followed the condenser water (about 15 K behind) during hot water, TOP-UP and defrost, so it does not represent the buffer then; the Home Assistant cards hold the last valid value, labelled "senaste" | verified |
| 10 | Outdoor temperature (whole °C, signed, -100 = unknown). This is the value the pump shows on its display and sends to the wall room sensor: on 5 December at 19:20 `07D0` word 10 was 5, the room sensor showed 5, and the outdoor unit's own `0820` word 5 was 4.1 (`07E4` word 0 = 4). It follows `0820` word 5 late and about 0.7 to 1 °C higher that evening (it stayed 5 for more than 20 minutes after word 5 had fallen below 4.0), so it looks filtered; the filtering is not proven | verified (display and room sensor) |
| 11 | Unknown (divided by 10) | unknown |
| 16 | Condenser circulation pump flow in % (class A pump), **candidate**. Rest levels 5, 10 and 30; 64 about 10 to 60 s before the compressor starts; about 47 to 55 in heating (about 48 at 20 Hz); 63 up to 100 during hot water charging, rising through the charge; 80 in a defrost; at a stop 64, then 5, 10 or 30. It matches the OPTIMUM menu limits (MIN FLÖDE VÄRME 47, MIN FLÖDE VV 63, STARTFLÖDE CIRK. 64). In six observations, display F was off at 10 and on at 30 or above; the threshold is unknown | candidate; physical pump: **lower** (charge) pump, hand check 10 Dec |
| 17 | Extra circulation pump in %, **candidate** (the Total EQ has a class A pump and an extra one): 50 in heating and at rest (TOMGÅNGSFLÖDE 50), 10 during hot water charging, 5 in a defrost (briefly, near its end; seen at the defrosts of 4 and 6 December) and briefly at a hot water start | candidate; physical pump: **upper** (radiator) pump, hand checks 6 and 10 Dec, see [hardware.md](hardware.md) |
| 13, 14 | Immersion heater status: `07DD` bit 7 (mask 0x80) = step 1; `07DE` bit 4 (mask 0x10) = step 2; `07DE` bit 3 (mask 0x08) = step 3, from a forum report. On 2026-12-31, after the compressor stopped at the end of a TOP-UP, step 1 was ON 20:13:10–20:14:19 and step 2 was ON 20:14:19–20:16:05, with no overlap. Both were confirmed as electric heater steps. `07DE` bit 3 has not been seen on | verified 2026-12-31 (`07DD` bit 7, `07DE` bit 4); candidate (`07DE` bit 3) |

**The "F" on the display.** The manual describes F as flow. In six observations it was off at 10 and on at 30 or above, with the compressor running or stopped: 10:49 compressor running, word 16 about 48, F lit; 12:07 stopped, 10, not lit; 12:39 running (hot water), 64, lit; 18:17 stopped, 10, not lit; about 19:00 stopped, 30, lit; 21:02 stopped, 30, lit (5 December). So it does not follow the compressor, and `0820` word 15 bit 0 (always set) and `0864` word 3 (constant) are excluded. The threshold between 10 and 30 is not known. This is the best reading so far, not proven; the sensor stays a candidate.

### `080C`: room

| Word | Meaning | Status |
|---|---|---|
| 0 | Room temperature (/10) | verified |

### Room sensor `0x0A`: `B3B2` and `B3C6`

| Register | Meaning | Status |
|---|---|---|
| `B3B2` | TOP-UP request from the room sensor: a one-shot pulse. On 2026-12-31 a TOP-UP was started from the room sensor; the value went 0 → 1 at 19:36:29 and back to 0 at 19:36:37 (about 8 s) | verified (2026-12-31) |
| `B3C6` | Room sensor status bits: bit 0 = alarm (AL), bit 1 = TOP-UP active. 0 = neither active, 1 = alarm (verified earlier), 2 = TOP-UP active (2026-12-31, from 19:36:33 to 20:16:03). Value 3, which would mean both, has not been observed | verified (2026-12-31) |

### `0820`: outdoor unit (INFO UTEDEL)

| Word | Meaning | Status |
|---|---|---|
| 0 | Condenser in | verified |
| 1 | Condenser out (/10) | verified |
| 2 | Refrigerant 1 (KÖLDM.1) | verified |
| 3 | Discharge pipe (TRYCKRÖR) | verified |
| 4 | Refrigerant 2 (KÖLDM.2) | verified |
| 5 | Outdoor unit ambient temperature | verified |
| 6 | Compressor temperature | verified |
| 7 | BEKRÄFTAD TEMP (/10) | verified |
| 8 | Compressor frequency (Hz) | verified |
| 9 | MAX FREK. RATIO | verified |
| 10 | Current (/10, A) | verified |
| 11 | Fan speed (rpm) | verified |
| 13 | Expansion valve steps (2000 = 100 %); percent = steps / 20 | verified (standby 2000 steps = 100 %; running 189 steps = 9 %) |
| 14 bit 2 | Fan running. On 31 December 2026 the word went from `0x0018` to `0x001C` during a fan-only run at 490 rpm, and back when the fan stopped. `07E4` word 16 went 0 to 4 to 0 at the same time | candidate |
| 15 | Contains `082F`; **bit 2 = defrost** (verified in five defrosts, see [defrost.md](defrost.md)). **Bit 9 (`0x0200`) = outdoor unit running** (compressor) | bit 2 verified; bit 9 verified (27 Nov, see below) |
| 16 | High pressure (/10, bar) | verified (standby 7.1 bar; running 17.4 bar) |

**`0820` word 15 bit 9 (`0x0200`), outdoor unit running.** Word 15 is `0021` with the compressor stopped and `0221` while it runs (`0225` during a defrost). In the log of 27 November (06:46 to 15:50) the bit was set in 1283 samples, and in 1281 of them the compressor was above 0 Hz. In all 215 samples where the bit was clear the frequency was 0 Hz. The two other samples with the bit set are the first sample after a start, where the bit comes on one sample before the frequency rises. Edges seen: on 06:59:18, off 09:01:22, on 09:34:08, off 14:23:52, on 14:54:31. It goes out about 2 min before and comes on about 1 min before `0864` word 1 bit 0 (heating active) changes. Compressor starts and run times can be counted from this bit.

**`0820` word 15 bits 5 and 6.** Observed on 5 December: after a heating run stops the word stays `0x21` (bit 5), after a hot water run it stays `0x41` (bit 6) until the next start, with the compressor stopped for about an hour. They look like the last selected mode, not "running now"; what is actually running comes from `0864` word 1.

**SATT TEMP** (shown on the display next to BEKRÄFTAD TEMP) has no word of its own. It equals word 7 while the compressor runs and is 0 otherwise. It is derived in the firmware and was checked against the display at rest (0.0) and running (for example 27.5 and 27.5, 51.5 and 51.5 at 36 Hz). The display can be up to one 21 s sample ahead of Home Assistant.

### `0834`

| Word | Meaning | Status |
|---|---|---|
| 8 | Unknown. 128 (`0x0080`) in the states observed, **0** during hot water charging (every charge seen on 5 December; it dropped shortly before the compressor frequency rose and returned when the charge ended) and during the defrosts of 4 and 6 December (seen twice). A third value, **64** (`0x0040`), appears now and then: 17 readings on 6 December around 15:24 to 15:30 while the nearest `0864` status had the heating bit set, 34 samples in the night of 8 to 9 December and 14 in the night of 9 to 10 December (against thousands of 128). Its meaning is unknown; readings are repeated samples, not events | candidate |
| 10, high byte | seconds counter (seen during the defrost) | candidate |
| 17 | Value `0x0200` is set during an active hot water (VV) run. Observed 31 December 2026: set at charge start, cleared during after-run, set again at the next charge | candidate |

### `0848`: heat demand and clock

| Word | Meaning | Status |
|---|---|---|
| 0 | Heat demand in degree-minutes (sign inverted) | verified |
| 1, 2 | Setpoint in brackets after TANK on DRIFTDATA (for example "TANK 26 (29)", and "TANK 22 (26)" on 3 December 2026); both words had the same value both times, so the two cannot be told apart yet | likely (two readings) |
| 3, 4 | Always equal (41 and 42 in 3636 samples, 27 to 28 November). Probably a desired temperature; not confirmed | candidate |
| 9 | Weighted hot water temperature, always between hot water middle and top (`07D0` words 4 and 3). It is `floor(w x lower + (1 - w) x top)` with word 3 as top and word 4 as lower. On this pump in KOMFORT with INFL. STARTGIV. (`0422`) at 65 % it matched `floor(0.35 x word 3 + 0.65 x word 4)` in 26 417 of 26 516 samples from 3 to 10 December (99.6 %; normal rounding fits only about 83 %). The samples repeat and the pages are read at different times, so this is not independent. The formula and the setting behind it come from a reader with an iTec Eco 8 (weight in ECO mode: INFL. ECO-MODE, `0423`), see issue #34. Where the weight is set on this model in other modes is not tested. The pump display tank icon follows this weighted value (observed: 44 °C about half, 43 °C about one third, 41 °C empty, with start 45 / stop 54). The full point is not yet known | candidate (strong support) |
| 16 to 22 | Pump clock | verified |

### `0864`: status bits

Word 0: **3** (bits 0 and 1) during the first captured defrost, 0 otherwise. It was 15 to 22 s before word 1 bit 4 in the first defrost and at the same second as bit 4 in the second (26 Nov 18:12) 22 s before it in the third (27 Nov 07:38) and at the same second in the fourth (12:12:59), so its timing is not constant. Meaning of the individual bits not known. Candidate, see [defrost.md](defrost.md).

Word 1 (status bits):

| Bit | Meaning | Status |
|---|---|---|
| 0 | Heating active (building) | verified (live) |
| 1 | Hot water active | verified (live) |
| 2 | TOP-UP (hot water top-up). Set together with bit 1 (word 1 = `0006`, word 2 = `0001`) from 18:14:36 to 18:42:06 on 3 December 2026 after a TOP-UP pulse; the tank went from 48 to 62 °C. A normal charge on 27 November did not set it. Verified again on 2026-12-31: TOP-UP started from the room sensor, and word 1 went `0001` → `0006` at 19:36:42 (bit 1 = hot-water demand), returning to `0001` after the run | verified (2026-12-31) |
| 3 | Pool heating | never seen set |
| 4 | **Defrost during heating** (the profile calls it defrost using building heat) | verified (four defrosts) |
| 5 | **Defrost during hot water charging** (the profile calls it defrost using hot water heat; the heat was taken from the heating side, see [defrost.md](defrost.md)) | verified (one defrost, 28 November) |
| 6 | Outdoor stop (utestopp) | never seen set |
| 7 | Cooling | never seen set |
| 9 | Concrete drying | never seen set |

Word 2:

| Bit | Meaning | Status |
|---|---|---|
| 0 | Compressor start phase (64 s and 127 s in two earlier runs; 81, 43 and 47 s on 27 Nov at 06:59, 09:34 and 14:54, ending when `0864` word 1 bit 0 comes on) | verified (live) |
| 3 | Seen at the start of the first defrost (word 2 = 8) and at the start of the third (27 Nov 07:38:06 to 07:38:28, 22 s before bit 4 of word 1). Not seen at the fourth (12:12) | candidate |

Word 3: 16 bits, all unknown. In every sample so far the value is `0x00F0` (bits 4 to 7 set, constant). The "F" on the display does not follow this word (it is constant while F changes); see `07D0` word 16.

### `0870`: operating hours and defrost counters

| Word | Meaning | Status |
|---|---|---|
| 11 | Defrost count (857, then 858 after the first captured defrost) | verified |
| 12 | Minutes between the last two defrosts. At a defrost the last value of word 13 is copied here (438 before the first captured defrost, **2377** after it, as 2377 was the last value of word 13) | verified (copy behaviour), candidate (meaning) |
| 13 | Minutes since the last defrost. Reset to 0 at a defrost, then about 1 per minute. It counts only while the compressor runs (it stood still at 143 after a pump restart) | verified (behaviour) |
| others | Operating hours, outdoor unit (7074 / 6575 / 486 read on 24 November) and others | candidate |

The display's AVFROSTNING menu shows the same counters (`857`, `7.3 h`, `38.3 h`, `7H18M`, `38H15M` in the morning of 25 November before the first defrost).

### `07E4`: communication kit and compressor flags

| Item | Meaning | Status |
|---|---|---|
| COMM.KIT and MAIN MICOM versions (words 4-7) | firmware versions | verified |
| Word 16 bit 2 / bit 1 | compressor start / running | verified (live) |
| Word 16 during the first defrost | 6 -> 10 (bit 2 off, bit 3 on) -> 2 -> 6 | candidate |
| Word 0 | **Outdoor temperature in whole degrees C, signed (candidate)**: follows `0820` word 5 truncated toward zero (65535 = -1 at -1.0 to -1.6 °C; 0 from -0.9 to +0.9; 1 from +1.0 to +1.9; up to 11 seen). Not the value the pump displays (that is `07D0` word 10). The earlier note of a short flag after a defrost (12:02:01 to 12:02:43) is not explained; in the long logs since then the word has only followed the temperature | candidate |

### `07F8`, `0884`

`0884` holds the alarm history (see [alarms.md](alarms.md)). `07F8` was seen all zero in normal operation.

## Settings (configuration pages)

"Changed" means the value was changed one step on the display, the register was seen to follow, and the value was changed back.

| Display menu / value | Register | How verified |
|---|---|---|
| Heating curve (KURVA), MIN BÖR, MAX BÖR, KURVA +5 / 0 / -5, VÄRMESTOPP, SÄNKNINGSTEMP, RUM FAKTOR | `03E8` to `03F0`, in menu order | matched to display values; all changed through the write mode, see [write-function.md](write-function.md). VÄRMESTOPP **AV** (off) is the raw value 41 (`0x0029`), not a temperature |
| Room setpoint | `03F4` (whole degrees C) | changed |
| HÖG EFFEKT (on/off) | `03F3` (0/1) | changed |
| Operating mode (off, auto, compressor, additional heat, hot water) | `0553` | matched |
| VARMVATTEN: START, STOPP | `041D`, `0424` | matched / changed |
| VARMVATTEN: VARMVATTENTID, TOPPV.INTERVALL, TOPPV.STOPP | `041E`, `041F`, `0421` | changed |
| VARMVATTEN: INFL. STARTGIV. (stored /5) | `0422` | changed |
| VÄRME (service): START / STOPP in degree-minutes (displayed = -5 x stored) | `0431`, `0432` | changed |
| VÄRME (service): STARTTID, VÄRMETID | `0433`, `0434` | changed |
| TILLSATS: MAX STEG | `0456` | changed |
| TILLSATS: START (displayed = -15 x stored, so -75 is stored as 5) | `0457` | changed (three points: -75, -60, -90) |
| TILLSATS: STARTFÖRDRÖJNING | `0459` | changed |
| TILLSATS: FRYSSKYDD (0/1) | `0461` | changed |
| OPTIMUM flows, charge temperatures, circulation | `0492` to `049C` | matched |
| AVFROSTNING (service): KOMPR. STOPP, ENERGIPRIO.VV | `047E`, `047F` | read only; both 0 on my pump, the display shows an on/off symbol for both; not changed |

Unknown settings words: `03F1` = 40, `03F2` = 30, `03F5` = 2 on the `03E8` page; `0458` = 20 and `045B` = 6 on the TILLSATS page; a second block starting at `03FC` looks like another heating circuit; EQ / OPTIMUM / ZONER flags are in `0546` (see below).

**System page `0546` (20 words, read only).** Raw values on my pump (Total EQ indoor unit, heating, mode Auto): words 0 and 1 = 1, words 2 and 3 = 0, word 4 = 2, word 9 = 1, word 13 = 1, all other words 0. Word 13 is the operating mode in the other open projects (0 Off, 1 Auto, 2 Compressor, 3 Auxiliary heater, 4 Hot water) and 1 = Auto matches the pump. Which of words 0 to 3 are EQ, OPTIMUM and ZONER is not verified, and words 4 and 9 are unknown. The Thermia datasheet says a Total EQ indoor unit has an extra circulation pump, so EQ = on is plausible. A settings change on the display is needed to map the rest.

**Buffer tank.** The Thermia datasheet lists a 60 litre volume vessel and a separate 12 litre expansion vessel in the Total EQ indoor unit. The TANK row (`07D0` word 9) is therefore most likely the built-in 60 litre vessel; this is not proven. Page `0532` word 4 is 0, which another project reads as "external buffer tank not configured", and page `04BA` (words 10 and 11 = 30 and 1) looks like the settings for an external buffer tank, left at defaults. Both fit an indoor unit with no external tank. Neither is verified on the display.

## Alarms, calendar and concrete drying (read-only)

**Alarm history** is in runtime page `0884` (60 words): 8 records of 7 words, `[word0, 0, minute, hour, day, month, year-2000]`, newest first, and the last four words are the start of a ninth record (its hour only). Display entry *n* in the `LARM` menu is data record *n*; date and hour match (a new record also holds the minute, which is lost from older records). Entries 9 and 10 on the display are not fully in the 60 words. Word 0 of a record is not the event type and its meaning is unknown. The active alarm page `085F` (5 words) is all zero when there is no alarm. Details, the comparison with the display and the open questions are in [alarms.md](alarms.md).

**Calendar** is in configuration pages `055A` to `06C5` (396 words): four calendars of 98 words (VARMV. BLOCK., EVU, LJUDLÄGE, TEMP. SÄNKNING), each with 8 period slots of 12 words and 2 status words. The display shows only the first slot. Period layout, verified by changing values on the display:

| Word | Meaning |
|---|---|
| 0 | TIDSFUNKTION: 0 = DATUM, 1 = DAGAR/VECKA |
| 1, 2 | start minute, start hour |
| 3, 4, 5 | start day, month, year - 2000 |
| 6, 7 | stop minute, stop hour |
| 8, 9, 10 | stop day, month, year - 2000 |
| 11 | weekday bitmask for DAGAR/VECKA (Monday = bit 0, Wednesday = bit 2 verified; the other days are assumed) |

The default is 31-DEC-2000 00:00 (stored as day 31, month 12, year 0). The second status word of each calendar (word 97 of the 98) is the "active now" flag, shown as a star on the display. It was seen to switch on during an active DAGAR/VECKA period and off again when the period ended.

**VARMV. BLOCK. (calendar 1), observed on 8 to 10 December 2026.** Three dated periods were entered on the display and read from the bus (issue #37). The records follow each other, 12 words each: slot 1 is `055A` to `0565`, slot 2 `0566` to `0571`, slot 3 `0572` to `057D`. The 33-word page `055A` holds slots 1 and 2 and the first words of slot 3, so slot 3 reaches over onto the next page (`057B`). Only slots 1 and 2 are covered by the write function (see [write-function.md](write-function.md)).

| Word | Observation | Status |
|---|---|---|
| `05BA` | Bitmask of the slots that hold a period: 1, 3 and 7 while slots 1, 2 and 3 were created, 1 after slots 2 and 3 were reset, 0 after slot 1 was reset, 3 after slot 2 was written from Home Assistant on 10 December. After resetting slot 2 alone the last received page still showed 7, so the update after a reset is delayed or incomplete | candidate |
| `05BB` | Active-block bits: 1, 2 and 4 were seen while slots 1, 2 and 3 were edited. During a separate dated block of 5 minutes it went on and off about five minutes apart (the logged times differed from the pump's displayed time because the clock is only sampled). Hot water was already warm, so this shows a status change, not that a needed charge was prevented | candidate |
| Weekday word of a record | `0x000C` = Wednesday (`0x0004`) + Thursday (`0x0008`) on the display, with start 14:15 and stop 15:49 | Wednesday and Thursday verified |

Caveats: a weekday-only change on the display did not always produce a fresh page on the bus. After the days were cleared and the times reset to 00:00, `05BA` was 0 while the last received weekday word still held `0x000C`. A cached weekday value must not be taken as live. A slot stays visible in the display menu even when its times are reset (`31-DEC-2000 00:00`). The pump clock is read from `0848` words 16 to 22, and a manual time correction on the display showed up there.

**Concrete drying (BETONGTORKNING)** is in page `04D8` (27 words): start day, month, year - 2000, minute, hour, hysteresis, number of points, then 10 pairs of (last day, temperature). The display derives "DAG 2 - 3" from the previous pair's last day plus one. The on/off switch of the function has not been located.

## Installation data

Serial number is in `06F2/06F3`; COMM.KIT and MAIN MICOM versions are in `07E4`.

In V80b the high byte of `0834` word 10 is a candidate defrost counter. See the [comparison criteria](v80b.md).
