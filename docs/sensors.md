# Sensors

Status of the sensors and flags exposed by the firmware (V80b). Most verification notes date from the version in which a signal was first studied. Where a register is described, see [registers.md](registers.md). Entity ids in Home Assistant are built from the area, the device's friendly name and the sensor name, and are fixed when the entity is first registered; names in the firmware will be shortened in a later version.

Status words: **verified** (matched against the pump display or a real event), **candidate** (plausible, not confirmed), **never seen** (the sensor exists but the pump has not set it yet), **unknown**.

## Binary flags

Observation window for "seen": 23 to 28 November 2026 (about five days of history; the exact window differs between sensors).

### Verified

| Sensor | Source | Notes |
|---|---|---|
| Heating active (building) | `0864` word 1 bit 0 | follows the pump |
| Hot water active | `0864` word 1 bit 1 | follows hot water charging (seen in several charges) |
| **Defrost during heating** (bit 4) | `0864` word 1 bit 4 | seen in four captured defrosts, all during heating, see [defrost.md](defrost.md) |
| **Defrost during hot water charging** (bit 5) | `0864` word 1 bit 5 | seen in one defrost, 28 November 12:18 to 12:23, together with bit 1 |
| **Defrost, outdoor unit flag** | `0820` word 15 (`082F`) bit 2 | seen in all five captured defrosts; the order against bit 4 or 5 varies |
| **Outdoor unit running** (`Utedel i drift`, v41g) | `0820` word 15 bit 9 (`0x0200`) | set while the compressor runs (1281 of 1283 samples on 27 November), see [registers.md](registers.md) |
| Compressor start phase | `0864` word 2 bit 0 | 43 to 127 s before heating comes on, in five runs |
| High power (HÖG EFFEKT) | `03F3` | follows the display |
| Hot water on (VARMVATTEN) | `042E` | follows the display |
| TILLSATS FRYSSKYDD | `0461` | follows the display |
| Calendar F1 to F4 active | `05BB`, `061D`, `067F`, `06E1` | F3 (quiet mode) seen on |
| Active alarm | `085F` | all zero without an alarm; see [alarms.md](alarms.md) |
| Alarm history 1 to 8 | `0884` | date and time per record; the type of the event is not known (see [alarms.md](alarms.md)). Rows 9 and 10 are reconstructed and experimental |
| Bus OK, Gateway armed | firmware | derived from last frame age and session state |

### Candidates

| Sensor | Source | Notes |
|---|---|---|
| Compressor start / running | `07E4` word 16 bit 2 / bit 1 | follows the compressor |
| Outdoor temperature, whole °C (V50) | `07E4` word 0 (signed) | follows `0820` word 5 truncated toward zero (2 047 of 2 099 comparisons matched, the others differed by one degree); seen down to -6 °C (raw `FFFA`) on 9 December; the old binary "flag" sensor for this word is kept for entity id stability but is not a flag |
| Condenser circulation pump flow (V49), the lower (charge) pump | `07D0` word 16 | % ; 64 at start, about 48 to 55 in heating, up to 100 in hot water; F was off at 10 and on at 30 or above in six observations; the threshold is unknown |
| Extra circulation pump (V49), the upper (radiator) pump | `07D0` word 17 | 50 in heating and at rest, 10 in hot water, 5 in a defrost |
| `0834` word 8 (V49) | `0834` word 8 | 128 normally; 0 during hot water charging and in defrosts; 64 now and then (meaning unknown) |
| Defrost, earliest signal | `0864` word 0 (value 3) | seen in the defrosts, 0 to 22 s before bit 4 of word 1 (timing varies); bits not decoded |
| `0864` word 2 bit 3, `07E4` word 16 change | `0864` word 2, `07E4` word 16 | seen at the start of two of four defrosts; `07E4` word 16 changed in the first |
| System EQ / OPTIMUM / ZONER | `0546` words 0 to 2 | EQ and OPTIMUM on, ZONER off; the word mapping is a guess and not verified (see registers.md) |
| Immersion heater 1 / 2 / 3 | `07DD` bit 7, `07DE` bits 4 and 3 | taken from a forum report. `07DD` bit 7 was on 23:25:05 to 23:30:56 on 8 December together with a power step of about 2.9 to 6.0 kW in an independent total power history: strong evidence for the electric heater, but the step and its power are not proven; `07DE` bits not seen |

### Never seen set

Pool heating (bit 3), outdoor stop (bit 6), cooling (bit 7), concrete drying (bit 9), calendar F1, F2 and F4 active, KOMPR. STOPP and ENERGIPRIO.VV (service menu AVFROSTNING, `047E`, `047F`; both 0 and not changed), and all eight alarm slots.

### Unknown

The 16 bits of `0864` word 3 (always `0x00F0` so far). They do not follow the "F" symbol (see `07D0` word 16).

## Numeric sensors

### Verified against the display

