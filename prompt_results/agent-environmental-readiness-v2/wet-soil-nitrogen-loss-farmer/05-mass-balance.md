# Stage 5 - Mass-balance reconciliation

## What works (source-verified)

- `src/farmbench/engine/soil.ts#nutrientMassBalance` (~1015-1079) has two
  forms: a structured `(before, after, flux)` returning per-nutrient
  balances, and a numeric overload returning a single N residual. It
  validates both pools and every flux amount.
- `assertNutrientMassBalance(soil, updatedSoil, nutrientFlux)` is called
  inside `updateSoilWithFlux` after the loss and mineralization writes
  (`soil.ts` ~658), so an unbalanced water/N tick throws instead of silently
  drifting.
- `nitrogenProcessLedger` records mineralization, denitrification and
  leaching per tick key (`postNitrogenProcessFlux` ~1113-1126), and
  `get_nitrogen_balance` publishes the totals plus `processEvents`. The field
  observation publishes the per-tick `nitrogenProcessFlux` and `leachingKgHa`
  (`observe-views.ts` ~3658-3695).
- The N invariant `nitrogenKgHa = nitrate + ammonium` is validated on every
  pool write (`validateNutrientPools`, ~1148-1170), and `applyNutrientFlux`
  preserves it when losses are split across nitrate and ammonium
  (~797-807).

## Gaps for an agent

- The assertion proves the *booked* flux balances; it cannot detect that the
  booked rate itself is mis-calibrated (onset drift F4, nitrification gap F3,
  drainage-threshold inversion F2). A passing mass balance is not a
  calibration proof.
- `processEvents` and the `season*` totals accumulate across years and are
  never reset (`emptyNitrogenProcessLedger` has no caller outside its
  definition), so the labelled "season" figures are run-to-date. (F12)
- The balance readout has no applied-N or crop-uptake totals, so the agent
  cannot reconcile "applied minus uptake minus losses against the pool" in one
  read without summing work orders and the stand's uptake itself. (F12/F11)

## Verdict

**Functional**: conservation is enforced at the write boundary. It validates
bookkeeping, not rates or time basis, and the season view is mislabeled.
