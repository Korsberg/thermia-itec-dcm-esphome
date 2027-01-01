# Changelog

## V81b field trial (29 December 2026)

V81b is running on the reference XT10 for a field trial of at least one week. On 29 December 2026 the full cycle measured 3 min 20 s during space heating (93 s lead-in, 52 s reverse operation and 55 s recovery). The outdoor unit's defrost flag was active for 2 min 25 s.

Replaying historical pump readings with the V81b cycle logic produced 39 accepted cycles from 40 starts. One had no valid pre-defrost expansion-valve reference. Of 25 starts below freezing, 24 were accepted. Both dedicated hot-water defrosts completed, including a 6 min 11 s cycle at −4.8 °C. These counts include the field example above.

The four-way valve signal remains a candidate. One replay produced a zero-second recovery when the expansion valve briefly returned near its reference. Field follow-up also covers compressor stops during recovery, closely spaced cycles, bus stability and memory over the week.

### Field follow-up (30 December 2026)

- A second space-heating defrost on 30 December took 388 s (85 s lead-in, 239 s reverse operation, 64 s recovery). The four-way valve signal is still a candidate for physical valve position.
- A hot water charge on 29 December lasted 28 min 55 s. Tank-top temperature rose from 46 to 55 °C and the recorded direct transition to space heating was confirmed by the valve signal and the compressor continuing at 36 Hz.
- The 04A6 review found 158 distinct complete frames across 53 logs. Nine recent scheduled temperature-reduction transitions matched the 06E1 flag and 04A6 followed within two seconds. Sixty logged recoveries took 9–35 s to reach two fresh 0820 reads (median 25 s). The schedule context is needed because 04A6 also occurs at startup.
- The week-long observation and independent confirmation of the reversing valve position remain open.

### Defrost during hot water (31 December 2026)

- [x] Verified on the reference XT10 running V81b during a room-sensor TOP-UP. At 19:39:37 CET, `0864` word 1 changed from `0006` to `0026` (hot water, TOP-UP and hot-water defrost). It returned to `0006` at 19:44:40.
- V81b accepted the **366 s** cycle at 19:45:39. Lead-in took 63 s, reverse operation 239 s and recovery 64 s. The outdoor flag lasted 302 s. The older combined-flag method recorded 310 s in the event history.


### Hot-water calendar block test (31 December 2026, firmware V81b)

- A block before a charge prevents the charge. No hot water demand is visible on the bus: `0864` word 1 bit 1 stays 0, even with weighted hot water 4 °C below start.
- On release, the valve (`07D0` word 13 bit 0) switches immediately, the demand bit about 15 s later, and the compressor about 30 s later.
- A block during a charge stops the compressor in about 20 s and the pump goes to after-run. The valve and the demand bit stay set until the block is released, then clear, and the run is logged as finished.

### TOP-UP and electric heater verification (2026-12-31, firmware V81b)

- Verified room sensor `B3B2` (one-shot TOP-UP request), `B3C6` (bit 0 = alarm, bit 1 = TOP-UP active), `0864` word 1 bit 2 (TOP-UP) and electric heater steps 1 and 2 (`07DD` bit 7, `07DE` bit 4) during a complete TOP-UP; see [registers.md](docs/registers.md).

## Home Assistant dashboard

