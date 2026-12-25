# Firmware building blocks

The firmware (ESPHome, ESP32-S3 + MAX485, ESP-IDF framework) is current as V80a. The source is not yet published.

## File layout

Only the main file sits in `esphome/`, next to your `secrets.yaml`. Everything it includes is in the `thermia/` subfolder, which must be copied with it.

| File | Contents |
|---|---|
| `thermia_itec_v80a.yaml` | Main file: bus, handshake, read-only sensors, write sequence in the UART code |
| `thermia/thermia_write_v60.yaml` | Write entities and their state |
| `thermia/thermia_psram_v79.yaml`, `thermia_psram.h`, `thermia_v79_archive.h` | PSRAM history, statistics and the flash summary |
| `thermia/thermia_v80.yaml`, `thermia_v80.h` | Bus gap, restart reason, hot water episode, logging |
| `thermia/*calendar*.h`, `thermia_clock_sync.h`, `thermia_picker.h`, `thermia_lock.h` | Calendar and clock transactions and their checks |
| `thermia/thermia_history.h` | Alarm history and archive |
| `thermia/thermia_observation.h`, `thermia_v79_receive.h`, `thermia_dhw_status.h`, `thermia_status_text.h`, `thermia_refresh.h` | Observers, time stamps and status texts |

The files share global variables and are compiled into one firmware; the write function cannot be removed by deleting one file. The calculation and transaction logic is kept in plain C++ headers so that it can be tested on a computer without the pump.

```mermaid
flowchart LR
    BUS["RS485 bus<br/>(pump = master)"] --> RX["1. Bus receiver<br/>and frame parser"]
    RX --> SES["2. Gateway session<br/>and handshake"]
    SES --> EXP["3. Export and<br/>acknowledgements"]
    EXP --> DEC["4. Decoding<br/>to sensors"]
    DEC --> HA["Home Assistant"]
    SES -. status .-> DIAG["5. Diagnostics<br/>and health"]
    RX -. counters .-> DIAG
    DIAG --> HA
    SES -->|"challenge answer"| BUS
    EXP -->|"ACK only"| BUS
```

## 1. Bus receiver and frame parser

Reads the RS485 line (9600 baud, 8E1) and assembles Modbus RTU frames.

- Checks the CRC of every frame and resynchronises on a frame header when the stream is out of step (about 6-10 % of frames here, normal).
- Counts dropped and ambiguous frames.
- Holds the **isolation gate**: a runtime page is acknowledged only if it arrived alone, with nothing else pending in the UART. A page that fails the gate is not acknowledged, and nothing is ever acknowledged because of what else was on the line.

Log lines: `RESYNC`, `RX_GATE_FAIL`, `GATE_FAIL_SKIP`, `GATE_EXTRA_BYTES` (v40e), `GATE_FAIL_LIMIT_REACHED` and `KNOWN_EXTRA_FRAME_SEEN` (v41f). See [troubleshooting.md](troubleshooting.md).

## 2. Gateway session and handshake

Makes the pump accept the ESP as its gateway and keeps the session alive.

- Detects the pump's challenge (function 17) and calculates the answer. The calculation is checked against a known test vector at every boot.
- Arms itself after at least 30 s of uptime on a healthy bus.
- A failed isolation gate skips one acknowledgement and keeps the session. After 30 s without valid traffic it reports waiting (`SESSION_WAITING`) and resumes when clean traffic returns.
- A new pump session in the middle of a run (`04A6`) no longer disarms the gateway: writes are locked until a healthy read has followed.

Log lines: `ARMED`, `CHALLENGE_RESPONSE_SENT`, `SESSION_WAITING`, `GATE_FAIL_SKIP`. See [protocol-dcm.md](protocol-dcm.md).

## 3. Export and acknowledgements

Takes in what the pump sends once the session is open and acknowledges it, transport only.

- The configuration export (31 pages, about 75 s after the challenge).
- The runtime ring (10 pages, a full cycle about every 21 s) which carries all live values.
- The mailbox poll (`0708`, every few seconds) with its stateful reply, the alarm page `085F`, and configuration pages the pump re-sends after a change on the display.

Log lines: `CONFIG_EXPORT_COMPLETE`, `RUNTIME_PAGE_ACK_SENT`, `MAILBOX_0708_STATEFUL_REPLY`. The alarm page has its own scheduler and log lines (`ALARM_085F_REQUEST_START`, `ALARM_085F_REQUEST_TIMEOUT`, `ALARM_085F_WORDS`); see [alarms.md](alarms.md). See [registers.md](registers.md).

## 4. Decoding to sensors

Stores the words of each page and turns them into Home Assistant entities.

- Numeric sensors with scaling (for example tenths of a degree), temperatures, pressures, frequencies, counters and settings.
- Binary flags from bits (for example defrost in `0864` word 1 bit 4 and `082F` bit 2) and text sensors (alarms, calendars, versions).
- Derived values, such as SATT TEMP, and sign changes so the value matches the display (degree-minutes).

Status of every sensor (verified, candidate, never seen, unknown): [sensors.md](sensors.md). Defrost example: [defrost.md](defrost.md).

## 5. Diagnostics, history and health (supporting)

Not read from the pump.

- ESP32 status: heap, largest free block, minimum free, PSRAM, loop time, uptime, reset and restart reason, chip temperature, Wi-Fi.
- Gateway health: bus OK, armed, time since last frame, bus gaps, resync share, counters of pages and ACKs.
- PSRAM history and statistics, see [v80a.md](v80a.md).
- The event log used for fault finding.

## Step by step: from a pump start to sensors in Home Assistant

What happens as soon as the pump sends. Times are from a real restart on 25 November 2026 (local time).

```mermaid
sequenceDiagram
    participant P as Pump (master)
    participant E as ESP32 (gateway 0x0F)
    participant H as Home Assistant
    Note over E: Boot, self-test, ESP listens
    Note over E: ~30 s after boot: ARMED (20:58:14)
    P->>E: Challenge, function 17, 16 bytes (pump starts, 20:58:53)
    E->>P: 16-byte answer, once (CHALLENGE_RESPONSE_SENT)
    Note over P: Accepts the answer, DCM symbol on the display
    loop 31 configuration pages
        P->>E: Page (function 16)
        E->>P: ACK, transport only
    end
    Note over E,H: CONFIG_EXPORT_COMPLETE (20:59:25), settings appear
    loop about every 21 s
        P->>E: Ten runtime pages, one about every 2 s
        E->>P: ACK for each page
        E->>H: Decoded sensors and flags
    end
    loop every few seconds
        P->>E: Poll 0708
        E->>P: Stateful reply
    end
```

1. **Self-test and listening.** The ESP checks its handshake calculation against a test vector and starts reading the bus.
2. **Armed.** Once it has run at least 30 s on a healthy bus the log shows `ARMED`. A pump start before this is missed.
3. **Challenge.** Only when the pump itself starts does it send the challenge.
4. **Answer.** If exactly one clean frame arrived and nobody else is talking, the ESP answers once. The pump shows the DCM symbol when it accepts.
5. **Configuration export.** 31 pages, each ACKed and stored (32 s in this run, up to about 75 s).
6. **Runtime ring and mailbox.** Ten pages per cycle, each ACKed, plus the `0708` poll. All live values come from here.
7. **Decode and publish.** Pages become sensors in Home Assistant, and every page passes the isolation gate before it is ACKed.

## Versions

What changed in each firmware version: [../CHANGELOG.md](../CHANGELOG.md).
