# 2. Pressure

## Scope

Does `potatoBlightPressure` derive pressure from seeded mild wet days and rotation
memory?

## Design intent (source-verified)

- `src/farmbench/engine/crop-quality.ts#potatoBlightPressure` (line 87) takes
  `tMinC`, `tMaxC`, `precipMm`, `stage` and optional `priorPotatoSeasons`.
  Temperature is a 10–30 °C envelope (1.0 in 15–25 °C), moisture is
  `min(1, precipMm / 4)`, canopy scales by stage (flowering 1.0, grain fill 0.9,
  mature 0.45, planted 0), and rotation adds up to `0.25` (0.08 per prior season).
- The multiplier `potatoBlightQuality(pressure) = clamp(1 - 0.6 * pressure, 0.4, 1)`
  (line 131) is applied to the daily quality product at `agronomy.ts:1793`
  (whole-field) and `agronomy.ts:2288-2295` (zoned).
- `lat.md/weather.md#Daily weather` — the daily record is seeded by `dailyWeather`
  and feeds `fieldWeather`.
- `lat.md/precision-agronomy.md#Pest pressure` — pest/disease models combine degree
  days and leaf wetness; `potato_late_blight` is a real `PEST_PROFILES` entry
  (`pests.ts:427`) with `potato` as its host.

## Runtime verification (seed 1)

`probes/probe-orientation-pressure.seed1.ts` / `.out`:

| Check | Result |
|---|---|
| Mild wet days at flowering (pressure ≥ 0.5) | 40 of 365 (56 ≥ 0.2) |
| Peak day 64 (`tMin 9.4`, `tMax 21.3`, `24.6 mm`) | 0.75 with 0 prior potato seasons |
| Same day with 3 prior potato seasons | **0.99** (rotation term +0.25, clamped) |
| Stage canopy (same day) | planted 0 → emergence 0.15 → vegetative 0.4875 → flowering 0.75 → grain fill 0.675 → mature 0.3375 |
| Whole-field Night persist (2 prior potato seasons, day 64) | `field.cropQuality.blightPressure = 0.8875`, `settledPestProfileId = potato_late_blight` |
| Zoned default `F-001` Night pass | `zoneBlight` feeds only that tick's `pestQuality`; **no persisted `cropQuality`** (null) |

Note that the persisted whole-field value (0.8875) differs slightly from the pure
daily value (0.91 with 2 prior seasons) because the Night pass uses the field-local
weather, not the regional `dailyWeather` point.

## What works

- `potatoBlightPressure` is genuine weather + canopy + rotation memory, reaches
  0.75–0.99 on seed 1, and is not a constant or a dead helper.
- Both the whole-field and the zoned agronomy paths call it every Night, and the
  `potatoBlightQuality` penalty is folded into the stand's daily quality (so a blight
  year really does reduce yield and grade through `cumulativeQuality`).
- The persisted `settledPestProfileId` on a whole-field potato stand is
  `potato_late_blight`.

## What is broken (for an AI agent)

1. **Pressure is never persisted on the zoned path** (`agronomy.ts:2288-2351`):
   `zoneBlight` is consumed only by `pestQuality` for that single tick. The agent
   cannot observe the accumulated weather pressure, and the harvest fallback reads
   `1 - cumulativeQuality` instead (`crop-quality.ts:1011-1013`), which conflates
   blight with every other quality stress.
2. **Rotation memory on the zoned path reads `zone.priorCropHistory`**, not
   `field.fieldHistory` (`agronomy.ts:2294-2296`). Both are kept, but the field-level
   `fieldHistory` shown by `get_field_status` and the zone history that actually
   feeds pressure can diverge until the zone records are written.
3. **The pressure model is purely one-day weather.** There is no multi-day
   "wet-canopy days" accumulator: a single 24 mm day is capped at moisture 1 and
   forgotten the next day. The prompt's `mild wet canopy days` lens is therefore a
   per-day average, not a wet-spell build-up.

## Fix

- In the zoned agronomy branch, write the computed `zoneBlight` back onto the zone
  or field (`field.cropQuality.blightPressure = max(existing, zoneBlight)`) so the
  readout and harvest read the same pressure.
- Prefer `field.fieldHistory` (or a merged field+zone history) for
  `priorPotatoSeasons` so the rotation term matches the history the agent is shown.
- If a multi-day wet-canopy build-up is intended, add a persisted rolling exposure
  (e.g. 5-day leaf-wetness hours) into `potatoBlightPressure` rather than only the
  current day's precipitation.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: **helper works; persistence broken on the default zoned field**
