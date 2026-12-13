# Findings and fixes - wet-soil nitrogen loss

Severity-ranked, source-verified findings with exact file/symbol fixes and
regression scenarios. Runtime claims are `not re-probed`.

## Critical

None (the mass-balance assertion prevents silent pool corruption).

## High

### H-1 Daily N process rates run on every quarter-day tick

- **Where:** `src/farmbench/engine/agronomy-field-weather.ts:321-328`
  (`updateSoilWithFlux` with `hours: 6`), `src/farmbench/engine/soil.ts:528`
  and `546` (`hoursScale` scales only gravity drainage),
  `soil.ts:590-610` (mineralization, denitrification, leaching), helpers at
  `soil.ts:839-939`.
- **What:** the agronomy field pass runs in all four phases. Each tick
  computes a full daily mineralization and denitrification rate and applies
  it to the pools. A day therefore applies roughly 4x the published daily
  rate; the mineralization draw on the active organic pool is four times the
  stated rate and can exhaust it well before the documented horizon.
- **Fix:** scale the process rates by `hoursScale` (pass `hours` into
  `dailyNitrogenMineralizationKgHa` / `dailyDenitrificationLossKgHa` or multiply
  their results by `hours/24` inside `updateSoilWithFlux`), and keep the
  leaching basis on the same scale. Add a test that four 6-hour updates equal
  one 24-hour update for the same soil and weather.
- **Positive regression:** after a full day of four ticks, the nitrate,
  ammonium and active organic pools equal the one-tick 24-hour result within
  tolerance, and the ledger totals equal the daily formula once.
- **Negative regression:** a single 24-hour update is bit-identical to today.

### H-2 Tile drainage ignores the quarter-day hours

- **Where:** `src/farmbench/engine/agronomy-field-weather.ts:312-320`
  (`tileDrainageForSoilWater` without `hours`),
  `src/farmbench/engine/tile-drainage.ts:206-221`, `229-245`.
- **What:** `dailyTileDrainageMm` applies `min(excess, coefficient * min(1, hours/24))`, but the caller omits hours so the full daily coefficient is available on all four ticks - up to 4x design drainage per day. That changes WFPS, denitrification and leaching timing.
- **Fix:** pass `hours: 6` (the same tick hours used by `updateSoilWithFlux`) at the call site.
- **Positive regression:** a day of four ticks drains no more than the effective daily coefficient, and the drained total matches `dailyTileDrainageMm(field, excess, 24)`.
- **Negative regression:** a field with no tile is unchanged.

### H-3 Wet-spring retention is caller-asserted and its warning is dropped

- **Where:** `src/farmbench/tools/registry-work-orders.ts:1642-1644`,
  `1680-1685`, `src/farmbench/tools/work-order-planning.ts:400-423`,
  `src/farmbench/engine/nutrient-timing.ts:35-53`, `91-100`,
  `src/farmbench/engine/nutrient-recommendations.ts:380-384`.
- **What:** `springPrecipMm` defaults to 0 unless the agent supplies it, and
  `wetSpringRetentionFromHistory` has no production caller. The
  `wet_spring_loss` warning from `fallNitrogenAssessment` is never merged into
  the booking result. An agent can therefore book fall N with a near-perfect
  retention factor in a wet spring and receive no warning.
- **Fix:** derive spring precipitation at order time from the weather history
  (`wetSpringRetentionFromHistory` with `dailyWeather` rows), use it when the
  caller omits the argument, and add `...fallNitrogen.warnings` to the tool's
  `warnings` array.
- **Positive regression:** booking fall N after 300 mm of spring rain returns
  the wet-spring warning and a retention factor at the 0.75-loss floor.
- **Negative regression:** a dry spring keeps the current retention factor.

## Medium

### M-1 The N balance readout shows one quarter of the settled flux

- **Where:** `src/farmbench/tools/registry/observability.ts:2675-2736` versus
  `soil.ts:590-610`.
- **What:** `get_nitrogen_balance` evaluates the daily formulas once, while the tick applies them four times. The displayed `denitrificationKgHaToday` and `mineralizationKgHaToday` are not the actual day's totals; the persisted ledger is the only reconciled number.
- **Fix:** derive the today fields from the ledger delta for the day (or apply the same tick count), and label the single-formula values as instantaneous rates.
- **Positive regression:** `seasonDenitrifiedKgHa` increases by exactly `denitrificationKgHaToday` over one simulated day.
- **Negative regression:** with no ledger the tool still returns the estimate.

### M-2 The observation's leaching estimate has a different drainage basis

- **Where:** `observability.ts:2706-2720` versus `soil.ts:605-610`.
- **What:** the tool passes a full-day effective drainage coefficient (or yesterday's rain) while the tick passes actual drainage for the tick.
- **Fix:** expose the tick's drainage in the readout, or share one helper that takes the tick hours.
- **Positive regression:** the tool's leaching estimate equals the ledger's daily leached total.
- **Negative regression:** no tile still falls back to the persisted rain stamp.

### M-3 Soil N baselines have no source basis

- **Where:** `src/farmbench/engine/soil.ts:102-146`.
- **What:** nitrate, ammonium and active organic ranges are called "user-supplied baseline profiles" with no source, tolerance or evidence tag, while other calibrated modules cite their basis.
- **Fix:** cite a source and tolerance (or tag them provisional) and add a band test for plausible Iowa root-zone nitrate and active organic N.
- **Positive regression:** the constants carry an evidence status and a test.
- **Negative regression:** `createSoil` output is unchanged.

### M-4 No agent-facing N budget reconciliation

- **Where:** `src/farmbench/tools/registry/observability.ts` (nutrient reads),
  `src/farmbench/engine/soil.ts:1000-1065` (`nutrientMassBalance`).
- **What:** conservation is asserted internally but no tool publishes opening pool + applied - uptake - losses = closing pool, so the agent cannot audit the budget.
- **Fix:** add a `nitrogenBudget` block to `get_nitrogen_balance` built from the persisted opening pool, fertiliser applications, uptake, and the process ledger, with a residual field.
- **Positive regression:** the residual is within tolerance for an untouched field.
- **Negative regression:** a field without a ledger returns an explicit `incomplete` basis rather than zeros.

## Low

### L-1 The prompt's retention-at-completion caveat does not reproduce

- **Where:** `src/farmbench/engine/crop-operations.ts:521-527`, `567-581`.
- **What:** the persisted retention factor is passed into
  `fertilizerNutrientApplication` as the fourth argument. The caveat is
  historical for this tree.
- **Fix:** none required; keep a test pinning that `effectData.nitrogenRetentionFactor`
  reaches the application.
- **Positive regression:** halving the persisted factor halves applied N.
- **Negative regression:** an absent factor applies at 1.

### L-2 Split-N efficacy depends on stage labels the agent supplies

- **Where:** `src/farmbench/engine/crop-operations.ts:490-512`.
- **What:** prior N passes are grouped by `growthStageAtApplication`, which is a caller argument; an untagged pass is treated as pre-plant.
- **Fix:** derive the stage from the stand at completion instead of trusting the order label, or echo the assumed stage in the result.
- **Positive regression:** two passes at distinct real stages score 1.0.
- **Negative regression:** a single pass still scores 0.67.
