# Stage 5 — Mass-balance reconciliation

**Verdict: BROKEN for the agent — the accounting helpers exist but are never invoked in production.**

- `src/farmbench/engine/soil.ts#nutrientMassBalance` (`:902-966`) and `#assertNutrientMassBalance` (`:1003-1017`) correctly compute the N/P/K residual `before + applied − uptake − losses − after` and throw when it exceeds tolerance. `accumulateNitrogenProcessFlux` (`:987-997`) can total a season's mineralized/denitrified/leached flux.
- **Finding (source-verified):** a grep across `src/` finds **no production caller** of `assertNutrientMassBalance` or `accumulateNitrogenProcessFlux`; they appear only at their definitions (and one stale `.tmp` copy). So no invariant check runs on the nightly soil write-back despite the helper's own doc saying "call from the nightly soil write-back."
- **Finding:** no tool reports applied N, uptake, denitrification, leaching and measured pool side by side. `get_field_status` gives `soilNitrateKgHa` and a two-channel `nitrogenProcessFlux` (`observe-views.ts:1863-1886`), so the agent cannot reconcile applied-minus-losses against the measured pool.
- `applyNutrientFlux` (`:700-741`) does clamp over-draws and is pool-conserving by construction, so silent drains are unlikely — but unverified by the published checker.

**Fix:** call `assertNutrientMassBalance(before, after, flux)` in `updateSoilWithFlux`, accumulate the season ledger on `FieldState`, and publish an `get_nitrogen_budget` read tool.

Design intent: `lat.md/crops.md#Soil` ("nutrientMassBalance reconciles pools"); `lat.md/invariants.md`.
