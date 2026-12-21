# Thermia iTec XT10: DCM gateway emulation with ESPHome

[![Donate with PayPal](https://img.shields.io/badge/Donate-PayPal-00457C?style=for-the-badge&logo=paypal&logoColor=white)](https://www.paypal.me/peterssm)

An emulation of the Thermia online gateway (DCM) for the **Thermia iTec XT10** air/water heat pump, running on an **ESP32-S3** with an RS485 transceiver and **ESPHome**. It lets Home Assistant read the heat pump's runtime values and menu settings locally, without the cloud. The firmware is not yet published. The author's experimental build also supports guarded writes, described in [docs/write-function.md](docs/write-function.md).

> **Status: work in progress.** The ESP answers the pump's gateway handshake automatically after every pump start and then reads the pump continuously. Most sensors are verified against the pump display, and most settings were verified by changing the value on the display one step and watching which register moved. The rest are marked as candidates, see [docs/sensors.md](docs/sensors.md). The handshake code is not published yet.

New here? Start with [How it works, in plain words](docs/how-it-works.md).

**V78 is frozen for field testing.** V77a continues to run on the reference pump. The planned trial is after 11:00 local time on 22 December. V78 adds hot-water cycle history, bus recovery and memory diagnostics. All 44 test programs passed. [Frozen candidate and field checks](CHANGELOG.md#v78-frozen-candidate-21-december-2026).

**Field status · 19 December 2026.** The private V75a build ran on an iTec XT10 with Total EQ from 18 December 16:43 to 19 December 09:33 with no dropped or ambiguous frames and no refused or aborted transactions. Home Assistant reread both calendars, and panel tests confirmed that heat-reduction slots 5–8 were available again after clearing them on the panel. V76a (09:33) and V77a (11:59) have run since, with the same clean bus counters. V77a keeps a persistent alarm archive in the ESP32's flash; reading it back after a real restart is still to be verified. See the [changelog](CHANGELOG.md#v76a-and-v77a-19-december-2026).

**Alarm-history entries 9–10 remain experimental.** Page `0884` carries only eight records, so the older two are rebuilt from successive pages and, in the latest private build, from a persistent archive. Their alarm type stays unknown. [Details](docs/alarms.md#alarm-history-0884).

[Open the interactive 3D demo](https://korsberg.github.io/thermia-itec-dcm-esphome/) to try heating, hot water, top-up, defrost and idle with simulated data.

![Home Assistant dashboard, overview (V51)](docs/images/dashboard-compact-v51.png)

## What it does

- Answers the pump's gateway challenge on slave address `0x0F` (RS485, 9600 baud, 8E1), automatically after each pump start, with no button press and no time limit.
- Acknowledges the 31 configuration pages the pump exports at start-up, the ten runtime pages that follow, any configuration page the pump re-sends after a setting change, and answers the `0708` mailbox. All acknowledgements are transport-level only.
- Decodes the received pages into Home Assistant sensors named like the pump's display menus (VARMVATTEN, VÄRME, TILLSATS, OPTIMUM, INFO UTEDEL, INSTALLATION, KALENDER and others).
- **Settings follow the display live.** When a value is changed on the pump display, the pump re-sends the configuration page and the ESP ACKs it (transport level only), so Home Assistant shows the new setting within seconds.
- Reports the ESP32-S3's own health (heap, PSRAM, Wi-Fi, uptime, bus and gateway state) for a "system status" view.

- The author's experimental build can write selected settings, calendar periods and the pump clock through guarded controls. The firmware is not published yet; see [docs/write-function.md](docs/write-function.md) for details and limitations.
- Operates locally without a cloud service or vendor app.

## Hardware

| Part | Notes |
|---|---|
| ESP32-S3 DevKitC-1 N16R8 | UART on GPIO17 (TX), GPIO18 (RX) |
| DollaTek 5 V MAX485 / RS485 module (TTL to RS-485) | DE/RE on GPIO21 |
| 3 x 4.7 kOhm resistors | voltage divider on RO, see below |
| Thermia iTec XT10 with Total EQ | display firmware CM930 2.4.0, COMM.KIT 2310 1801, MAIN MICOM 2207 601 |

### Wiring

| ESP32-S3 | RS485 module |
|---|---|
| GPIO17 (TX) | DI |
| GPIO18 (RX) | RO |
| GPIO21 | DE and RE (tied together) |

| Cable colour (RJ45 pin) | RS485 module terminal |
|---|---|
| brown (8) + white-brown (7), both conductors together | A |
| green (6) + white-blue (5), both conductors together | B |
| blue (4) + white-green (3), both conductors together | ground |

Each signal uses both conductors of its group in parallel. The pump ties these pins together internally (about 12 ohm between the two conductors of a group on my 20 m cable), so doubling them lowers the loop resistance.

> **Warning:** Pins 1 and 2 (white-orange and orange) of the pump's RJ45 port measured about 12 V in my installation. Do not connect them to the RS485 module or the ESP32. Insulate the unused wires at the module end so they cannot touch anything.

The module is powered from the 5 V pin of the ESP32-S3 board. Its RO output swings to 5 V, so it is level-shifted to the 3.3 V GPIO with a resistor divider made of the three 4.7 kOhm resistors:

```
RO --+-- 4.7k --+-- GPIO18
     +-- 4.7k --+      (two 4.7k in parallel = 2.35k)
                |
               4.7k
                |
               GND
```

This gives about 5 V x 4.7 / (2.35 + 4.7) = 3.3 V at GPIO18. DI and DE/RE are driven directly from the 3.3 V GPIOs, which the MAX485 accepts as a logic high.

Make the connections solid: solder the wires or use screw terminals or locking connectors, especially RO. A loose jumper wire can leave the ESP deaf and the pump then shows a communication alarm, see [troubleshooting.md](docs/troubleshooting.md).

Connect to the pump's gateway (DCM) RS485 port. Do not connect while the pump is running a service operation, and use it at your own risk.

## Getting started

1. Wire the ESP32-S3 and the RS485 module as above.
2. Flash the ESPHome firmware (the YAML will be added to this repository, see the roadmap).
3. Add the device to Home Assistant through the ESPHome integration.
4. **Restart the pump** about 30 seconds after the ESP has booted. The pump sends its gateway challenge only when the pump itself starts, and the ESP arms itself about 30 s after boot. The DCM symbol appears on the pump's main screen when the pump has accepted the gateway.
5. The pump then exports its 31 configuration pages (about 75 s) and the sensors fill in. After that the runtime pages arrive about every 21 s.

![Thermia display with the DCM symbol](docs/images/thermia-display.png)

### Things to know

- The pump sends its gateway challenge only when the pump itself starts. After flashing or rebooting the ESP, the pump has to be restarted to start a new session. A pump restart while the ESP is off or not armed is lost.
- Restarting the pump resets the degree-minutes and stops the compressor. Plan firmware updates for a moment when no heating or hot water cycle is running.
- ESPHome allows one API client at a time, so stop any log script before flashing.
- If the session with the pump stops (for example after a power loss on the ESP or the bus), the ESP has to be restarted and then the pump restarted again to re-establish it. Since v40c there is no automatic reboot, and since v41f a run of failed gate checks no longer stops the session by itself. See [docs/troubleshooting.md](docs/troubleshooting.md).

## Home Assistant

The values in Home Assistant are checked against the pump's own display. The dashboard has expandable groups in the order of the pump's menus, an animated flow card, a card with power, compressor frequency and electricity price, and a card for defrost tracking. It uses the HACS cards `expander-card`, `mushroom` and `apexcharts-card`.

![Home Assistant dashboard, menus](docs/images/dashboard-menus.png)

The flow card shows the heat pump, tank level, heating and hot water states, and an animated defrost view: the outdoor unit frosts over, icicles form and water drips while the pump sends warm refrigerant to the outdoor unit.

![Home Assistant dashboard, flow card](docs/images/dashboard-flow-card.png)

[Watch the flow card video](docs/images/flow-card.mov)

### Write mode (experimental, not published)

The author's own build can also change a small, fixed set of heating and hot water settings from Home Assistant: heating curve, min/max supply, curve corrections, heat stop (including AV), setback, room factor, room setpoint, hot water on/off and mode, and one TOP-UP pulse. It is heavily guarded: permission is off after every restart and expires after 5 minutes, one setting at a time, a fresh read of the pump's current value first, the value sent exactly once, and a change only counts as done when the pump itself republishes exactly that value. No retries.

![Home Assistant dashboard, write control (V51)](docs/images/dashboard-write-controls-v51.png)

The experimental V52 build (10 December 2026) introduced writing the dated hot water block periods of calendar 1, slots 1 and 2. The whole Save is in the firmware: four date fields and a Save button on the card. Save reads the calendar again and compares it with the periods you saw before it writes (one transmission, success only after a separate read-back of all 33 words of the calendar page). Right after a restart it only reads.

![Home Assistant, calendar card (V52)](docs/images/calendar-card-v52.png)

Verified on one installation only: 64 confirmed writes with no mismatches on the `V41i-WRITE-IDLE5M-BETA1` build, and in V50c to V52 the calendar slots 1, 2 and both together, each confirmed on the pump display, plus room setpoint 20 to 19 and back on V51. On V52 an overlap, a half-filled slot, an invalid time and a Save after the permission had expired were all refused without any transmission, and a dated period set the pump's hot water block flag on at its start and off at its stop. **Not tried:** what the pump does with a hot water charge that would start inside an active block. The firmware is two YAML files and one header, with host tests for the calendar write. Full description, protections and limits: [docs/write-function.md](docs/write-function.md), history in the [changelog](CHANGELOG.md). Use at your own risk.

There is also an **ESP32 Systemstatus** view (memory, chip, network, bus and gateway state) built from the ESPHome debug component and a few extra template sensors.

Tip: if you rename entities, rename them in Home Assistant, not in the firmware. A new name in the firmware creates a new entity and leaves the old one orphaned.

The dashboard YAML, the flow card and the status view will be added under `homeassistant/`.

## Documentation

| Document | Contents |
|---|---|
| [docs/how-it-works.md](docs/how-it-works.md) | How it works, in plain words: start here if you are new |
| [docs/firmware.md](docs/firmware.md) | The firmware's building blocks: bus receiver, session and handshake, export, decoding, diagnostics |
| [docs/protocol-dcm.md](docs/protocol-dcm.md) | The DCM gateway protocol: challenge and handshake, export, runtime ring, mailbox, watchdog |
| [docs/registers.md](docs/registers.md) | Pages and words: what each register holds and how it was verified |
| [docs/sensors.md](docs/sensors.md) | Sensor list with status (verified / candidate / unknown) |
| [docs/defrost.md](docs/defrost.md) | The first captured defrost, with timestamps and words |
| [docs/menus.md](docs/menus.md) | The pump display menus (Service, Information) compared with the registers |
| [docs/hardware.md](docs/hardware.md) | Pumps, electric heater, vessels and terminals seen inside the indoor unit |
| [docs/write-function.md](docs/write-function.md) | The experimental, guarded write mode: what can be changed, the protections, what was verified |
| [docs/alarms.md](docs/alarms.md) | Active alarm (`085F`), the alarm history (`0884`) compared with the display, and what is still unknown |
| [docs/FLOW_DIAGRAMS.md](docs/FLOW_DIAGRAMS.md) | Diagrams of the gateway: startup, session, runtime pages, receive gate, the alarm request and the status sensor |
| [docs/troubleshooting.md](docs/troubleshooting.md) | Resync, gate failures, lost sessions, what to do |
| [CHANGELOG.md](CHANGELOG.md) | Firmware history |

## Roadmap

- Publish the ESPHome YAML (without secrets) and the Home Assistant dashboard under `esphome/` and `homeassistant/`.
- Shorter sensor names with a substitution for device name and friendly name, so several pump models can be supported.
- Decode the remaining unknown words and flags (see [docs/sensors.md](docs/sensors.md)).
- Publishing the write mode. It works on one installation (see [docs/write-function.md](docs/write-function.md)); it needs more installations and review before it is released. Earlier reports of a direct master write were acknowledged but ignored, and gateway acknowledgements alone are transport-level only; the write mode uses the pump's own page exchange and requires the pump to republish the exact value.

## Safety

This is an independent hobby project and is not affiliated with Thermia. Use it at your own risk. The experimental build can write to the pump and connects a custom device to its service bus.

## Support

This is a free hobby project, shared as it is. If it saved you time or helped you get your heat pump into Home Assistant, you are welcome to support the work:

[![Donate with PayPal](https://img.shields.io/badge/Donate-PayPal-00457C?style=for-the-badge&logo=paypal&logoColor=white)](https://www.paypal.me/peterssm)

## Credits

- [ryckema/Thermia_itec](https://github.com/ryckema/Thermia_itec) for the iTec protocol work this builds on, and for the forum discussion that cross-checked several registers (`0864` word 1 status bits, `0553` operating mode, `0848` heat demand, the immersion heater bits).
- [fclauson/Thermia-ATEC-ESP-emulator-of-DCOM](https://github.com/fclauson/Thermia-ATEC-ESP-emulator-of-DCOM) for the CM930 handshake calculation that the challenge response in this firmware is derived from (MIT license).
- [piotr-romanowski/thermia-bus-sniffer](https://github.com/piotr-romanowski/thermia-bus-sniffer) for the passive bus notes.
- The Home Assistant community thread on local Thermia iTec integration.

## License

MIT, see [LICENSE](LICENSE). The handshake calculation is derived from MIT-licensed code by Francis Clauson, see [NOTICE.md](NOTICE.md).
