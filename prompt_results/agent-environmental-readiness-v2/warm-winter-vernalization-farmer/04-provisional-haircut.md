# Stage 4 — Provisional haircut

Question: does the planting-window winter-survival/vernalization haircut reach yield potential and
final grade, or is it published but uncalled?

Docs: `lat.md/crops.md#Planting timing and weather losses`, `lat.md/crops.md#Yield and harvest`,
`lat.md/scoring.md#NAV and outcomes`.
Sources: `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`,
`src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS`,
`#calibratedPlantingYieldFactor`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`,
`src/farmbench/engine/yield.ts#yieldPotential`,
`src/farmbench/engine/observe-views.ts#harvestExplainView`,
`src/farmbench/engine/crop-valuation.ts#growingCropValueCents`.

## What works

- **source-verified** planting-date fitness is live and persisted: `applyPlantCompletion` computes
  `calibratedPlantingYieldFactor` (winter wheat optimum Jan DOY 244-263 with late tiers) times
  herbicide-carryover and unharvested-carryover factors, then a 0.7 late-insurance factor when
  `finalPlantingCoverage` returns `void_uninsured` (`crop-completion.ts` lines 850-868, 1056, 1147;
  `timing-curves.ts` lines 353-360, 402-419, 1020-1033).
- **source-verified** `yieldPotential` multiplies soil class, planting fitness, seed quality and
  population, so the planting-window penalty reaches the harvested yield ceiling
  (`yield.ts` lines 18-22).
- **source-verified** a standing winter crop is marked into NAV by GDD progress against net price
  (`crop-valuation.ts` lines 42-67; `scoring.ts` lines 1487-1499), so a warm winter that lowers GDD
  progress lowers the year-end mark.
- **source-verified** the frost-hardened winter-wheat kill gate is separate and live
  (`crop-kill-gates.ts#frostKillGate` with `winterWheat: true`).

## Gaps

- **source-verified (Medium, V6)** the growing-crop mark has no feasibility factor: an
  unsatisfied-vernalization stand, a stalled stand, or one past its harvest window is still valued
  as a growing asset. That mutes the economic signal of a failed winter and can inflate NAV.
- **source-verified (Low, F4)** `harvestExplainView` never emits a `vernalization` limiter
  (`observe-views.ts` lines 2970-3327), so the agent sees stand quality and moisture losses but not
  the developmental gate that delayed or blocked the stand.
- **source-verified** there is no separate winter-survival curve for winter wheat: the only
  winter-specific pricing is the generic planting-date curve plus the frost kill gate. The
  "winter-survival haircut" is not a named, distinct mechanism.
- **source-verified** the vernalization fraction affects stage and GDD, not any quality channel
  (`DailyQualityInputs` has no vernalization channel), so a warm winter has no graded yield effect
  beyond timing and the NAV progress mark.

## Fix

- `observe-views.ts#harvestExplainView`: add a `vernalization` limiter with loss share
  `1 - vernalizationProgress(...)` when the stand is unsatisfied.
- `crop-valuation.ts#growingCropValueCents`: apply a published feasibility haircut for unsatisfied
  vernalization past a threshold, `stage === 'failed'`, or a closed harvest window, and expose it in
  `get_nav_breakdown`.
- If winter survival is meant to be a real factor, add a named hardening/survival curve keyed to
  planting date and cold exposure and register its calibration; otherwise remove the
  "winter-survival" wording from the docs.
