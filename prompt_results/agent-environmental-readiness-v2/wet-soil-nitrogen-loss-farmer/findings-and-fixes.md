# Findings and fixes — wet-soil nitrogen loss farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: rainfall-driven N loss only.

## Current findings

### F1 — Medium [S] Season N-process ledger is defined but never accumulated or published
`NitrogenProcessLedger`/`emptyNitrogenProcessLedger`/`accumulateNitrogenProcessFlux` (`src/farmbench/engine/soil.ts:996-1019`) have no production caller; `get_nitrogen_balance` remains a same-day snapshot. An agent cannot reconcile season-to-date mineralized/denitrified/leached N against applied N. **Fix:** accumulate `SoilUpdateResult.nitrogenProcessFlux` into a per-field ledger in the nightly soil write-back and publish it in `get_nitrogen_balance`. **Positive regression:** after a saturated spring, ledger `leachingKgHa` equals the sum of daily fluxes. **Negative regression:** a dry season with no drainage produces zero leached total and a ledger that still balances.

### F2 — Medium [S][A] Profit lens is a starting-pool sensitivity, not a loss-pathway proof
`lensCounterfactuals['wet-soil-nitrogen-loss-farmer']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:713-718`) varies starting nitrate/ammonium via `soilLens`; the three published seeds in `docs/reference/scripted-year-baseline.json` are unprofitable. No retained-vs-lost application contrast on a saturated spring exists. **Fix:** retained-versus-unretained driver at fixed weather plus a profitable seed. **Positive regression:** retained-N arm NAV > unretained arm NAV under identical saturated weather. **Negative regression:** equal-weather arms differing only in starting pool reproduce the old shared delta (proxy remains).

## Resolved since the prior audit

- **Former F1 — wet-spring retention stored but not consumed:** RESOLVED. `crop-operations.ts:261-276` calls `nitrogenRetentionForApplication(persistedRetentionFactor)` and passes the result as the fourth argument to `fertilizerNutrientApplication` (`:271-276`); `fertilizer.ts#nitrogenRetentionForApplication` is live. [S]
- **Former F3 — leaching absent from observation:** RESOLVED. `observe-views.ts:1784` calls `nitrateLeachingKgHa` and publishes the leaching term; non-nitrate pools (`soilAmmoniumKgHa`, `activeOrganicNKgHa`) are also published. [S]
- **Former F4 — OM mineralization free credit:** RESOLVED. The `max(0, OM−3)×0.125` credit without a pool debit no longer appears in `crop-nutrients.ts`; N mineralization runs through `dailyNitrogenMineralizationKgHa` in `updateSoilWithFlux`. [S]
- **Former F5 — quarter-day drainage lacked hours normalization:** RESOLVED. `agronomy-field-weather.ts:295-299` passes `hours: 6` into `updateSoilWithFlux`. [S]
- **Former F2 (part) — mass-balance assertion had no caller:** RESOLVED. `assertNutrientMassBalance` is invoked inside `updateSoilWithFlux` (`soil.ts:602`). [S]

## Verified working (not findings)

Mineralization, denitrification and leaching are computed and applied in `updateSoilWithFlux` (`soil.ts:563-612`); pre-drain WFPS drives denitrification; tile drainage changes soil water and reopens fields (`tile-drainage.ts#tileReopensField`); N sufficiency gates growth; `get_nitrogen_balance`/`get_nutrient_status` are registered tools. No runtime probe or artifact regeneration.
