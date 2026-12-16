# Stage 5 - Mass-balance reconciliation

## What works (source-verified)

- `src/farmbench/engine/soil.ts#nutrientMassBalance` has two forms: a structured
  `(before, after, flux)` returning per-nutrient balances, and a numeric
  overload returning a single N residual. It validates both pools and every
  flux amount.
- `assertNutrientMassBalance(soil, updatedSoil, nutrientFlux)` is called inside
  `updateSoilWithFlux` after the loss and mineralisation writes (soil.ts line
  ~663), so an unbalanced water/N tick throws instead of silently drifting
  (the prompt's note records this as resolved).
- `nitrogenProcessLedger` records mineralization/denitrification/leaching per
  tick key, and the season readout sums them, so the agent can reconcile
  applied minus lost against the pool.

## Gaps for an agent

- The assertion checks that the *booked* flux balances; it cannot detect that
  the booked flux itself is 4x the intended daily rate (stage 2/3). A
  mass-balance pass is therefore not a calibration proof (worth stating in the
  audit trail).
- The ledger is capped/bounded; long-run season totals rely on the season
  summary fields rather than the full event list (Low).

## Verdict

**Functional**: conservation is enforced at the write boundary. It validates
bookkeeping, not rates.
