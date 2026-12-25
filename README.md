# Thermia iTec XT10: DCM gateway emulation with ESPHome

[![Donate with PayPal](https://img.shields.io/badge/Donate-PayPal-00457C?style=for-the-badge&logo=paypal&logoColor=white)](https://www.paypal.me/peterssm)

A local emulation of the Thermia online gateway (DCM) for the **Thermia iTec XT10** air/water heat pump, running on an **ESP32-S3** with an RS485 transceiver and **ESPHome**. Home Assistant reads the pump's runtime values and menu settings over the pump's own service bus, without a cloud service or vendor app. A small set of settings and calendar periods can also be written through guarded controls.

> **Current version: V80a (25 December 2026), release candidate in preparation.** V80a compiles for the ESP32-S3 and its host tests pass. Long-term field verification on the reference pump is still in progress, so treat the new V80a diagnostics as unverified. The firmware source and the handshake code are **not yet published** in this repository.

New here? Start with [How it works, in plain words](docs/how-it-works.md). Everything new in this version is described in [docs/v80a.md](docs/v80a.md).

## Highlights in V80a

| Feature | What you get |
|---|---|
| **PSRAM history (about 401 kB)** | Allocated once, from external RAM only: 7 days of pump-signal minutes, 24 hours of compressor minutes and a ring of the 4 096 latest events. Without PSRAM this history switches itself off and internal memory is not used instead. |
| **24 h / 7 d operating statistics** | Circulation-pump averages for heating, hot water and defrost; compressor starts, run time, duty, mean frequency, observed share and standstill; defrost count, last and mean length. |
| **Alarm history, rows 9 and 10** | The pump's `0884` page holds eight rows. Rows 9 and 10 are reconstructed from successive pages and a persistent archive of up to 50 rows. *Experimental.* |
| **Bus monitoring** | Latest and longest gap without a successful local transmission, resync share without the expected zero byte, and raw `0884` logging. |
| **Restart reason** | Tells power-on, OTA, other software restart, crash, watchdog and brown-out apart. |
| **Hot water episodes** | Records short compressor runs for hot water during a defrost that are not followed as a normal charge. |
| **Persistent summary** | The ten latest hot water cycles and defrosts, recent events and the alarm archive survive a restart; archive writes are counted. |
| **Official Home Assistant dashboard** | Nine views, built only on entities from this firmware. See [homeassistant/](homeassistant/README.md). Optional animated Pulse V2, Orbit and 3D views are documented there as well. |
| **Guarded writes** | Heating and hot water settings, dated and weekly calendar periods and the pump clock. Off after every restart. See [docs/write-function.md](docs/write-function.md). |

The PSRAM buffers are volatile: the event ring and the 24 h / 7 d statistics start over after a restart. Only the summary and the alarm archive are kept in flash.

<!-- SCREENSHOT 1: V80a dashboard, "Översikt" view -> docs/images/dashboard-v80a-overview.png -->

## What it does

- Answers the pump's gateway challenge on slave address `0x0F` (RS485, 9600 baud, 8E1) after each pump start. No button press is needed.
- Acknowledges the 31 configuration pages exported at start-up, the ten runtime pages that follow, any configuration page re-sent after a setting change, and answers the `0708` mailbox. These acknowledgements are transport-level only.
- Decodes the pages into Home Assistant entities named after the pump's display menus.
- Follows settings changed on the pump display within seconds.
- Reports the ESP32-S3's own health (heap, PSRAM, Wi-Fi, uptime, bus and gateway state).

Entity names in the firmware are mostly Swedish, following the pump's Swedish menus. Some names still carry `kandidat` (candidate) or `LAB`; see [docs/sensors.md](docs/sensors.md).

![Thermia display with the DCM symbol](docs/images/thermia-display.png)

## Hardware

| Part | Notes |
|---|---|
| ESP32-S3 DevKitC-1 **N16R8** | 16 MB flash and 8 MB octal PSRAM. UART on GPIO17 (TX) and GPIO18 (RX). |
| 5 V MAX485 / RS485 module (TTL to RS-485), e.g. DollaTek | DE/RE on GPIO21 |
| 3 × 4.7 kΩ resistors | voltage divider on RO, see below |
| Thermia iTec XT10 with Total EQ | tested with display firmware CM930 2.4.0 |

**Why N16R8:** the firmware is configured for 16 MB flash and octal PSRAM at 80 MHz. The history buffers need PSRAM. Other board variants need configuration changes and have not been tested. Only this one installation has been tested.

### Wiring

| ESP32-S3 | RS485 module |
|---|---|
| GPIO17 (TX) | DI |
| GPIO18 (RX) | RO (through the divider below) |
| GPIO21 | DE and RE (tied together) |

| Cable colour (RJ45 pin) | RS485 module terminal |
|---|---|
| brown (8) + white-brown (7), both conductors together | A |
| green (6) + white-blue (5), both conductors together | B |
| blue (4) + white-green (3), both conductors together | ground |

Each signal uses both conductors of its group in parallel. The pump ties these pins together internally (about 12 ohm between the two conductors of a group on a 20 m cable), so doubling them lowers the loop resistance. Cable colours depend on how the cable is crimped: check the pin numbers.

> **Warning:** Pins 1 and 2 (white-orange and orange) of the pump's RJ45 port measured about 12 V on the reference installation. Do not connect them to the RS485 module or the ESP32. Insulate the unused wires at the module end.

The module is powered from the 5 V pin of the ESP32-S3 board. Its RO output swings to 5 V, so it is level-shifted to the 3.3 V GPIO with a divider made of the three 4.7 kΩ resistors:

```
RO --+-- 4.7k --+-- GPIO18
     +-- 4.7k --+      (two 4.7k in parallel = 2.35k)
                |
               4.7k
                |
               GND
```

This gives about 5 V × 4.7 / (2.35 + 4.7) = 3.3 V at GPIO18. DI and DE/RE are driven directly from the 3.3 V GPIOs.

Make the connections solid (solder, screw terminals or locking connectors), especially RO. A loose wire can leave the ESP deaf and the pump then shows a communication alarm, see [troubleshooting](docs/troubleshooting.md). Connect to the pump's gateway (DCM) RS485 port, not while the pump is running a service operation.

## Installation

> The firmware source is not yet published here, so steps 2 and 3 cannot be followed with this repository alone yet.

**Requirements:** ESPHome (V80a was compiled with 2026.10.2; older versions are untested), Home Assistant with the ESPHome integration, and HACS for the dashboard cards.

1. **Wire** the ESP32-S3 and the RS485 module as above.
2. **Prepare the files.** Keep this layout: only the main file next to `secrets.yaml`, everything it includes in the `thermia/` subfolder.

   ```
   esphome/
     thermia_itec_v80a.yaml     main file
     secrets.yaml               your own, never commit it
     thermia/                   included .h and .yaml files
   ```

   `secrets.yaml` needs three keys:

   ```yaml
   wifi_ssid: "your-network"
   wifi_password: "your-password"
   thermia_api_encryption_key: "a 32-byte base64 key"   # openssl rand -base64 32
   ```

   The same key protects the API and OTA updates. When upgrading a running device, keep its key. The all-zero key is rejected by ESPHome.
3. **Compile and flash:** `esphome run thermia_itec_v80a.yaml` (USB the first time, then OTA). The time zone is set to `Europe/Stockholm`; change it if you live elsewhere. Do not erase flash or NVS when upgrading, or the stored alarm archive is lost.
4. **Add the device** to Home Assistant through the ESPHome integration.
5. **Restart the pump** once the log shows `ARMED` (the ESP needs at least 30 s of uptime and a quiet, healthy bus). The pump sends its gateway challenge only when it starts. The DCM symbol then appears on the pump's main screen.
6. **Wait** for the 31 configuration pages (about 75 s). Runtime pages then arrive about every 21 s. The 24 h and 7 d statistics fill up over time.
7. **Import the dashboard**, see [homeassistant/README.md](homeassistant/README.md). Optional animated views (Pulse V2, Orbit, 3D) need a manual JavaScript resource; the same README has the install steps.

Compiled size of V80a (ESP32-S3, 25 December 2026):

| Resource | Used | Share |
|---|---|---|
| RAM (static) | 169 252 B of 341 760 B | 49.5 % |
| Flash (application partition) | 1 069 540 B of 8 126 464 B | 13.2 % |

The PSRAM buffers are allocated at run time and are not part of these figures.

### Good to know

- A pump restart while the ESP is off or not yet armed is lost. Restart the pump again.
- Restarting the pump resets the degree-minutes and stops the compressor. Plan firmware updates for a moment when no heating or hot water cycle is running.
- A restart of the pump in the middle of a session is picked up without restarting the ESP. See [troubleshooting](docs/troubleshooting.md) if the data does not return.

## Guarded writes

V80a can change a fixed set of heating and hot water settings, TOP-UP, dated and weekly calendar periods and the pump clock. Write permission is off after every ESP restart, is used for one change at a time, and a change counts as done only when the pump reports it back. There is no automatic retry. Anyone who can use these entities in Home Assistant can change your heat pump, so limit access to the **Skriv** view. Read [docs/write-function.md](docs/write-function.md) before using it.

## Status and known limits

- Verified on **one** installation (iTec XT10, Total EQ, CM930 2.4.0).
- V80a: compiled and host-tested; 24–48 hours of natural operation is still to be confirmed.
- Alarm rows 9 and 10 are experimental. Identical rows cannot be ordered, and the alarm type of older rows is unknown.
- The 150 s bus-gap level is an observation threshold, not a proven alarm limit. The gap measures the last successful local transmission, not that the pump received it.
- Sensors marked candidate have not been confirmed against the pump display.

## Documentation

| Document | Contents |
|---|---|
| [docs/v80a.md](docs/v80a.md) | What V80a contains: history, statistics, diagnostics, limits |
| [docs/how-it-works.md](docs/how-it-works.md) | How it works, in plain words |
| [docs/firmware.md](docs/firmware.md) | The firmware's building blocks and file layout |
| [docs/protocol-dcm.md](docs/protocol-dcm.md) | The DCM gateway protocol |
| [docs/registers.md](docs/registers.md) | Pages and words: what each register holds |
| [docs/sensors.md](docs/sensors.md) | Sensors with verification status |
| [docs/alarms.md](docs/alarms.md) | Active alarm, alarm history and the archive |
| [docs/write-function.md](docs/write-function.md) | Guarded writes |
| [docs/troubleshooting.md](docs/troubleshooting.md) | What to do when something fails |
| [docs/defrost.md](docs/defrost.md) | Captured defrosts |
| [docs/menus.md](docs/menus.md) | Pump display menus compared with the registers |
| [docs/hardware.md](docs/hardware.md) | Gateway board and the inside of the indoor unit |
| [docs/FLOW_DIAGRAMS.md](docs/FLOW_DIAGRAMS.md) | Flow diagrams |
| [homeassistant/README.md](homeassistant/README.md) | Dashboard installation |
| [CHANGELOG.md](CHANGELOG.md) | Firmware history |

## Roadmap

- Publish the V80a firmware source (without private data) under `esphome/`.
- Confirm V80a in long-term operation and review the remaining candidate sensors.
- Shorter, device-independent entity names.
- Test on more installations.

## Safety

This is an independent hobby project and is not affiliated with Thermia. Use it at your own risk. The firmware can write to the pump and connects a custom device to its service bus.

## Support

This is a free hobby project, shared as it is. If it saved you time, you are welcome to support the work:

[![Donate with PayPal](https://img.shields.io/badge/Donate-PayPal-00457C?style=for-the-badge&logo=paypal&logoColor=white)](https://www.paypal.me/peterssm)

## Credits

- [ryckema/Thermia_itec](https://github.com/ryckema/Thermia_itec) for the iTec protocol work this builds on, and for the forum discussion that cross-checked several registers (`0864` word 1 status bits, `0553` operating mode, `0848` heat demand, the immersion heater bits).
- [fclauson/Thermia-ATEC-ESP-emulator-of-DCOM](https://github.com/fclauson/Thermia-ATEC-ESP-emulator-of-DCOM) for the CM930 handshake calculation that the challenge response in this firmware is derived from (MIT license).
- [piotr-romanowski/thermia-bus-sniffer](https://github.com/piotr-romanowski/thermia-bus-sniffer) for the passive bus notes.
- The Home Assistant community thread on local Thermia iTec integration.

## License

MIT, see [LICENSE](LICENSE). The handshake calculation is derived from MIT-licensed code by Francis Clauson, see [NOTICE.md](NOTICE.md).
