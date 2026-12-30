# 06 — Rainfast

**Question:** is `rainfastMet` a real gate, and does post-spray rain revoke efficacy and
force rework?

## What works

- `rainfastMet(hoursSinceRain, requiredHours)` (`src/farmbench/engine/application-constraints.ts:292`)
  is a real comparator: probe `rainfastMet(0, 6) === false`, `rainfastMet(6, 6) === true`,
  `rainfastMet(12, 4) === true`.
- `checkApplicationLabel` (`application-constraints.ts:538`) refuses with reason `RAINFAST`
  when `hoursSinceRain < label.rainfastHours` (line 557), and strict label policy turns
  that into a hard `LABEL_VIOLATION`. Probe on seed 1 day 175 (3.7 mm rain) with a complete
  ticket and `strict: true` → `LABEL_VIOLATION` with blocks `DRIFT_OFF_TARGET` and
  `RAINFAST`. The same complete ticket on dry day 111 is queued (`QUEUED`, no block).
- Same-day post-spray rain reaches efficacy: `sprayRainWashoffFactor`
  (`src/farmbench/engine/crop-interventions.ts:304`) draws the hours-after-spray uniformly
  on `0..24` and returns up to `SPRAY_WASHOFF_MAX_PCT` 0.35 when `rainfastHours` covers the
  draw. Probe values: dry day 0; rainy day 131 0.014; rainy day 212 0.065.
  `sprayCoverageEfficacy` applies it (`crop-interventions.ts:235-255`; called at
  `crop-operations.ts:1107-1124`), so rain reduces the efficacy factor and (below 0.85)
  bumps weed seedbank and resistance.
- The time window is aligned to the label: `crop-operations.ts:1109` passes
  `label?.rainfastHours ?? 6`.

## What is broken or missing for an AI agent

1. **Post-spray rain is only checked on the application day.** `sprayRainWashoffFactor` is
   called with `day: completedClock.day` (`crop-operations.ts:1109-1114`), and its weather
   read is `fieldWeather(dailyWeather(seed, day), ...)` for that single day. Rain on day
   D+1..D+`rainfastHours` is never sampled, so an agent's "rainfast interval" monitoring
   has no effect after the pass completes. (The prompt's note that "no post-spray washoff is
   wired" is outdated: same-day washoff *is* wired; the gap is the following days.)

2. **Rainfast does not force rework.** There is no rework work order, no violation, and no
   `RAINFAST` compliance record when same-day rain reduces efficacy — only the efficacy
   multiplier and the `< 0.85` seedbank/resistance bump. A pass that is washed off is
   economically degraded but never "failed" in the job loop. `spray_rainfast` is a priced
   violation kind (`compliance.ts:847,875`) that this path never records.

3. **The booking-hour heuristic is binary.** Both label-check call sites compute
   `hoursSinceRain = weather.precipMm > 0 ? 0 : 48`
   (`src/farmbench/tools/work-order-label-checks.ts:140,393`). Any measurable rain on the
   application day makes "0 dry hours", and any dry day reports 48 — so a label with a 2-6 h
   rainfast interval cannot distinguish "rained 2 h ago" from "rained 20 h ago". The
   observation's label preview also hardcodes `hoursSinceRain: 24`
   (`src/farmbench/engine/observe.ts:573`), so the preview can disagree with the gate.

4. **No rainfast surface in the observation.** `sprayStop` publishes work-window, drift band
   and forecast, but not the crop's `rainfastHours` or last-rain age, so an agent has to
   combine `get_crop_protection_label` and weather manually.

## Fix

- In `crop-operations.ts#applySprayWorkOrderCore`, evaluate washoff over the full rainfast
  window: sum/scan the days `completedClock.day + 1 .. +ceil(rainfastHours/24)` (weather
  history is deterministic by seed) and apply the washoff factor to the efficacy; also
  stamp a `spray_rainfast` violation/rework when the label requires it.
- Replace the `0/48` heuristic in `work-order-label-checks.ts` with a days-since-rain scan
  over `dailyWeather(seed, day .. day-3)` (or an hourly rain field) so the gate reflects the
  actual interval; return the derived dry hours in the label-check data for the agent.
- Publish `rainfastHours` and `hoursSinceRain` on `field.sprayStop` in `observe-views.ts`.
- Add engine tests for next-day rain inside the window and for the dry-hours derivation.

## Evidence

- `probes/probe-rainfast.seed1.ts` / `.out` (`runtime-probed`).
- `source-verified`: `application-constraints.ts:292-300,538-560`,
  `crop-interventions.ts:235-335`, `crop-operations.ts:1107-1124`,
  `work-order-label-checks.ts:140,393`, `observe.ts:573`, `compliance.ts:847,875`.
