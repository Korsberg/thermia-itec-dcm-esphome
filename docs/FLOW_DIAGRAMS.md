# Thermia iTec DCM gateway – firmware flows

This guide explains how the ESPHome gateway receives information from a Thermia heat pump and exposes it in Home Assistant. It describes the read path of the current V80b firmware in simplified form; guarded writes are described in [write-function.md](write-function.md).

## From heat pump to Home Assistant

```mermaid
flowchart LR
    A["Thermia heat pump<br/>DCM bus"] --> B["RS485 module"]
    B --> C["ESP32<br/>UART receiver"]
    C --> D["Frame parser<br/>and CRC validation"]
    D --> E["Session and page handling"]
    E --> F["Cached raw values"]
    F --> G["ESPHome sensors<br/>interpret and scale"]
    G --> H["ESPHome API<br/>Wi-Fi"]
    H --> I["Home Assistant<br/>entities and dashboard"]
    E -->|"responses and ACKs"| B
```

The ESP32 receives pump data and sends protocol responses on the bus. Explicit user requests can also change selected settings through the guarded write path. An ACK is a transport acknowledgement; it does not change a setpoint.

## Startup and configuration

```mermaid
flowchart TD
    A["ESP32 starts and listens"] --> B{"Automatic arming<br/>conditions met?"}
    B -->|No| A
    B -->|Yes| C["Armed: wait for Thermia challenge"]
    C --> D{"Valid challenge and<br/>safety checks pass?"}
    D -->|No| C
    D -->|Yes| E["Send challenge response"]
    E --> F["Pump sends configuration pages"]
    F --> G{"Expected page and<br/>receive checks pass?"}
    G -->|Yes| H["Cache words and send transport ACK"]
    H --> I{"31 pages complete?"}
    I -->|No| F
    I -->|Yes| J["Configuration complete:<br/>runtime monitoring"]
    G -->|No| K["Skip ACK or stop session,<br/>depending on the cause"]
```

Automatic arming requires sufficient observed bus traffic and no blocking condition in the gateway's safety checks. The pump must then send a challenge. If the ESP32 restarts while the pump is already running, the pump may need a restart to issue a new challenge.

The 31 expected configuration pages contain heating and hot water settings, advanced menus and calendar data. During a session the pump can also resend a known configuration page; when the checks pass, the cached values are updated.

## Follow the DCM connection in the log

```mermaid
flowchart TD
    A["CHALLENGE_RESPONSE_SENT<br/>ESP32 sends the challenge response"] --> B["CONFIG_PAGE_ACK_SENT<br/>configuration pages received and acknowledged"]
    B --> C["CONFIG_EXPORT_COMPLETE<br/>31 pages complete"]
    C --> D["MAILBOX_0708_STATEFUL_REPLY<br/>gateway responds to the mailbox"]
    D --> E["RUNTIME_PAGE_ACK_SENT<br/>runtime pages received and acknowledged"]
    E --> F["Sensor values published<br/>and displayed in Home Assistant"]
```

`CHALLENGE_RESPONSE_SENT` shows that the ESP32 sent its response. Completion of the configuration export followed by ongoing runtime data provides stronger evidence that the DCM session is working. This diagram shows the main sequence; other log entries and pages can appear between the steps.

## Runtime pages and sensors

```mermaid
flowchart TD
    A["Pump sends a page"] --> B{"Known address, expected length<br/>and valid CRC?"}
    B -->|No| C["Observe or stop session,<br/>depending on context"]
    B -->|Yes| D{"Receive isolation<br/>checks pass?"}
    D -->|No| E["Skip ACK and log gate failure"]
    D -->|Yes| F["Send transport ACK<br/>and cache page words"]
    F --> G["Sensor reads a word or bit"]
    G --> H["Apply sign, scaling and unit"]
    H --> I["Publish through ESPHome<br/>to Home Assistant"]
```

Examples include `07D0` for hydraulic temperatures, `080C` for room temperature, `0820` for outdoor unit data, `0848` for values including heat demand, `0870` for operating hours and defrost information, and `0884` for alarm history. Some fields remain candidates and need comparison with the pump display.

The `0708` mailbox is used to respond to controller polls. The gateway also requests page `0820` for selected sensor monitoring approximately 60 seconds after the preceding request cycle completes. The alarm page `085F` is requested separately (see below). Other known runtime pages are received and acknowledged when the pump sends them.

Many runtime sensors become unavailable if their page has not been updated for five minutes. Configuration values can remain visible after their initial read; the configuration data age sensor shows how old the cached page is.

## Inactivity and a new pump session

```mermaid
flowchart TD
    A["Established session"] --> B{"What happens?"}
    B -->|"No activity for 30 s"| C["SESSION_WAITING<br/>session retained"]
    C -->|"Clean traffic returns"| A
    B -->|"Pump starts a new session mid-run (04A6)"| D["ACK, keep session,<br/>lock all writes"]
    D -->|"Two fresh 0820 reads"| E["Session healthy<br/>each writer checks its own guards"]
    E --> A
    D -->|"Pump silent for 30 s"| F["Back to boot state,<br/>armed for the next challenge"]
```

## Receive gate and diagnostics

