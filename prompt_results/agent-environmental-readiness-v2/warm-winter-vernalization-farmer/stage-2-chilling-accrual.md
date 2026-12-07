# Stage 2 - Chilling accrual

Question: does `chillingHoursSincePlanting` accrue only in the documented cold band, so a warm winter leaves the stand short even when calendar GDD looks normal?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Cold band defined | Yes, soil < 7 C | `src/farmbench/engine/agronomy.ts:1074,1115` | source-verified |
| Cold hours accrue at full rate | Yes, 24 h/day when cold | `src/farmbench/engine/agronomy.ts:1115-1116` | source-verified |
| Warm hours accrue nothing | **No: 15% credit** | `src/farmbench/engine/agronomy.ts:1115` | source-verified |
| Accrual is accumulated per day | **No** in the fallback: `elapsedDays * 24 * currentRate` uses the **current** soil temperature for all past days | `src/farmbench/engine/agronomy.ts:1114-1116` | source-verified |
| Night counter is cumulative | Yes, delta added once per Night | `src/farmbench/engine/phenology.ts:664-670,696-698`; `src/farmbench/engine/agronomy.ts:1996-2003` | source-verified |
| Night delta rate | 24 x (cold ? 1 : 0.15) | `src/farmbench/engine/agronomy.ts:1999-2001` | source-verified |
| A fully warm winter can satisfy 600 h | Yes: 600 / (24 x 0.15) = ~167 nights | arithmetic | source-verified (arithmetic) |
| Multi-year stands | Not representable in the fallback (modulo 365 elapsed days) | `src/farmbench/engine/agronomy.ts:1114` | source-verified |
| Per-cell temperature | Not used; field soil temperature only | `src/farmbench/engine/agronomy.ts:1329` | source-verified |

## Per-stage trace

- **Tool / schema:** automatic; no tool.
- **Registration / availability:** agronomy system (`src/farmbench/engine/systems.ts`).
- **Handler:** `quarterlyCropGdd` (`agronomy.ts:1126-1181`) and the Night delta at `agronomy.ts:1996-2003`.
- **Engine mutation:** `vernalizationHours` on the stand (`phenology.ts:664-670`).
- **Scheduler / Night caller:** agronomy Night tick.
- **Persisted state / invariants:** non-negative delta enforced (`phenology.ts:641-644`).
- **Observation / alert:** progress/shortfall readouts (stage 1).
- **Ledger / NAV:** none.
- **Source symbol:** `chillingHoursSincePlanting` (`agronomy.ts:1096`), `CHILLING_SOIL_TEMP_C` (`agronomy.ts:1074`).
- **Evidence class:** source-verified; runtime not re-probed.

## What works

The Night counter is genuinely cumulative and irreversible: once credited it is never removed, and warm spring nights cannot de-gate the stand. Cold nights earn the full 24 hours.

## What is broken or missing

1. **Warm hours still count.** The 0.15 floor is applied to every hour above 7 C, so a completely warm winter still accumulates 3.6 h/night and crosses 600 hours after about 167 nights. The lens's failure case (a warm winter that never vernalizes) is therefore almost unreachable for a normal winter-crop season.
2. **The fallback is not an accumulation.** It multiplies elapsed days by the *current* soil temperature's rate, so a single cold reading at query time retroactively credits every past warm day, and a warm reading at query time retroactively removes cold credit.
3. **No year index.** The modulo-365 elapsed-day computation cannot express a stand that winters across a year boundary correctly, and no per-cell temperature is consulted in spatial mode.

## Fixes

- Accrue chill per night from that night's soil temperature with a cold-band curve that returns 0 above a published ceiling (or a much smaller partial band), and remove the 0.15 floor from the fallback.
- Make the fallback state-based (planting stamp + year index) rather than a modulo-day difference.
- Use the zone/cell soil temperature when spatial realism is enabled.