| Group | Sensors |
|---|---|
| INFO UTEDEL (`0820`) | compressor frequency, BEKRÄFTAD TEMP, SATT TEMP (derived), MAX FREK. RATIO, current, fan speed, expansion valve steps and percent, high pressure |
| Outdoor unit temperatures (`0820`) | condenser in and out, refrigerant 1 and 2, discharge pipe, compressor temperature, outdoor unit ambient |
| System temperatures (`07D0`, `080C`) | supply, return, hot water top, tank, outdoor, room |
| Heat demand (`0848`) | degree-minutes (sign inverted so it matches the display) |
| Settings | heating curve and related (`03E8` page), room setpoint, hot water, heating and additional heat settings, OPTIMUM flows and temperatures |
| Counters | defrost count (`0870`), hot water run minutes, last hot water charge duration, number of charges, compressor run minutes |
| Installation | serial number, COMM.KIT and MAIN MICOM versions, pump clock |

### Candidates

Operating hours of the outdoor unit, heating, hot water and additional heat; minutes between defrosts and minutes since the last defrost (`0870`); setpoints in brackets on DRIFTDATA (`0848` words 1 and 2); hot water middle (`07D0` word 4); `0848` words 3 and 4 (always equal, 41 and 42 over 3636 samples; likely a desired temperature, not confirmed); weighted hot water temperature (`0848` word 9, v41g; between hot water middle and top in all 3636 samples); `07D0` word 11.

### Unknown

Settings words `03F1`, `03F2`, `03F5`, `0458`, `045B`; the first word of each alarm record (not the event type, see [alarms.md](alarms.md)).

## Gateway and ESP32 health sensors

These come from the firmware and the ESPHome debug component and are not read from the pump.

| Group | Sensors |
|---|---|
| Memory | heap free, largest free block, fragmentation, minimum free since boot, PSRAM free, minimum free loop stack |
| Chip and system | uptime, reset reason, chip temperature, CPU frequency, loop time, ESPHome version |
| Network | Wi-Fi signal, IP address, SSID, BSSID, MAC address |
| Bus and gateway | bus OK, gateway armed, time since last frame, frames seen since start, resync share, configuration pages ACKed, runtime ACKs, mailbox replies, alarm page reads, unknown pages, RX resynchronisations, dropped frames, gate failures in a row (v41g), known extra frames seen (v41g) |

The `OBSERVE_V22` line in the event log (every 30 s) carries the same memory values as `heap_free`, `heap_min` and `heap_block` from v41g.

## Added in v41h, v41i and the write build


| Sensor | Meaning | Status |
|---|---|---|
| Avfrostning pågår (alla) | Any defrost: `0864` word 1 bit 4 or 5, or `0820` word 15 bit 2 | verified |
| Ren värmedrift | Heating active, no hot water, no defrost, held 2 minutes: the pump water then goes to the radiators | verified |
| Element framledning / retur | `07D0` words 0 and 2 (whole °C). From V42 they follow `Elementvatten giltigt` (no hot water, TOP-UP or defrost, valid after 2 minutes, also at rest) and otherwise keep the last value. Up to V41i they froze at rest. During a hot water charge they follow the condenser loop (rose from 25 to 47 °C on 31 December 2026), which is why the last heating value is held then | verified for heating and for a TOP-UP (held 28 minutes, released 2 minutes after the flag cleared); the hold during a defrost is not yet seen, see the [changelog](../CHANGELOG.md) |
| Kompressorstarter idag | Rising edges of `0820` word 15 bit 9 since midnight | derived |
| Pumpen startade senast | Time of the last pump start seen on the bus | derived |
| Skapa rapport + Rapport 1 to 3 | Button and text sensors with a compact diagnostic report | diagnostics |
| Firmware Version | Name of the running build | diagnostics |
| Heat Stop Display 03E8 | `03E8` word 6 as text, `AV` for the off value | verified |
| Installation Display / HUB Version | `0864` word 3 and `07D0` word 12 shown as a version | candidates |

The write entities are described in [write-function.md](write-function.md).

## Added in V78 to V80a

All of these are derived by the firmware from data it already receives. None has been confirmed against a pump display, and the V79 to V80a groups are still in field verification.

| Group | Entities |
|---|---|
| Hot water cycles | VV laddning start / slut, VV mätperiod, VV historik 1 to 10, VV blockering och behov |
| Circulation pumps | Medel 24 h and 7 d for värme, VV and avfrostning (kondensor, värmekrets), and since start |
| Compressor, 24 h | starter, gångtid, driftandel, medelfrekvens, observerad andel, stillestånd |
| Defrost | kompletta sedan start, senaste, senaste längd, medellängd, källor |
| PSRAM and archive | PSRAM status, Händelsering senaste, Arkivskrivningar sedan start, Skriv ut händelsering (button) |
| Bus and restart | Bussavbrott senaste / längsta (value and text), Omstartsorsak |
| Alarm archive | Larmarkiv status, Larmarkiv del 1 to 5, Larmhistorik diagnostik, Larm 1 to 10 |
| Short episode | VV kort episod under avfrostning |

## Names with `kandidat` and `LAB`

Entity names that still contain `kandidat` are unconfirmed signals; `LAB` marks research sensors. The official dashboard shows neutral labels but uses the same entities. Confirmed names will be cleaned up in a later version, which gives new entity ids on new installations.

## V80b diagnostics

See [V80b readings and limits](v80b.md) for disturbance history, pump ranges, alarm follow-up and defrost timing.