The official dashboard now uses TH2, with dedicated energy and LAB views. See the [installation-specific entity mappings](homeassistant/README.md#th2-dashboard-setup).

## V80b (field build)

Added disturbance captures, alarm ordering diagnostics, pump speed distributions and a separate defrost counter comparison. Updated rolling compressor statistics at minute boundaries. See [field guide](docs/v80b.md).

Firmware history (the firmware source is not yet published).

## V80a candidate (25 December 2026)

Diagnostics and archive handling only; DCM logic, arming, acknowledgement gate, frame building, write permission, locks and calendar functions are unchanged from V80. Compiled for ESP32-S3 (RAM 49.5 %, flash 13.2 %) and host-tested (54 test programs, 0 failures). Long-term field verification is in progress. Details: [docs/v80a.md](docs/v80a.md).

- The bus gap now counts from the last successful local transmission of any kind. It is not comparable with the earlier V80 measure, and the 150 s level needs recalibration in the field.
- A missing or jumped clock no longer produces a gap estimate across restarts.
- The short hot water episode during defrost requires the compressor to keep running and rejects hidden data gaps over 30 s.
- A history summary in flash with an unknown format is preserved and reported as an archive error instead of being reset.

## V80 candidate (24 December 2026)

- Longest and latest bus gap, restart reason, once-a-minute heartbeat log.
- Raw logging of alarm history pages, shifts and uncertain reconstruction of rows 9 and 10.
- Short hot water episodes during defrost.
- The 24 h heap difference ignores the first 30 minutes after boot.
- Resync share no longer counts the expected single zero byte.

## V79 (not released on its own, included in V80)

- PSRAM history (about 401 kB): 7 days of pump-signal minutes, 24 h of compressor minutes, 4 096 events. No fallback to internal memory.
- 24 h and 7 d circulation pump averages, compressor statistics, defrost statistics, hot water wait status.
- A compact history summary in flash.

## V78 field test (22 December 2026)

Startup completed and the gateway received configuration and live data. Home Assistant recognised all 63 entities of the operating dashboard. The alarm archive loaded after restart. Six alarm history entries matched the dates and times on the controller display, including reconstructed rows 9 and 10; several were identical, so their order remains unverified.

## V78 frozen candidate (21 December 2026)

V77a runs on the reference installation. V78 is frozen for a field trial planned after 11:00 local time on 22 December.

- Hot-water diagnostics track valve switching, preparation, charging, defrost and after-run. The dashboard shows the ten latest complete cycles and rolling 24-hour totals. A gap longer than 30 seconds between compressor samples marks the observation incomplete. If the session goes inactive after a new compressor sample arrives and before the next check, F becomes unknown. The next valid sample restores the displayed F state and preserves the time of its last confirmed transition. A single gap counts once during a hot-water charge.
- Bus diagnostics report session health and the latest and longest recovery after `04A6`. Other additions include circulation-pump averages by operating mode, free internal memory over 24 hours, and hot-water demand during a calendar block. A renewed block requires a demand sample strictly later than reactivation. If both have the same millisecond timestamp, V78 waits for the next sample. Alarm-history entries 9–10 remain experimental.
- All 44 offline test programs passed. Replaying 114,524 pages from 11–21 December at 50 sampling offsets gave 13 complete hot-water cycles, one defrost during charging and zero interrupted observations at every offset. One further charge lacked an observed preceding idle state. The ESP32-S3 build passed with ESPHome 2026.10.2 and test credentials.
- Field checks cover archive recovery after restart, Home Assistant entities, the first hot-water cycle, session recovery at the next schedule boundary and free memory after 24 hours. Panel confirmation of F lit, TOP-UP and demand during a real block await natural events.

## V76a and V77a (19 December 2026)

Both builds are private and passive: they add no bus requests and leave the calendar, clock-sync and write code unchanged.

- **V75a result.** From 18 December 16:43 to 19 December 09:33 the gateway received more than 300 000 frames with no dropped or ambiguous frames and no `ABORT`, `UNKNOWN_FC03` or `REQUEST_DENIED`. The end of a heat-reduction period kept the session (probe after about 3 s, healthy after about 24 s). After slots were cleared on the panel the pump released the programming bit with a delay, in some cases only when a later panel edit followed. A tool that empties a slot therefore cannot assume that the bit is released immediately.
- **V76a, alarm history provenance.** Entries 9–10 are rebuilt from successive `0884` pages together with the hour held in the last words of the page. The rebuilt rows are kept in a small flash cache that expires after 24 hours. Eleven diagnostic sensors show page metadata, the registers after the eight records, alarm signals and resynchronisation counters.
- **V77a, persistent archive.** The ESP keeps up to 50 alarm-history rows in flash, newest first, with an integrity check and duplicate protection. The archive stores at most the largest number of rows seen at the same time for an hour, so it is not a count of separate faults. Alarm types stay unknown: the raw value 44 is shown as a possible `KOMM.FEL ONLINE/LINK`, but earlier logs show the same value on `HUB-KORT` entries, so it does not identify the type. An optional private import, tied to one gateway and one first-start page match, can fill the archive and entries 9–10 from earlier logs. Six diagnostic text sensors show the archive status and its content, and a Home Assistant card can export the archive as a file.
- **Raw word 41.** In earlier logs 41 appears only on a few rows and sometimes shifts by a different number of steps than the time fields. It is therefore treated as an unexplained raw word, and nothing is classified automatically as a confirmed operating fault.
- **Verification.** 36 offline test programs pass, including replays of tens of thousands of real alarm pages, a full archive, corrupted flash words and a simulated restart. The first hours of V77a on the reference unit showed the expected archive and history, no errors and unchanged bus counters. Pending: reading the archive back after a real restart, the export button in a real Home Assistant client and longer-term memory use.

## V75a field trial (18 December 2026)

The private V75a build is running on one Thermia iTec XT10 with Total EQ. The field trial started on 18 December and is planned to run for at least 24 hours.

- **Weekly schedules.** New weekly periods use slots 3–8, leaving slots 1–2 for dated periods. The gateway recognises a slot cleared on the panel by checking all twelve words and its programming bit. When a hot-water period in slot 6 starts at midnight and the first page already matches, the gateway rereads the calendar with the first changed page last. It stops before writing if the calendar changes during that read.
- **Calendar diagnostics.** The Home Assistant button **Thermia Läs kalendrarna** reads both the hot-water and heat-reduction calendars. It shows the local completion time when available, or how many pages arrived and why the read stopped. **Thermia Kalenderhinder** shows the age of each calendar’s programming mask and flags newer period data.
- **Alarm history.** In the reviewed log, entries 1–5 contained raw value 44, consistent with the panel message `KOMM.FEL ONLINE/LINK`. For entries 6–8 the candidate displays the recorded time and leaves the alarm type unknown. Word 35 is never interpreted as an alarm code.
- **Entries 9–10 are experimental.** The ESP estimates older entries by comparing successive alarm-history pages in RAM. A restart clears that evidence. On replay, entry 9 showed a possible hour of 14 with the date unknown, and entry 10 showed insufficient history.
- **Testing.** All 8 C++ tests passed with ASan/UBSan, and all 17 Python tests passed, including log replay. An isolated ESP32-S3 build succeeded with test credentials.
- **First field results.** ESPHome 2026.12.1 built V75a. The gateway reconnected, received all 31 configuration pages and acknowledged all ten runtime page types. The log showed zero dropped frames through 17:06 CET. A manual read of both calendars completed at 16:52.
- **Panel test.** Clearing heat-reduction slot 7 also freed slot 6, which had already been set to 00:00–00:00 with no weekdays. Clearing slot 5 then made it the next free slot. Slot 4 stayed active throughout the test.
- **Still to verify.** Recovery after the scheduled 20:30 heat-reduction transition, the next hot-water cycle, overnight stability and any defrost cycle that occurs during the trial.

## Firmware status (17 December 2026)

Field results from private experimental builds on one Thermia iTec XT10 Total EQ installation. The public integration remains read-only.

- **V72 running since 16 December.** V72 adds a read-only hot-water phase indication (idle, preparing, charging, after-run, finishing) computed from the valve, demand, compressor and defrost signals, and shows the first word of the alarm history records as a raw word instead of a code. Everything else is unchanged from V71.
- **Stable bus and session.** From the V72 flash to 17 December the log shows no dropped and no ambiguous frames, no refused writes and no active alarm. Every scheduled heat-reduction edge (06:30 and 11:00 on weekdays) was followed by a healthy session within 25 to 35 seconds.
- **Offline checks.** The calendar logic was simulated with 120 000 creation and 74 564 edit cases, including all eight slots full, against a minute-by-minute reference; no overlapping or active period was accepted. The phase logic matched an independent model over four million random steps and reproduced seven real hot-water charges from the logs.
- **Still open on V72.** The phase indication has not yet seen a charge since the flash. Writes of setback temperature, hot water mode and STOPP after a calendar transition are not yet confirmed (the room setpoint is). The pump clock stood about 29 seconds ahead before a sync and about 31 seconds behind after it, which fits a pump that keeps its own seconds when the time is set; this is a hypothesis.

## Firmware status (16 December 2026)

Field results from private experimental builds on one Thermia iTec XT10 Total EQ installation. The public integration remains read-only.

- **V70 calendar and session continuity.** The gateway kept its session when the scheduled heat reduction ended. Home Assistant then created a weekly hot-water block in the next free slot. Separate controller readback confirmed the entry and the next free slot advancing. The new test entry was paused and read back again.
- **V71 automatic time reference.** The gateway requested time from Home Assistant every five minutes with the ESPHome log client connected. The reference continued to update without a reconnect. These refreshes sent no clock writes to the pump.
- **V71 manual clock button.** When the manual button was pressed, the pump was about 31 seconds behind Home Assistant. The pump clock was left unchanged and the temporary write permission turned off. A manual clock correction above one minute was previously verified on V70. An expired-reference button test and a larger correction remain to be tested on V71.

## Firmware status (15 December 2026)

Field results from the experimental V70 build on one Thermia iTec XT10 Total EQ installation. The public integration remains read-only.

- **Weekly scheduling:** Home Assistant created a new hot-water block and a new heat reduction in the next free slots. The pump confirmed both entries on separate readback, and each next-free slot advanced. Both test entries were then paused. Readback confirmed that their times were retained and their slots remained occupied.
- **Manual pump clock sync:** A pump clock deliberately set a little over two minutes ahead was adjusted using local time from Home Assistant. The pump readback confirmed the new time was within one minute. A separate check with a deviation of about 29 seconds skipped the write as intended.
- **Stale reference observed on V70:** A request to refresh the Home Assistant time reference timed out after it exceeded the 15-minute limit. The attempt ended before any pump clock write. Clock correction was verified after the reference was refreshed. The 16 December entry records the follow-up in V71.

## Firmware status (14 December 2026)

Field results from one Thermia iTec XT10 Total EQ installation using experimental firmware.

- **V62:** The pump started and ended a weekly heat reduction automatically. The gateway retained the session at both transitions, and a manual room setpoint change and restoration during the period matched the controller readback.
- **V64:** Home Assistant date/time saves for hot water blocking and heat reduction were verified by separate controller readback. The pump set and cleared the respective active flags during the dated schedules.
- **V65:** Edits to existing weekly slots 3 and 4, for both hot water blocking and heat reduction, were saved and verified by separate controller readback. An additional timed run of a hot water weekly slot is scheduled to check its automatic start and stop. The effect on an actual hot water charge remains to be verified.
- **V66:** The experimental candidate compiled successfully. It adds pause and reactivation for weekly entries and readback of both hot water weekly slots. Live testing is pending.

## Firmware status (13 December 2026)

This section tracks experimental builds on one iTec XT10 Total EQ installation. The public repository continues to document the read-only integration.

| Build | Status | What has been verified |
| --- | --- | --- |
| **V62** | Running on the test installation | The gateway retained the session at both edges of a five-minute Sunday heat reduction in the fourth slot. The active mask went `0000 → 0008 → 0000`, and the reported system supply target went `30 → 27 → 30 °C`. The room sensor continued to report a displayed setpoint of 21 °C. All 31 configuration pages remained available, runtime acknowledgements increased and no active alarm or dropped frame was observed. |
| **V63** | ESP32-S3 build verified, awaiting an installation test | Native Home Assistant date/time fields for dated hot water block and heat reduction entries, read-only display of the fourth heat reduction slot, and status for calendar readback age and ordinary settings write locks. The Home Assistant date/time round trip and saving on the pump still need a live test. |
| **V64** | Planned | Guarded Home Assistant editing of the weekly heat reduction schedule in slots 3 and 4, with overlap checks across all four slots and confirmation by a separate read-back. |

V62 confirmed ordinary room setpoint writes before a heat-reduction transition. A manual write after a healthy read following a transition remains a separate test. Calendar writes still require a fresh handshake after that transition in the experimental build. Weekly editing for the hot water block is a later task.

## V52 (10 December 2026, experimental, not published)

- V51 plus a calendar Save that lives entirely in the firmware: four text fields for the new periods and one Save button, no Home Assistant script. Save reads the calendar again and compares it with the periods the card last showed before it writes (one transmission, no retry, success only after the separate read-back of all 33 words). Right after a restart it only reads. The permission switch can be turned on without an earlier read, expires after five minutes and is checked again immediately before the send. Changing one slot is refused if it overlaps the other.
- Host tests: 49 groups with AddressSanitizer and UBSan, including the Save button code and the UART block that decides the send, taken straight from the YAML.
- **Verified on the pump (V52 from 12:14):** slot 1 alone (12:22) and both slots (12:27), each with a new read, one transmission and a matching separate read-back, and the display showed the written times. Refused without any transmission: an overlap, a half-filled slot, an invalid time and a Save after the permission had expired. A period from 13:16 to 13:26 set `05BB` (hot water blocked) on at its start and off at its stop. No hot water charge fell inside the period, so the effect on a charge is **not** verified.

## V51 (10 December 2026, experimental, not published)

- V50d with the files merged and **nothing else changed**: `thermia_itec_v51.yaml` (everything that reads, including the former research, calendar lab and RX debug packages) + `thermia_write_v51.yaml` (everything that can write: the heating and hot water settings and the calendar write) + one header, `thermia_calendar.h` (the calendar transaction and the read-only calendar text helpers). The main file pulls the write file in with `packages: write: !include thermia_write_v51.yaml`. Only the version text changed.
- Checked on the host: the fully resolved configuration of V50d and V51 was compared key by key (125 sensors, 55 binary sensors, 69 text sensors, 118 globals, 11 numbers, 6 buttons, 4 switches, 5 scripts, 9 intervals and the rest) and is identical, except that `esphome: includes` lists one header instead of two. The calendar host tests (27 groups, with AddressSanitizer and UBSan) run against the merged files; seven new groups replay the pump session of 9 and 10 December. With the strict receipt check, the freshness limit or the panel comparison removed, the tests fail.
- On the pump from 10 December 2026, 10:11 (build 10:09:33, ESPHome 2026.11.2): 31 of 31 pages, no gate failure, no dropped or ambiguous frames, heap about 220 kB. The passive RX debug reported every minute (all zero counters 0).
- **Verified on the pump after the merge:** the calendar read; both calendar slots written in one transaction at 10:26:19 (read-back confirmed at 10:26:27; the display showed `KALENDER1` 9-DEC-2026 08:11 to 08:24 and `KALENDER2` 20:29 to 20:48); and a room setpoint write 20 to 19 and back to 20 (10:30:58 and 10:31:26, both `WRITE_CONFIRMED` with the exact page). Other write fields were not exercised after the merge; they are the same text as in V50c.
- Known and unchanged from V50d: the calendar read is a separate manual step with a 5 minute limit, and the status text `Spärrad / busstörning` stays after the 60 s lock ends until the next read. A change of that text and a read inside the save step are planned for the next version.

## V50d (10 December 2026, experimental, not published)

- V50c plus a second dated slot for the guarded calendar write. The new Home Assistant action `calendar_apply_date_slots` can change the dated hot water block **slot 1, slot 2 or both** in one transaction (page `055A`, 33 words). The old single-slot action for slot 1 is kept and still follows the verified path.
- The same rules as for slot 1: the permission is off after every restart and is used up by every attempt, the panel values must match a fresh complete read of the page, the page is copied and only the start and stop fields of the chosen slot are changed, an empty slot (`31 dec 2000 00:00`) is never accepted as a new value, and nothing is retried. For slot 2 and for both slots the receipt check is stricter: every one of the 33 words must be either the old or the new value, otherwise the transaction ends. When both slots are changed, slot 1 must stop no later than slot 2 starts.
- New diagnostic text `Thermia Kalender 2 avläst datumperiod` next to the one for slot 1. An empty slot reads as `2000-12-31 00:00`.
- The sensor work from 7 to 9 December is only comments in the code (pump candidates, defrost, outdoor temperature, electric heater). No entity is renamed and nothing in the read-only part or in `thermia_write_controls_v50c.yaml` changed.
- Tested on the host with the real calendar code and the UART parser compiled together with AddressSanitizer and UBSan: 20 test groups, all passed. The run on the pump started on 10 December 2026, 09:20 (build 09:20:56): 31 of 31 pages after about 2 minutes, no gate failure, no dropped or ambiguous frames.
- **Verified on the pump:** slot 2 alone was written on 10 December at 09:31:36 (3 s to the pump's request, one transmission, separate read-back of all 33 words confirmed at 09:31:44). The display showed `KALENDER2` START 9-DEC-2026 21:11 and STOPP 21:23, slot 1 unchanged and slot 3 empty. `05BA` went from 1 to 3. **Both slots in one transaction** were written at 09:54:05 (one transmission, read-back confirmed at 09:54:14): slot 1 08:11 to 08:23 and slot 2 20:29 to 20:47. **Not yet tried:** a period in the future that actually blocks hot water.

## V50c (9 December 2026, experimental, not published)

- V50b plus an explicit lab test for a dated hot water block in **calendar 1** (slot 1). A Home Assistant action reads the dated period of slot 1 (`055A`, 33 words) and writes a new one through the same mailbox path the pump uses for the online gateway. The geometry of the selector words follows an open reference for another iTec model and was checked on this XT10.
- It is guarded like the other write fields: a separate permission switch (`Tillåt testskrivning`, off after every restart), a read first, the panel values must match the read, one transmission, no retry, and success only after a separate read-back of the whole page. The write package for the heating and hot water settings is unchanged.
- Verified on the pump on 9 December: a slot 1 write at 20:42 was confirmed by the read-back, and slot 1 holds 19:23 to 19:52 (the display shows the same on 10 December). The status went through `Datumperiod köad`, `Sändning försökt`, `Pumpens svar matchar` and `Bekräftad / 33 ord matchar vid separat återläsning`.
- Passive RX debug `rx_zero_lab` added: once a minute it counts valid `0x0F` requests in the stream and whether a `00` byte came before them. In the log from 9 December 16:00 to 10 December 09:25 it counted 59 466 valid requests and never saw a `00` byte in front of one (all `zero_*` and CRC counters stayed 0). It does not transmit.

## V50b (8 December 2026, experimental, not published)

- V50a plus new names for the two pump candidates (`07D0` word 16 and word 17), so that they no longer claim a physical pump. The write package is unchanged.
- Running with all 31 configuration pages after start-up. In the log from 8 December 20:00 to 9 December 08:38 the RX dropped-frame and gate-failure readings were zero.

## V50a (7 December 2026, experimental, not published)

- V50 plus passive logging of **complete** slave `0x0A` function `0x17` frames (request and reply), only when they change and at most 120 per restart. After the limit nothing more is logged until the next restart, so a missing line is not proof that there was no traffic. See [protocol-dcm.md](docs/protocol-dcm.md) for what the frames contain.

## V50 (5 December 2026, experimental, not published)

- V49 plus two read-only changes, nothing else changed (gate, ACK, write lock, TX, bus timing and protocol are as in V49): a new sensor for `07E4` word 0 as a **signed outdoor temperature in whole degrees** (candidate), and a new label for `0834` word 8 that no longer claims defrost only.
- `07E4` word 0 is read as a signed 16-bit value. Against `0820` word 5 (outdoor unit ambient, /10) it behaved as the same temperature truncated toward zero: 65535 when word 5 was -1.0 to -1.6 °C, 0 from -0.9 to +0.9, 1 from +1.0 to +1.9, and so on up to 11. 65535 is therefore -1 and not an invalid marker. Values below -2 °C have not been seen, so the two's complement reading below that is an assumption. The old binary sensor for this word is kept (same name, so the entity id does not change) and will be removed after dashboards stop using it.
- `0834` word 8: 0 was seen during every hot water charge on 5 December and during one defrost (4 December), 128 in the other states observed. The name now says that and no more. Home Assistant may give the renamed sensor a new entity id.
- The outdoor temperatures (`0820` word 5 and `07D0` word 10) were already read as signed values, and `07D0` already treats -100 as unknown; a small host test of those lambdas was added. Tested on the host: the V45/V46 suites (95 + 97 + 67 + 35 checks) and the lambda test (23 checks), 0 failed. On the pump since 5 December 2026, about 19:03: start-up, handshake and 31 of 31 pages complete, no gate failure.

## V49 (5 December 2026, experimental, not published)

- V46 plus three read-only candidate sensors, nothing else changed (gate, ACK, write lock and TX are as in V46): `07D0` word 16 (possibly the flow of the class A circulation pump, in %), `07D0` word 17 (possibly the extra circulation pump of the Total EQ, in %) and `0834` word 8 (unknown, `0x0080` = 128 normally, 0 during defrost and hot water).
- Why: word 16 follows the compressor frequency in steps (about 48 % at 20 Hz, about 62 % at 40 Hz) and its values match the OPTIMUM menu limits on the display (MIN FLÖDE VÄRME 47 %, MIN FLÖDE VV 63 %, STARTFLÖDE CIRK. 64 %), and the hidden OPTIMUM words `0495` = 10 and `0498`/`0499` = 80 match the 10 % seen at rest and the 80 % seen in defrost. Word 17 sits at 50 % (TOMGÅNGSFLÖDE) in heating and at rest and drops to 10 % during hot water and 5 % in defrost.
- These are **candidates**. The pump has no page with a live pump percentage, so they cannot be checked against the display, only against the menu limits and the behaviour. They keep the word "kandidat" in the name.
- Tested on the host with the V45/V46 suites (95 + 97 + 67 + 35 checks, 0 failed). On the pump since 5 December 2026, 09:28: start-up, handshake and 31 of 31 pages complete, no gate failure.

## V46 (4 December 2026, experimental, not published)

- V45 plus diagnostics only: the extra frames from slave `0x0A` are logged with their length, their first bytes and the time since the last mailbox poll (`SLAVE_0A_FRAME`, the first 60 per start).
- What it showed: slave `0x0A` is the **room sensor slot**. The pump polls it about every 4.2 s and the reply carries the room temperature, which matched the wall sensor display and the pump's own room temperature. The extra frames that blocked the gate were exception replies from that address, arriving about 0.6 s and about 2.7 s after a poll. The cause of the exception replies is not known; they were frequent from 4 December 11:59 until 19:03 and have been rare since (two ordinary frames at 20:09 during hot water charging). Whether they stopped because the room sensor was used (setpoint changed at 18:56 and 19:00) or because of the defrost at about 19:05 is not known.
- Write function: after the frames became rare the permission works again; room setpoint and hot water STOPP were written and confirmed on 5 December (see V44).

## V45 (4 December 2026, experimental, not published)

- A narrow rule for those frames: only a short exception-form frame from slave `0x0A` in front of a runtime page, followed by silence and a final bus check just before the ACK, lets the page be acknowledged (`BENIGN_EXTRA_FRAME_RECOGNIZED`). Every other extra byte pattern still fails the gate as before. After each recognised frame the write function is locked for 60 seconds.
- Why: from 4 December 11:59 the extra frames came about every 21 s and the pump re-sent the page every time (up to 1 572 gate failures per hour). With the rule the gate failures went to about 0 and the runtime pages are acknowledged again.
- Side effect found later: because the frames came every 21 s, the 60 s lock was never free and every write was refused while they lasted.

## V44 (4 December 2026, experimental, not published)

- New write field: hot water **STOPP** (hot water page `0410`, word 20, 46 to 60 °C). START and TOPPV.STOPP are never written. It follows the same one-change-per-unlock rules as the other fields and needs a fresh hot water page with mode KOMFORT first.
- Verified on the pump (running as V46) on 5 December 2026: 55 to 56 at 19:25 and 56 to 55 at 19:26, each sent once and confirmed by the pump with the exact value.

## V43 (3 December 2026, experimental, not published)

- One change on top of V42, in the write package: the TOP-UP lock that stayed until restart after an `INCONCLUSIVE` result is now released by itself, but only when it is safe. All of this must hold: TOP-UP activity was actually seen for that pulse, the bus has been healthy for 60 seconds (no gate failure, drop, ambiguous or unknown page, session armed), at least 120 seconds have passed since the pulse, no write is in progress, and a fresh `0864` page that arrived after the bus recovered shows the TOP-UP flag off. Every gate failure is timestamped, so a failure that comes and goes between two one-second checks still restarts the 60 seconds.
- If activity was never seen (no activity in 90 s, session lost, a failed send), the lock stays until the ESP is restarted. The status texts now say which case it is: `waiting for automatic release` or `restart required`.
- Why: in the V42 TOP-UP test on 3 December 2026 the pump ran the TOP-UP for 28 minutes. About 6.5 minutes in, 106 gate failures came in a row (18:20:55 to 18:29:34), all on the outdoor unit page `0820`, each time with the same 5 extra bytes in front of the frame; the pump resent the page every 2 seconds until the pattern changed. The cause is not known and the bus timing is unchanged. The guard did what it should (no ACK, session kept), but the lock stayed until restart, and in the code it also refuses the other write requests while it is set.
- Bus, handshake, ACK logic, write sequence and the write permission are unchanged. No entity is renamed.
- Tested on the host with the real lambdas from the YAML (95 checks, 0 failed, including release only after seen activity, bus trouble, stale `0864`, a gate failure between two checks, and the two lock texts). On the pump from 3 December 2026, 20:57: start-up, handshake and 31 of 31 pages complete, no gate failure or drop in the first minutes.
- Not yet seen on the pump: the automatic release itself. It needs a TOP-UP with a bus guard during it.

## V42 (3 December 2026, experimental, not published)

- Built on `V41i-WRITE-IDLE5M-BETA1`. The bus, the handshake, the acknowledgements and the write sequence are unchanged, and so is the write permission (off after every restart, one change per unlock, 5 minute timer). No entity was renamed, so entity ids in Home Assistant stay the same.
- New binary sensor `Thermia Elementvatten giltigt` (radiator water valid). `Thermia Element framledning` / `Thermia Element retur` now follow the same rule as the Home Assistant template: they update whenever no hot water, no TOP-UP and no defrost is active (also when the pump is idle), valid after 2 minutes. While not valid they keep the last value. If the defrost state (`0820`) is missing or older than 5 minutes the water is treated as not valid. This replaces the known limitation of v41i, where the values froze at rest.
- The write status now names the setting and the values: `QUEUED / <setting> / target <value> / fresh page required`, then `CURRENT PAGE ACKED / <setting> <old> -> <new> / ...`, and finally `CONFIRMED / <setting> <old> -> <new> / ...`. The old value comes from the page the pump just sent and is only shown after that page was acknowledged. `MISMATCH` also shows the value the pump returned. The status word still comes first.
- The heat stop target and number show unknown when the heat stop is off (AV) instead of 40 °C. The room setpoint (`03F4`) is read every 5 seconds (was 30).
- Every status change also fires the Home Assistant event `esphome.thermia_write` with the status text in `status`. It needs "Allow the device to perform Home Assistant actions" in the ESPHome integration options and is not used by anything yet; without that permission nothing happens.
- Tested on the host with a simulated UART and the real lambdas from the YAML (66 checks: element rule and hold, status texts, mismatch text, heat stop AV). On the pump from 3 December 2026, 12:24: start-up and handshake complete (31 of 31 pages, no gate failures), `Elementvatten giltigt` turns on 2 minutes after the hot water flags clear, room setpoint 20 to 22 and back and heating curve 30 to 32 and back, all four writes confirmed with the new status texts, no mismatch, and the Home Assistant event arrives.
- Verified on the pump on 3 December 2026: hot water mode, heat stop AV and back, and one TOP-UP pulse. After the pulse (18:14:18) the pump reported activity 16 s later, `0864` word 1 went to `0006` (hot water and TOP-UP), `Elementvatten giltigt` turned off at once and the element values were held at 33/31 for 28 minutes while the tank rose from 48 to 62 °C. TOP-UP ended by itself at 18:42:06, `Elementvatten giltigt` turned on exactly 2 minutes later and the values were released at 29/27 and followed the pump. The 2 minute delay was enough in this test (one observation).
- Known in V42, changed in V43: about 6.5 minutes after the pulse the TOP-UP status changed to `TOP-UP INCONCLUSIVE / session or bus guard / no retry` and the TOP-UP lock stays until the ESP is restarted. The pump itself was not affected. Still not seen: the hold during a real defrost, and hot water on/off while charging.

## V41i-WRITE-IDLE5M-BETA1 (2 December 2026, experimental, not published)

- V41i plus an optional guarded write function for a fixed set of heating and hot water settings, see [docs/write-function.md](docs/write-function.md). The write permission is off after every restart and expires after 5 minutes.
- New read-only entities: `Thermia Firmware Version`, `Thermia Heat Stop Display 03E8` (shows `AV` when the heat stop is off), and two candidates for the installation versions (`0867` display, `07DC` hub).
- The heat stop temperature sensor no longer reports the off value as a temperature. The hot water mode text for value 2 is now `BORTA` (was `SUPER-EKO`). The derived `Info utedel SATT TEMP` candidate no longer forces 0 when the compressor is stopped, it follows `0820` word 7.
- On the pump from 30 November 2026 (with several updates): 64 confirmed writes, no mismatches, no aborted transactions.

## v41i (28 November 2026, candidate, not published)

- v41h plus the radiator circuit: binary sensor `Thermia Ren varmedrift` (heating active, no hot water, no defrost, held for 2 minutes) and the sensors `Thermia Element framledning` / `Thermia Element retur`.
- Known limitation: the two element sensors keep their last value and freeze while the pump serves hot water or defrost, and are empty after a restart. In Home Assistant a template that only updates while the circuit is pure heating works better, see `homeassistant/`.
- The report line says `V41i`.

## v41h (28 November 2026, candidate, not published)

- v41g plus presentation and diagnostics: `Thermia Avfrostning pågår (alla)` (any defrost), `Thermia Kompressorstarter idag`, `Thermia Pumpen startade senast`, and the log lines `BUS_SILENT` / `BUS_RESUMED`.
- A "Skapa rapport" (create report) button with three text sensors that print a compact, paste-able diagnostic report (issue #15).
- No change to the bus behaviour or to what is sent.

## v41g (28 November 2026, candidate, not published)

- v41f plus observation only, no change to the bus behaviour and no TX change. New Home Assistant entities: binary sensor `Utedel i drift (0820 b9)` (outdoor unit running, `0820` word 15 bit 9), sensor `Varmvatten viktad (kandidat)` (`0848` word 9), and the two diagnostics `DCM gate failures in a row` and `DCM known extra frames seen`.
- The `OBSERVE_V22` log line now ends with `heap_free`, `heap_min` and `heap_block` (internal heap, from `heap_caps_*`).
- Existing entity names are unchanged, so entity ids in Home Assistant stay the same. The defrost sensor keeps its old name with "kandidat" even though it is verified.
- Tested on the host with a simulated UART (scenarios S1 to S14, entity name checks, Home Assistant template tests). On the pump since 28 November 2026, 08:58: heap free about 231 kB, minimum 208 kB, largest block 188 kB, no gate failures.

## v41f (27 November 2026, candidate, not published)

- v41e plus gate-fail handling. Five failed isolation gates in a row no longer stop the session: the ACK of that page is still skipped, the session stays armed, the pump re-sends the page, and the alarm status shows `Gate-fel pågår` (token `OKÄNT`) while five or more failures in a row persist. The first clean page resets the counter. The log line `GATE_FAIL_LIMIT_REACHED` (at most once per 30 s) replaces the old stop.
- The one known extra frame, `0A 83 21 F0 EA` (see [troubleshooting.md](docs/troubleshooting.md)), is only detected and logged (`KNOWN_EXTRA_FRAME_SEEN`, with a counter). It never makes the gate pass: the page is **not** ACKed because of it, because silence before the extra frame cannot be proven from UART data.
- The bytes already read while judging the gate are kept for the `GATE_EXTRA_BYTES` diagnostic. The pump's own stop paths (an unknown runtime page) are unchanged. No TX change.
- Tested on the host with a simulated UART (unit tests, integration scenarios S1 to S13 including 60 failures in a row, Home Assistant template tests). On the pump since 27 November 2026, 06:46: 8.5 hours without a gate failure, so the failure path itself has not yet been exercised on the pump. Not verified until it has been.

## v41e (26 November 2026, candidate, not published)

- v41d plus the alarm history shows the stored minute (`(kod N)` text now `dd-mm-yyyy hh:mm (kod N)`) instead of a fixed `:00`. The device is named `thermia-itec` with friendly name `Thermia iTec` (entity ids of an existing installation do not change, Home Assistant keys on the device).
- Running on the pump since the evening of 26 November 2026. It stopped its session once, on 27 November at 02:04 (see [troubleshooting.md](docs/troubleshooting.md)), which led to v41f.

## v41d (26 November 2026, candidate, not published)

- v41c plus a single bit policy for filter and text: `2143.9` and `2144.4` are treated as OEM condition inputs, never notify (token `INGET`) but are always shown as "OEM-ingång … (ej larm)". `2145.8` (HUB-KORT) and `2145.11` (ONLINE/LINK) are shown as candidates and do not notify. The text can say "inga aktiva bitar" only when all five words are zero. Every published alarm string is cut to 255 bytes on a UTF-8 boundary.
- Running on the pump since 26 November 2026, 11:03: the first seven alarm requests were answered within 5 to 15 s, no timeouts, no failed acknowledgements.

## v41c (26 November 2026, candidate, not published)

- First freshness limit is 11 minutes. `Session stoppad` and `Session väntar` are shown even when other traffic is on the bus. `Buss tyst` is kept when no valid frame has been heard for 60 s. A separate Home Assistant warning for alarm monitoring that stays unknown.
- No cap on `085F` acknowledgements: every valid, isolated page is acknowledged. Only the logging of identical repeats is limited (one line per 60 s, with a count), and the counters for changed, repeated and suppressed pages are kept.

## v41b (26 November 2026, candidate, not published)

- The alarm status is published by its own 5 s timer instead of only from the 30 s report. A page counts as observed only after its acknowledgement succeeded. The page kinds are named after timing only (`IN_REQUEST_WINDOW`, `AFTER_TIMEOUT_WINDOW`, `UNSOLICITED`). Repeated `0x0080` replies are counted. One atomic summary sensor `TOKEN|status|words|text`.

## v41 (26 November 2026, candidate, not published)

- Only alarm handling changed from v40e: a request state machine (30 s timeout, 300 s interval, 900 s after three consecutive timeouts, no early retry), logging of request, answer, timeout and the age of the observation, and new alarm status sensors. The hex sensor for `085F` is kept.
- Tested on the host with a simulated UART (unit tests, nine integration scenarios, Home Assistant template tests). Not tested on the pump until v41d.

## v40e (25 November 2026)

- v40d plus one diagnostic: at a failed isolation gate the stray UART bytes are logged in hex (`GATE_EXTRA_BYTES`, at most 24 bytes, read out so they can be shown) together with the last 6 bytes of the frame. No TX change; the ACK is still skipped. Added after the gate stopped the session on page `0820` a second time (uart=5), now at 20:15.

## v40d (25 November 2026)

- v40c plus one diagnostic log line: `CHALLENGE_NOT_ANSWERED`, which states why a clean challenge on an established session was not answered (waiting, idle time, rechallenge count, peer, drops, ambiguous, resync delta, frames, pending, UART). No protocol or TX change.

## v40c (25 November 2026)

- A 1 s timer detects 30 s of inactivity, including an incomplete configuration export. The session is retained (`SESSION_WAITING` after 30 s, `SESSION_WAITING_LONG` after 90 s, `SESSION_RESUMED` when traffic returns). The session-loss reboot watchdog was removed.
- Candidate: a new clean challenge is accepted after the retained session has been idle for 30 s, at most three times per boot (`RECHALLENGE_ACCEPTED`). The resync guard is re-based when the wait starts. Tested as software only; restarting the pump with the ESP running still has to be tested on the pump.

## v40b (25 November 2026)

- Removed the hard-coded stop caps: 20 000 runtime ACKs and 30 000 mailbox replies no longer end the session. Both counters are 32-bit diagnostic counters. A real communication failure is now the only thing that ends a session.

## v40 (25 November 2026)

- ESP32-S3 system status: heap, largest free block, fragmentation, minimum free heap, PSRAM, loop stack, loop time, CPU frequency, chip temperature, uptime, reset reason, ESPHome version, Wi-Fi signal, IP, SSID, BSSID, MAC.
- Gateway health: bus OK, gateway armed, time since last frame, frames seen, resync share.

## v39 (25 November 2026)

- Read-only text sensors for alarm history 1 to 8, the active alarm, the four calendars (first period) and concrete drying.

## v38

- Candidate sensors for `082F` bit 2, the three immersion heater bits, raw words `03F1`, `03F2`, `03F5`, and the AVFROSTNING menu words `047E` (KOMPR. STOPP) and `047F` (ENERGIPRIO.VV).
- Settings keep their last read value and show their age separately.

## v37

- A configuration page re-sent by the pump while armed (for example `03E8` after a setting change on the display) is ACKed transport-only, stored and logged. Settings follow the display.

## v36

- A failed isolation gate no longer ends the session: that ACK is skipped and the pump re-sends the page. The session stops only after 5 failures in a row.
- Read-only timers: hot water run minutes, last hot water duration, hot water count, compressor run minutes.

## Earlier

- Automatic arming about 30 s after boot, no time limit, no button.
- Watchdog: a session lost for 90 s reboots the ESP.
