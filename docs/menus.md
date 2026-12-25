# Pump display menus compared with the registers

> This is a dated comparison (6 December 2026), made before V80a.

Checked on 6 December 2026 against photos of the pump display (Service and Information menus) and the log from the same minutes. Pump clock on the display runs about 35 to 45 s ahead of the ESP clock. Camera file names are UTC.

## Information menu

| Menu | Source | Notes |
|---|---|---|
| DRIFT | `07D0`, `0864` | Selected mode is marked with a star (DRIFT: AUTO). Values match the log |
| VÄRME, VARMVATTEN | `07D0`, `042E` | Match |
| DRIFTDATA | `07D0`, `0820` | Values match the log taken during the 09:38 to 09:41 defrost (compressor ramp, valve and pump values are not steady then). Some rows are read from pages that are refreshed at different intervals, so a photo can differ a little from one sample |
| DRIFTTID, AVFROSTNING | `0870`, `0848` | Match (the defrost counter went up by one at the 6 December defrost) |
| KALENDER | `0848` words 16 to 22 (clock) and the calendar pages | Clock, hot water blocked, EVU, sound mode, temperature reduction and concrete drying periods |
| LARM | alarm pages | Alarm code 44 text confirmed |
| INFO UTEDEL | `0820` | Match. Outdoor temperature on the display is `07D0` word 10 (whole degrees), which can differ 1 to 1.5 °C from `0820` word 5 |

The top-up row in the hot water menu shows a power-button style icon, not a value. The register bit for "top-up running" is `0864` word 1 bit 2.

## Service menu

| Menu | Source | Notes |
|---|---|---|
| INSTALLATION | various | S/N `06F2/06F3` |
| SYSTEM | `0546` | HEAT SOURCE: OUTDOOR AIR (no register found). EQ = on, OPTIMUM = on, ZONER = off; raw `0546` words 0 to 2 are 1, 1, 0 |
| TANK (28) | `07D0` | Matches the system supply set point |
| KALIBRERING GIVARE | `046A` | Six words, all 0. Which word is which sensor is not known; the display order (outdoor, supply, return, hot water, hot water top, tank) is only assumed |
| VERSION | `06F2/06F3`, `07E4` | COMM.KIT and MAIN MICOM from `07E4`. The EEPROM version (22062201 on the display) was not found in any logged page |
| SERVICETID, FABRIKSINST, RESET DRIFTTID, LOGGTID, MANUELL TEST, SPRÅK | none | No register found; do not write to them |

Version words are two decimal-in-hex words: for example year and month `2206` is `0x089E`.
