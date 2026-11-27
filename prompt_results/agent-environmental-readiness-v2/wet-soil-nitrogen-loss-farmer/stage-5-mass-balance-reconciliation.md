# Stage 5 — Mass-balance reconciliation

**Design intent.** `lat.md/crops.md#Soil` says `nutrientMassBalance` reconciles pools; the prompt asks whether applied N minus uptake/export/losses equals the measured pool and whether the budget is conserved/calibrated.

**Exposed / reachable / functional**

- `nutrientMassBalance` (`src/farmbench/engine/soil.ts:834-898`) computes per-nutrient residuals from before/after soils and a `NutrientFlux`; `assertNutrientMassBalance` (`:935-949`) fails closed past `1e-6` kg/ha; `accumulateNitrogenProcessFlux` (`:919-929`) totals mineralized/denitrified/leached fluxes.
- `updateSoilWithFlux` builds a consistent `NutrientFlux` (`:528-538`) and applies it through `applyNutrientFlux`, so the arithmetic itself is coherent where used.

**Broken / missing for an AI agent**

- **All three reconciliation helpers are dead in production.** Grep across `src/` finds `assertNutrientMassBalance` and `accumulateNitrogenProcessFlux` only at their definitions in `soil.ts`; `nutrientMassBalance` is called only inside `assertNutrientMassBalance` (`:941`). No tick, settlement path, tool or observation calls them, so a silent pool drain is *not* caught in a live season.
- `SoilUpdateResult.nitrogenProcessFlux` is discarded by the sole production caller (`agronomy-field-weather.ts:212`), so no season ledger exists for the agent to reconcile.
- `get_nitrogen_balance` recomputes a single-day denitrification instead of reading the settled flux (`observability.ts:1233-1248`).

**Fix.** Call `assertNutrientMassBalance(before, after, flux)` inside `updateSoilWithFlux` (or the nightly write-back), accumulate `nitrogenProcessFlux` into a field ledger via `accumulateNitrogenProcessFlux`, and expose the ledger through `get_nitrogen_balance` and `buildObservation`.
