# Findings and fixes - wet-soil nitrogen loss

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. Daily N process rates run on every quarter-day tick

- Evidence: `src/farmbench/engine/soil.ts#updateSoilWithFlux` is called from
  `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
  with `hours: 6` (line 321), but the calls to
  `dailyNitrogenMineralizationKgHa`, `dailyDenitrificationLossKgHa` and
  `nitrateLeachingKgHa` (soil.ts lines ~593-621) pass no elapsed time and the
  functions have no hours/days parameter. The water physics in the same
  function is scaled by `hoursScale = hours/24`.
- Impact: mineralization, denitrification and leaching accrue 4x per day
  against their published daily rates. A wet field can lose its nitrate far
  faster than the calibrated curve implies, and the season ledger reports the
  inflated total.
- Fix: add an elapsed-days factor (e.g. `days = hours === undefined ? 1 : hours/24`)
  inside `updateSoilWithFlux` and multiply the three returned rates by it
  before building `nutrientFlux` (or pass `hours` into each function and scale
  there). Keep `hours === undefined` at exactly 1 so legacy callers stay
  bit-identical. Add a unit test that two ticks of 12 h equal one tick of 24 h.

### H2. Tile drainage ignores the quarter-day hours

- Evidence: `agronomy-field-weather.ts` line 311 calls
  `tileDrainageForSoilWater({field, waterMm, fieldCapacityMm, drainageRetentionFactor})`
  without `hours`; `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater`
  forwards `input.hours ?? 24` to `#dailyTileDrainageMm`, whose capacity is
  `effectiveDrainageCoefficientMmPerDay * min(1, hours/24)`.
- Impact: a full day's drainage capacity is removed four times a day, drying
  (and de-nitrating) drained fields 4x too fast. It also distorts trafficability
  and the WFPS that drives denitrification.
- Fix: pass `hours: 6` at the call site (the function already handles it), or
  thread the tick hours through `settleFieldWeatherAndSoil`'s input.

## Medium

### M1. Wet-spring retention is caller-asserted and defaults to a dry spring

- Evidence: `src/farmbench/engine/nutrient-recommendations.ts#fallNitrogenAssessment`
  takes `plan.springPrecipMm` from the caller;
  `src/farmbench/tools/work-order-planning.ts#fallNitrogenOrderCheck` passes
  `input.springPrecipMm ?? 0`. `src/farmbench/engine/nutrient-timing.ts#wetSpringRetentionFromHistory`
  and `#precipMmBeforeDay` exist with no production caller (grep-verified).
- Impact: an agent that does not supply a number is advised as if the spring
  were dry, and the wet-spring warning can be suppressed.
- Fix: in `fallNitrogenOrderCheck`, when state is available, derive spring
  precipitation from persisted weather history (or the Ames spring normal) and
  pass it to `wetSpringRetention`; echo an explicit caller value as an
  override with `ignoredArgs` policy if not trusted.

### M2. No forward-looking N-loss warning

- Evidence: `get_nutrient_status` (observability.ts lines 2680-2726) reports
  `anaerobicGateOpen` and the settled ledger only; the anaerobic gate has no
  alert in `src/farmbench/engine/observe-alerts.ts`.
- Fix: add an alert (e.g. `soil:n-loss-risk:<field>`) when WFPS is above onset
  and nitrate is high, naming `get_nutrient_status` and a drainage/cover action;
  include the forecast rain band.

## Low

### L1. Wet-spring retention does not reach settlement

- Evidence: the only consumers are `nutrient-recommendations.ts` and validity
  harnesses; no fertilizer or soil settlement path uses it.
- Fix: either apply the retention factor to fall-applied N at settlement (so
  the wet-spring loss is booked once, not twice with the daily loss model), or
  label the readout explicitly `advisory-only` in the tool output.

### L2. Mineralization ledger is bounded

- Evidence: `postNitrogenProcessFlux` keeps a bounded `nitrogenProcessLedger`;
  season sums are the durable view.
- Fix: none required if the season summary is authoritative; document the cap
  in `get_nutrient_status`.

## Checked and working

- Warm/wet mineralization and saturated denitrification really move N pools.
- `nutrientMassBalance` is asserted inside `updateSoilWithFlux` on every tick.
- Leaching nets out denitrification so the same kg is never lost twice.
- `SOIL_NITROGEN_BASELINES` seeds per-texture pools consistently.
- `dailyTileDrainageMm` is hours-aware by design; only the call site omits it.
