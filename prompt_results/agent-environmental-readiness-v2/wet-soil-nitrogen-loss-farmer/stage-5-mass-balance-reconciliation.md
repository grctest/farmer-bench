# Stage 5 — Mass-balance reconciliation

Applied N minus uptake, export and losses must reconcile with the measured pool.

**Design intent:** `lat.md/crops.md#Soil` states `nutrientMassBalance` reconciles pools; `lat.md/design-decisions.md#Evidence over claims` requires the read to be auditable.

**What works (source-verified):** the flux bookkeeping inside `updateSoilWithFlux` accumulates applied, uptake and loss terms (`soil.ts:994`) into a ledger, so the underlying data needed for a budget exists.

**What is broken (source-verified, High):** `nutrientMassBalance` (`soil.ts:902-966`), `accumulateNitrogenProcessFlux` (`:987`) and `assertNutrientMassBalance` (`:1003-1017`) have no production caller in `src/` — only definitions and public re-exports. `get_nitrogen_balance` (`observability.ts:2407-2443`) returns a snapshot, not applied/uptake/denit/leach/measured reconciliation. The audit seam described in `lat.md/crops.md#Soil` is not enforced or exposed (F-2).

**Fix:** call `assertNutrientMassBalance(before, after, flux)` inside `updateSoilWithFlux`; persist a per-field nitrogen ledger; extend `get_nitrogen_balance` with applied, uptake, denitrification, leaching and measured-pool fields.

**Verdict:** data exists; reconciliation and assertion are dead code.
