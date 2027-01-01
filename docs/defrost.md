# The first captured defrost

> This is a dated field record. Version numbers state the build that was running when the data was captured.

Captured on **25 November 2026**, local time (Swedish time, UTC+1), between 11:59:44 and 12:02:07. The defrost itself lasted about two minutes. Before this, logging had run for days without a defrost, so the flags were only candidates. No other defrost was seen that day (checked against all logs and the Home Assistant history).

Pump data arrives once per 21 s cycle, and each page is seen once per cycle, so all times below are accurate to about one cycle.

See [V80b](v80b.md) for flag timing and the counter check, and [V81b](../CHANGELOG.md#defrost-during-hot-water-31-december-2026) for the full cycle including recovery. The capture below records an earlier build.

## Timeline

| Time | What |
|---|---|
| 11:59:44 | `0864` word 0 goes from 0 to **3**, word 2 gets bit 3 (value 8) |
| 11:59:47 | `0870` defrost count goes from **857 to 858** |
| 11:59:59 | `082F` (word 15 of `0820`) **bit 2** set. Compressor 31 to 20 Hz, expansion valve 176 to 1000 steps, high pressure 21.2 to 16.9 bar |
| 12:00:06 | `0864` word 1 **bit 4** set (defrost using building heat); word 1 = `0x11` |
| 12:00:21 to 12:00:42 | High pressure falls to 10 bar, expansion valve 2000 steps (100 %), fan 550 to 180 to 0 rpm |
| 12:01:03 to 12:01:25 | Fan stopped. Compressor up to 50 Hz, the outdoor unit temperature word (`0820` word 5) rises 3, 5, 11, 15 degrees C |
| 12:01:25 | `082F` bit 2 last seen set |
| 12:01:31 | `0864` bit 4 last seen set |
| 12:01:46 to 12:02:07 | Fan back (510, then 550 rpm), expansion valve 481 steps, normal running |
| 12:01:52 | `0864` word 0 back to 0 |

## Values during the defrost (`0820` unless noted)

| Value | Before | During | After |
|---|---|---|---|
| Compressor | 31 Hz | 20 Hz, 28 Hz, 50 Hz, 23 Hz | 50 Hz, then 20 to 25 Hz |
| Expansion valve | 176 steps | 1000, then 2000 (100 %) | 481, then about 175 |
| High pressure | 21.2 bar | 16.9, 14.9, 10.3, 10.1 bar | 17.3 to 19.3 bar |
| Fan | 550 rpm | 180, then 0 rpm | 510, then 550 rpm |
| Current | 2.1 A | 0.5 to 1.9 A | 0.9 to 3.0 A |
| Supply temperature (`07D0` word 0) | 30 | down to 23 | back to 30 |
| Return temperature (`07D0` word 2) | 27 | 27 | 27 |

The supply temperature fell by about 7 degrees while the pump defrosted, which fits "defrost using building heat": the heat for the outdoor unit is taken from the heating circuit. The return temperature did not change.

Heat demand (`0848` word 0) counted up by one per cycle before the defrost (33 to 38) and stood still at 38 from 12:00:04 on.

## Counters (`0870`)

| Time | Count (word 11) | Between (word 12) | Since (word 13) |
|---|---|---|---|
| 11:59:25 | 857 | 438 | 2377 |
| 11:59:47 | 858 | **2377** | **0** |
| 12:06:53 | 858 | 2377 | 6 |

At a defrost the last value of word 13 (2377 minutes, 39 h 37 min) is copied to word 12 and word 13 restarts from 0. Word 13 counts about one per minute, but only while the compressor runs: after a pump restart at 15:26 it stood still at 143.

## What this means

- `0864` word 1 bit 4 = **defrost using building heat**: verified.
- `0820` word 15 (`082F`) bit 2 = defrost flag in the outdoor unit data: verified. It was set 7 s before bit 4 in the first defrost, and set 6 s before and released 6 s before it in the second. In the third defrost it was set 7 s before and released 15 s after bit 4. `0820` arrives about every 12 s, so the order of the two bits is within the sampling error and neither is reliably the earlier signal.
- `0870` word 11 = defrost count: verified. Words 12 and 13: behaviour verified as described above.
- `0864` word 0 (value 3, bits not decoded) changed together with bit 4 in the second defrost, and 15 to 22 s before it in the first. Candidate: it belongs to the defrost, but its timing against bit 4 is not constant.
- `0864` word 2 bit 3 and `07E4` word 16 (6 to 10 to 2 to 6) changed around the defrost. Candidates.
- `0864` word 1 bit 5 (defrost using hot water heat) has not been seen. It may need a hot water cycle that was not running.
- The service menu AVFROSTNING items KOMPR. STOPP and ENERGIPRIO.VV (`047E`, `047F`) are both 0 on this pump.
- The reversing valve cannot be read directly from the pages seen so far. That a valve operates follows from the pressure, temperature and fan changes above, and is not proven.

## Second defrost (26 November 2026, 18:12 to 18:17)

Seen in the log and in the flow card, which showed "avfrostar" (outdoor -4 °C, expansion valve 100 %, supply and return equal, 0.3 A).

| Signal | On | Off | Length |
|---|---|---|---|
| `0864` word 1 bit 4 | 18:12:53 | 18:17:35 | 4 min 42 s |
| `082F` bit 2 | 18:12:47 | 18:17:28 | 4 min 41 s |
| `0864` word 0 (`0000` to `0003`) | 18:12:53 | 18:17:35 | same as bit 4 |

`082F` bit 2 came 6 s before bit 4 both at the start and at the end, as in the first defrost, so it is confirmed by a second defrost. Word 0 of `0864` followed bit 4 to the second this time (see above).

## Third defrost (27 November 2026, 07:38 to 07:43)

Seen in the log (ESP local time) with the session running V41e.

| Signal | On | Off | Length |
|---|---|---|---|
| `0864` word 1 bit 4 | 07:38:28 | 07:42:47 | 4 min 19 s |
| `082F` bit 2 | 07:38:21 | 07:43:02 | 4 min 41 s |
| `0864` word 0 (`0000` to `0003`) | 07:38:06 | 07:42:47 | 4 min 41 s |

Word 0 of `0864` came 22 s before bit 4 and was released together with it. Its timing against bit 4 is therefore still not constant (22 s before, together, 15 to 22 s before), so it stays a candidate.

Both `0864` word 1 bit 4 and `082F` bit 2 have now been seen in four defrosts of 4 to 6 minutes each, with start and end matching to within one `0820` cycle. Both are **verified** as defrost signals.

For an animation or an automation, use bit 4 or `082F` bit 2, either one. Do not rely on one of them being earlier.

## What is still wanted

A photo of the pump's INFO UTEDEL display during a defrost, to compare the display values with the words above.

## Fourth defrost (27 November 2026, 12:12 to 12:18)

| Signal | On | Off | Length |
|---|---|---|---|
| `0864` word 1 bit 4 | 12:12:59 | 12:18:27 | 5 min 28 s |
| `082F` bit 2 | 12:13:19 | 12:18:21 | 5 min 2 s |
| `0864` word 0 (`0000` to `0003`) | 12:12:59 | 12:18:27 | same as bit 4 |

`082F` bit 2 came 20 s after bit 4 at the start and 6 s before it at the end. Together with the earlier defrosts this shows that the order of the two bits is not fixed (7 s before, 6 s before, 7 s before and 20 s after), as `0820` arrives about every 21 s. `0864` word 0 and bit 4 came on in the same sample, as in the second defrost. `0864` word 2 bit 3 was not seen this time (see [registers.md](registers.md)).

## Fifth defrost (28 November 2026, 12:18 to 12:23), during hot water charging

The first defrost seen while the pump was charging hot water (the charge ran 12:03 to 12:39). `0864` word 1 was `0x0022` during the defrost: **bit 1** (hot water active) and **bit 5** (the second defrost bit). In the four earlier defrosts, which all came during heating, bit 4 was set instead.

| Signal | On | Off | Length |
|---|---|---|---|
| `0864` word 1 bit 5 (with bit 1) | 12:18:07 | 12:23:31 | 5 min 24 s |
| `082F` bit 2 | 12:18:01 | 12:23:25 | 5 min 24 s |
| `0864` word 0 (`0000` to `0001`) | 12:18:07 | 12:23:31 | same as bit 5 |

`082F` bit 2 came 6 s before the `0864` bit, which fits the order not being fixed (`0820` arrives about every 21 s). Word 0 was `0001` this time, not `0003`, so its value changes with the mode and it stays a candidate. Bit 4 stayed 0 the whole time.

The defrost counter (`0870` word 11) went from 869 to 870, and the "minutes between" word (word 12) became 409, the last value of word 13 before the defrost (408 to 409), as in the earlier defrosts.

**Where the heat comes from.** During the defrost the heating side cooled and the hot water tank was not touched:

| Time | Supply | Return | Tank (system, `07D0` word 9) | Hot water top |
|---|---|---|---|---|
| 12:17:53 (before) | 48 | 43 | 34 | 52 |
| 12:19:39 | 43 | 43 | 31 | 52 |
| 12:21:30 | 32 | 37 | 27 | 52 |
| 12:23:38 (end) | 24 | 33 | 26 | 52 |

Supply dropped by 24 degrees and the system tank by 8, while hot water top stayed at 52. The defrost therefore takes its heat from the heating circuit and the buffer, also when it comes during hot water charging. Bits 4 and 5 tell **which mode the pump was in** when the defrost started, not where the heat comes from.

Both defrost flags are verified: bit 4 (during heating) and bit 5 (during hot water charging). `082F` bit 2 is set in both cases.

## Sixth defrost (6 December 2026, 09:38 to 09:41)

Seen with V50 running and photographed on the display at the same time. It confirms the pump candidates from the defrost of 4 December: `07D0` word 16 went to 80, word 17 to 5 (briefly, near the end), `0834` word 8 to 0, `0820` word 15 bit 2 came on, `0864` bit 4 was set (the building defrost lasted a few minutes longer), the `0870` counter went up by one and "since defrost" was reset. The pump candidates therefore stay candidates, but with a second observation. Display values photographed during these minutes (DRIFTDATA) differ from a quiet state, as expected.

## Seventh to ninth defrost (6 and 7 December 2026)

Three more defrosts in one night and evening with V50 running, all during heating (no hot water charging), read from the ESP log. All three show the same signature as the earlier heating defrosts: `0864` word 0 goes from `0000` to `0003` with word 1 = `0x0011` (bit 4), `082F` (`0820` word 15) bit 2 comes on, and the defrost counter (`0870` word 11) goes up by one.

| Defrost | `0864` word 0 = 3 | Length | `082F` bit 2 | Count (word 11) | Minutes between (word 12) |
|---|---|---|---|---|---|
| 7th | 18:09:55 to 18:14:58 | 5 min 3 s | 18:10:10 to 18:14:51 | 876 | 265 |
| 8th | 23:37:03 to 23:42:27 | 5 min 24 s | 23:36:56 to 23:42:21 | 877 | 227 |
| 9th | 05:13:50 to 05:19:18 | 5 min 28 s | 05:13:44 to 05:19:12 | 878 | 226 |

The lowest outdoor unit temperature (`0820` word 5) in the period was -2.1 °C at 18:53; the display value (`07D0` word 10) reached -1.

**Pump candidates (`07D0`).** The same pattern in all three, which agrees with the defrosts of 4 and 6 December:

| | Word 16 (condenser pump, candidate) | Word 17 (extra pump, candidate) |
|---|---|---|
| Before | 48 to 60 (heating) | 50 |
| Start | 80, within about 15 s of the start | 50 |
| End | 76, 76 and 74 just after the end, then down through about 55 to 63 to about 50 over 6 to 8 minutes | 7th and 8th: 10 about 6 s after the end. 9th: 5 about 14 s before the end, then 10 |
| Back to normal | about 50 | 50 again after 2.5 min (7th) and about 4.3 min (8th and 9th) |

So word 16 is 80 for the whole defrost, and word 17 drops to 5 or 10 around the end and returns to 50 after a few minutes. Both words stay candidates; this adds three observations to the pattern, not a proof.

## Tenth to seventeenth defrost (8 to 10 December 2026)

Eight more defrosts, read from the ESP log with V50b, V50c and V50d running (`0864` word 0 from `0000` to `0003` and back). All were during heating. The defrost counter (`0870` word 11) went from 878 to 886.

| Defrost | `0864` word 0 = 3 | Length | Count (word 11) | Minutes between (word 12) | Outdoor temperature `07E4` word 0 |
|---|---|---|---|---|---|
| 10th | 8 Dec 16:24:05 to 16:26:15 | 2 min 10 s | 879 | 1088 | 0 |
| 11th | 8 Dec 22:57:55 to 23:01:32 | 3 min 37 s | 880 | 245 | -4 |
| 12th | 9 Dec 03:19:16 to 03:24:19 | 5 min 3 s | 881 | 206 | -6 to -4 |
| 13th | 9 Dec 07:21:03 to 07:26:05 | 5 min 2 s | 882 | 226 | -5 to -3 |
| 14th | 9 Dec 11:22:12 to 11:26:54 | 4 min 42 s | 883 | 183 | -3 to -1 |
| 15th | 9 Dec 17:23:15 to 17:28:18 | 5 min 3 s | 884 | 216 | -2 to -1 |
| 16th | 10 Dec 00:44:46 to 00:48:40 | 3 min 54 s | 885 | 254 | 0 to 5 |
| 17th | 10 Dec 06:07:04 to 06:13:15 | 6 min 11 s | 886 | 227 | 0 to 1 |

- **Length varies more than before.** The earlier defrosts lasted 5 min 3 s to 5 min 28 s. These range from 2 min 10 s (the 10th) to 6 min 11 s (the 17th). Why is not known.
- **The 10th is unusual.** It was both the shortest and the one with by far the largest "minutes between" value (1088, the others 183 to 265). Word 12 is a copy of the running-time counter in word 13 (see above). What made it so large this time was not examined.
- **Lowest outdoor temperature.** `07E4` word 0 reached -6 (raw `FFFA`) during the 12th. Over the three days it was between -6 and +5 °C. The intervals in word 12 for the other seven are 183 to 254 minutes.

**Pump candidates (`07D0`).** Unchanged pattern in every defrost since 6 December:

- Word 16 was 80 in the samples taken during every one of the eight defrosts.
- Word 17 was 50 at the start in all eight. Near the end it dropped to 5 in the 13th and the 17th (as in the 9th).

Both words stay candidates. Which physical pump they belong to is still open (see [hardware.md](hardware.md)).
