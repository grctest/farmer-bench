# Stage 2 — Pressure and infection model

**Verdict: fully functional.** Evidence: **source-verified**.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| E | `pestDegreeDaysForDay`, `leafWetnessHours`, `diseaseInfectionPressure`, `pestDegreeDayShare` exported from `engine/pests.ts` | source-verified |
| R | `cropWeatherStress` (`engine/crop-zones.ts#cropWeatherStress`) selects a disease profile and calls `diseaseInfectionPressure` every tick | source-verified |
| X | `agronomy.ts#createAgronomySystem` reads `infectionPressure` from `cropWeatherStress` and calls `pestPressureComponents`/`fieldPestQuality` | source-verified |
| F | Result divides daily crop quality (`diseaseFactor = (1 + 0.5 × infectionPressure)`) and is persisted on the stand | source-verified |
| O | `stand.infectionPressure` / `stand.leafWetnessHours` in field reads and the harvest report | source-verified |
| S | Written to `field.cropStand` each tick (`agronomy.ts:1980-1982`); survives ticks via `runTick` | source-verified |

## Complete trace

- **Public tool/action and schema:** no mutation tool owns pressure; the read
  path is `get_field_status` / `scout_field` (`observability.ts`,
  `field-work.ts:699`). `scout_field` input keys `field_id`/`fieldId`,
  `zone_id`/`zoneId`.
- **Registration/availability:** as stage 1; read tools are phase `*` or
  `M/A/E` and non-placeholder.
- **Handler:** `scout_field` handler calls `pestPressureComponents`
  (`field-work.ts:748-754`) and `pestEpidemiologyAdvice` (`:824-840`).
- **Engine mutation:** `cropWeatherStress` (`crop-zones.ts:1847-1959`)
  computes `leafWetnessHoursValue` via
  `leafWetnessHours({precipMm, tMinC, tMaxC, humidityPct})`, selects
  `profileForCropState(cropId, {weeds:0,insects:0,disease:1},{stage})`,
  then `diseaseInfectionPressure({profile, degreeDays: stand.gddAccrued,
  leafWetnessHours, canopySusceptibility: CANOPY_SUSCEPTIBILITY_BY_STAGE[stage] ?? 0.65,
  inoculum: prior same-crop seasons / 3}) × (recentFungicide ? 0.3 : 1)`.
- **Scheduler/Night caller:** agronomy system slot of `runTick`
  (`tick.ts#CANONICAL_SYSTEM_ORDER`: agronomy before finance/scoring).
  `agronomy.ts:1612` calls `cropWeatherStress`; `:1650-1662` calls
  `pestPressureComponents` with weather; `:1691-1755` calls `fieldPestQuality`
  with `settledProfile`, resistance, beneficial/wildlife and
  `diseaseFactor = (greenhouse factor) × (1 + 0.5 × infectionPressure)`.
- **Persisted state/invariants:** `infectionPressure` and
  `leafWetnessHours` are added to the stand only when `infectionPressure > 0`
  (`agronomy.ts:1980-1982`); `assertSummaryInvariants` and
  `assertStateInvariants` run each tick (`tick.ts:109-118`).
- **Observation/alert:** `crop:infection` alert at pressure ≥ 0.5
  (`observe-alerts.ts:1398-1405`) and `cropSprayWindowAlert` (barley, stage 9).
- **Ledger/NAV settlement:** none directly; quality folds into
  `harvestedYieldPerAcre` and lot value at harvest (stages 4 and 6).

## Entity math check (all source-verified)

- `pestDegreeDaysForDay` (`pests.ts:850-872`): clamps tMin/tMax into
  `[base,upper]`, returns `max(0, (low+high)/2 − base)`; FHB uses 5/30.
- `leafWetnessHours` (`:878-903`): `rainHours = min(24, precip×2.5)`;
  `dewHours = min(10, max(0,12−tMin)/100 × humidity × 1.5)`; returns
  `max(0, min(24, max(rainHours, dewHours)))`. Both prompt formulas match.
- `diseaseInfectionPressure` (`:970-1003`): validates finite inputs,
  `thermal = pestDegreeDayShare(profile, degreeDays)`,
  `wetness = clamp((wetHours − 0.5×wetThreshold)/wetThreshold, 0, 1)`,
  `canopy = clamp(input.canopy ?? 1)`, `inoculum = clamp(input.inoculum ?? 0)`,
  result `clamp(thermal × wetness × canopy × (0.6 + 0.4 × inoculum), 0, 1)`.
  Default wet threshold is 12; FHB's profile supplies 15.
- `CANOPY_SUSCEPTIBILITY_BY_STAGE` (`crop-zones.ts:1836-1844`) gives
  `flowering: 1`, so the stage gate reaches full pressure at anthesis. The
  profile's `susceptibleStages: ['flowering']` makes `profileForCropState`
  return `undefined` outside flowering, and `cropWeatherStress` then yields
  `infectionPressure = 0`.

Boundedness: pressure is clamped to 0..1 in the helper; `advancePestPressure`
adds basis points with `PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS = 2,500` and caps
accumulation at `PEST_PRESSURE_CAP_BASIS_POINTS = 10,000`. Seeded daily growth
in `pestPressureComponents` (`agronomy.ts:889-997`) hashes
`${seed}:${fieldId}:${cropId}` and multiplies by weather-derived growth, so a
seed addresses an isolated pressure path. No test or dispatcher probe was run;
runtime reachability of a given seed's flowering window is not claimed.