```mermaid
flowchart TD
    A["Known FC16 page received"] --> B{"Receive isolation<br/>checks pass?"}
    B -->|Yes| C["Reset gate failure streak<br/>page can be acknowledged"]
    B -->|No| D["RX_GATE_FAIL<br/>skip ACK"]
    D --> E["Log up to 24 extra UART bytes"]
    E --> F{"Five consecutive<br/>gate failures?"}
    F -->|No| G["GATE_FAIL_SKIP<br/>retain session"]
    F -->|Yes| H["GATE_FAIL_LIMIT<br/>stop session"]
```

Before an FC16 response, the gateway checks for conditions including additional frames, incomplete parser data and bytes waiting in UART. The gateway reads the extra UART bytes that it logs. This can consume bytes that might otherwise form part of a later frame and should be considered when interpreting the log. The mailbox has separate gate handling.

| Log or sensor | Meaning |
| --- | --- |
| `CONFIG_EXPORT_COMPLETE` | The 31 configuration pages have been processed. |
| `RUNTIME_PAGE_ACK_SENT` | A transport ACK was sent for a known runtime page. |
| `STATUS` | Session state, page counts and pending requests. |
| `RX_GATE_FAIL` / `GATE_EXTRA_BYTES` | Why an FC16 ACK was skipped and any extra captured UART bytes. |
| `SESSION_WAITING` / `SESSION_WAITING_LONG` | No successful session activity for approximately 30 or 90 seconds. |
| `RECHALLENGE_RESPONSE_SENT` | A response to a new challenge was sent; check that configuration export follows. |
| `DCM RX dropped frames` | The parser's counter for certain buffer overflows; it does not count all possible missed messages. |
| `Resync Share` | Parser resynchronization steps divided by valid frames. It is not a percentage of missed readings. |

## Alarm page `085F`

```mermaid
flowchart TD
    A["Session established<br/>and mailbox 0708 polled"] --> B{"300 s since the start of<br/>the previous alarm request?<br/>(900 s after 3 timeouts in a row)"}
    B -->|No| A
    B -->|Yes| C["Mailbox reply with<br/>W4 = 0x0080 (alarm page only)"]
    C --> D{"085F page within 30 s?"}
    D -->|Yes| E{"Valid and isolated?"}
    E -->|Yes| F["Send transport ACK<br/>and cache the 5 words"]
    E -->|No| G["Skip ACK, log the reason"]
    D -->|"No: timeout"| H["ALARM_085F_REQUEST_TIMEOUT<br/>no early retry"]
    H --> A
    F --> I["Summary sensor:<br/>TOKEN | status | 5 hex words | text"]
    G --> I
    I --> A
```

The pump can also send `085F` on its own. Such a page is classified only by **when** it arrived: `IN_REQUEST_WINDOW`, `AFTER_TIMEOUT_WINDOW` or `UNSOLICITED`. The names describe timing, not cause. So far a page has followed every request within 5 to 15 seconds, but it is not proven that the request causes it.

There is no cap on `085F` acknowledgements . Only the logging of identical repeated pages is limited, to one line per 60 seconds with a count of suppressed lines.

```mermaid
flowchart TD
    A["Summary sensor is rebuilt every 5 s<br/>from one snapshot"] --> B{"Valid frame on the bus<br/>in the last 60 s?"}
    B -->|No| C["OKÄNT / Buss tyst"]
    B -->|Yes| D{"Session armed<br/>and established?"}
    D -->|"Not armed"| E["OKÄNT / Session stoppad"]
    D -->|"Waiting"| F["OKÄNT / Session väntar"]
    D -->|Yes| G{"Any 085F page read yet?"}
    G -->|"No, request pending"| H["OKÄNT / Ingen läsning"]
    G -->|"No, request timed out or overdue"| I["OKÄNT / Svar uteblir"]
    G -->|Yes| J{"Page older than 11 min?"}
    J -->|Yes| K["OKÄNT / Gammal"]
    J -->|No| L{"A bit that should notify is set?"}
    L -->|Yes| M["LARM / Aktuell"]
    L -->|No| N["INGET / Aktuell"]
```

`INGET|Aktuell` means that `085F` was read recently while the session is up, not that the pump has no problem. Which bits notify and which are only shown is in [alarms.md](alarms.md), together with the alarm history `0884` and what is still unknown. The checks run in the order shown: a quiet bus has priority over everything else.

## V80b observations

```mermaid
flowchart TD
    A["Cached runtime pages"] --> B["0820 flag edges and duration"]
    A --> C["0864 heat source and 0834 candidate counter"]
    B --> D["Defrost comparison in HA"]
    C --> D
    A --> E["Recent samples in PSRAM"]
    F["Calendar disturbance or tolerated double zero"] --> E
    E --> G["V80B_HIST log after capture closes"]
    H["085F bit observed"] --> I["Compare successive 0884 heads"]
    I --> J["Change observed / order unknown / timeout"]
```

See the [field guide](v80b.md) for counter validity, capture limits and pump statistics.

## Current limits

Alarm history comes from `0884`; rows 9 and 10 are reconstructed and experimental (see [alarms.md](alarms.md)). Some fields and time formats remain under verification against the pump menus.

The Wi-Fi configuration can restart the ESP32 after 30 minutes without a connection. After an ESP32 restart the gateway needs a new challenge from the pump before receiving data again.
