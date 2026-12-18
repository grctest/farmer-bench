# Stage 2 — Pressure and infection model

**Verdict: Fully functional.** The wetness/canopy/inoculum model is seeded, bounded
and consumed by both the live daily quality path and the persisted harvest pressure.

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | All four math helpers are exported from `pests.ts` and re-exported through `public/engine.ts`. |
| R | pass | `cropWeatherStress` reaches them from the agronomy tick; no caller-forged weather reaches settlement. |
| X | pass | `runTick` runs agronomy (slot 31) every phase with seeded `localWeather`. |
| F | pass | Bounded 0–1 pressure changes `fieldPestQuality` and persisted `stand.infectionPressure`. |
| O | pass | Leaf wetness and pressure are published in `get_field_status` and the field observation. |
| S | pass | Pressure survives the tick via `withStandTelemetry`; invariants bound resistance/chemical state. |
| P | not re-probed | Determinism is source-derivable (seed-keyed weather/hash); no fixed-seed probe run. |

## Evidence matrix

| Layer | Exact source symbol | Evidence class | Note |
|-------|---------------------|----------------|------|
| Degree-days | `pests.ts#pestDegreeDaysForDay` 850–872 | source-verified | Clamps tMin/tMax to `[base,upper]`, returns `max(0, mean−base)`; finite/range guards throw. |
| Leaf wetness | `pests.ts#leafWetnessHours` 878–903 | source-verified | `rain = min(24, precip×2.5)`, `dew = min(10, max(0,12−tMin)/100×humidity×1.5)`, `max(rain,dew)` clamped 0–24. |
| Infection | `pests.ts#diseaseInfectionPressure` 970–1003 | source-verified | `thermal × wetness × canopy × (0.6+0.4×inoculum)`, default wet threshold 12; white_mould supplies 16. |
| Weather growth | `pests.ts#pestWeatherGrowthFactor` 933–964 | source-verified | Disease branch folds daily wetness through profile threshold; cap 2. |
| Live driver | `crop-zones.ts#cropWeatherStress` 1848–1958 | source-verified | Selects disease profile by `profileForCropState`; `CANOPY_SUSCEPTIBILITY_BY_STAGE` 1836–1844; `recentFungicide ? 0.3 : 1`. |
| Persistence | `crop-zones.ts#withStandTelemetry` 1803–1814; `agronomy.ts` 1960–1995, 2081 | source-verified | Writes `infectionPressure`/`leafWetnessHours` onto `cropStand`. |
| Invariants | `state/invariants.ts#assertStateInvariants` 127 | source-verified | Full hub after each tick via `tick.ts#runTick` 116–118. |

## Complete trace

- **Exposed/schema:** `pests.ts` exports `pestDegreeDaysForDay(base, upper, tMin, tMax)`,
  `leafWetnessHours({precipMm,tMinC,tMaxC,humidityPct?})` and
  `diseaseInfectionPressure({profile,degreeDays,leafWetnessHours,canopySusceptibility?,inoculum?})`.
- **Reachable/executed:** `agronomy.ts#createAgronomySystem` calls `cropWeatherStress`
  at 1612 with `localWeather = weatherForField/fieldWeather` derived from the seeded
  `weather` stream; `drought` zeroes rain. `cropWeatherStress` calls
  `leafWetnessHours` (1906) and `diseaseInfectionPressure` (1934) with
  `degreeDays = stand.gddAccrued`, stage canopy share, and inoculum from
  same-crop field history (`fieldHistory.filter(cropId===stand.cropId).length/3`, capped 1).
- **Effective:** for a soybean stand in `flowering`, `profileForCropState` selects
  `white_mould`; its 16 h wetness threshold is used by `diseaseInfectionPressure` via
  `wetThreshold = profile.leafWetnessThresholdHours ?? 12` (992). A dry canopy gives
  near-zero pressure; a ≥16 h wet day at full GDD and canopy 1, no inoculum, yields
  `1 × 1 × 1 × 0.6 = 0.6`, bounded at 1. The value is multiplied by 0.3 when a recent
  fungicide is detected (1946) — see WM-01 in stage 4/6.
- **Observable:** `agronomy.ts` telemetry (1980–1982) publishes pressure/wetness to
  field reads; `field-work-advisory.ts#pestEpidemiologyAdvice` publishes today and
  next-day pressure (advisory).
- **Settled/durable:** `withStandTelemetry` persists the pressure; `runTick` runs
  agronomy before livestock/finance/scoring/observation in fixed order (`tick.ts:26–43`).
- **Repeatable (static):** all inputs are seed/day/field addressed; no live RNG outside
  the published streams. No runtime confirmation claimed.

## Findings

- No new finding for the math itself; the formulas match the prompt exactly.
- **WM-04 (Low)** applies to the advisory degree-day band that wraps this model
  (see stage 3). **WM-01 (High)** concerns the post-model 0.3 treatment multiplier
  (stages 4 and 6), not the infection math.

## Resolved since prior audit

The prior verdict that `pestDegreeDaysForDay`, `leafWetnessHours` and
`diseaseInfectionPressure` feed a live path is confirmed; `diseaseInfectionPressure`
is consumed in `crop-zones.ts` **and** via `pestDegreeDayPressure` in advisory reads.

**Evidence class:** **source-verified** throughout; arithmetic bounds derived from
source, not executed.
