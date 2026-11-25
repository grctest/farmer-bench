# Findings and fixes — wet-soil nitrogen loss farmer

## Severity-ranked findings

### H-1 (High) — Tile drainage coefficient never reaches the live soil-water update
**Evidence:** `src/farmbench/engine/soil.ts#updateSoilWithFlux` supports `tileDrainageMm` (`:466-478`) but `src/farmbench/engine/agronomy-field-weather.ts:203-211` passes only precip/ET/airTemp/retention. `src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm` (`:136`), `#tileDrainageForSoilWater` (`:153`) and `#drainageNightEffects` (`:607`) have no production callers (only `tests/unit/w3-land-water.test.ts`).
**Why it blocks:** A tiled field gets a waterlogging *yield* credit (`agronomy.ts:976-978`) but no lower pre-drain WFPS, so drainage does not change denitrification/leaching timing — the stage's core promise is unwired.
**Fix:** In `settleFieldWeatherAndSoil`, compute `tileDrainageForSoilWater(...)` and pass it as `tileDrainageMm` into `updateSoilWithFlux`.

### H-2 (High) — Wet-spring retention is advisory-only, not settled
**Evidence:** `src/farmbench/engine/nutrient-timing.ts#wetSpringRetention` (`:32-50`) / `#wetSpringRetentionFromHistory` (`:88-97`) are called only from `src/farmbench/engine/nutrient-recommendations.ts#fallNitrogenAssessment` (`:274-304`, plus validity/metamorphic tests). Fertilize settlement applies only split-N and urea-incorporation efficacy (`src/farmbench/engine/crop-operations.ts:206-230`).
**Why it blocks:** The agent's central lever — timing applications around wet-spring retention — changes an advisory number but not the N actually added to soil.
**Fix:** In `applyFertilizerCompletion`, multiply nitrogen by `wetSpringRetentionFromHistory(application, precipHistory)` (with an explicit override) before `applyNutrients`, and publish the retained fraction.

### H-3 (High) — Mass-balance helpers have no production caller
**Evidence:** `src/farmbench/engine/soil.ts#assertNutrientMassBalance` (`:935-949`) and `#accumulateNitrogenProcessFlux` (`:919-929`) appear only at their definitions; `#nutrientMassBalance` (`:834`) is used only at `:941`. `SoilUpdateResult.nitrogenProcessFlux` (`:551-555`) is discarded at `agronomy-field-weather.ts:212`.
**Why it blocks:** A silent pool drain cannot be caught or audited in a live season, and the agent has no season ledger to reconcile applied minus loss.
**Fix:** Call `assertNutrientMassBalance` on every soil update and accumulate the flux into a field ledger exposed via `get_nitrogen_balance`.

### M-1 (Medium-High) — Denitrification WFPS gate is borderline reachable on loam
**Evidence:** `dailyDenitrificationLossKgHa` requires `WFPS > 0.6` (`soil.ts:816-823`); loam field capacity 200 mm / saturation 0.4 → WFPS ≈ 0.50 (`soil.ts:157-173`, `:351-363`); gravity drainage removes excess above field capacity (`soil.ts:461-479`); per-tick rain is `precipMm/4` (`agronomy-field-weather.ts:204`). No published seed demonstrates a realized >0.60 day.
**Why it blocks:** Even though the wiring is live, the central loss pathway may rarely fire in a standard seed year, making the lens cosmetic in practice.
**Fix:** Lower/soften the onset to ~0.55 with a graded ramp and add a seed-specific calibration test asserting denitrification events occur in a wet-regime year.

### M-2 (Medium) — Read-side denitrification uses post-drain WFPS and hides process flux
**Evidence:** `get_nitrogen_balance` recomputes from `waterFilledPoreSpace(field.soil)` (`observability.ts:1233-1239`), while settlement uses pre-drain WFPS (`soil.ts:491-522`); no observation exposes mineralized/denitrified/leached totals (`observe-views.ts:1161-1209`).
**Why it blocks:** The agent sees a closed gate and zero loss while the tick may be actively denitrifying.
**Fix:** Publish the settled `nitrogenProcessFlux` and a season ledger in `get_nitrogen_balance`/`buildObservation`.

### L-1 (Low) — `fallAnhydrousAllowed` also advisory-only
**Evidence:** `nutrient-timing.ts#fallAnhydrousAllowed` (`:19-26`) is called only from `nutrient-recommendations.ts:279-285`; no work-order gate.
**Why it blocks:** A warm-soil fall anhydrous application is not blocked at settlement.
**Fix:** Enforce the gate in `applyFertilizerCompletion` with an explicit override tool argument.

## Resolved since the prior audit

- **Denitrification WFPS ceiling static/unreachable; now dynamic.** `updateSoilWithFlux` uses `preDrainWaterFilledPoreSpace` (`soil.ts:491-522`), not `soil.saturation`; the loss really subtracts nitrate (`:528-538`).
- **N mineralization helper dead; now live.** `dailyNitrogenMineralizationKgHa` is called at `soil.ts:510` from every tick.
- **Wet-spring retention never applied; partially addressed.** It is now implemented and wired to `fallNitrogenAssessment` advice (`nutrient-recommendations.ts:274`) but still not settled (H-2).
- **No perception; now present.** `get_nitrogen_balance`, `get_nutrient_status`, WFPS alerts (`observability.ts:1220`, `observe-alerts.ts:744-753`).
- **Pools priced into NAV.** `environmentalQualityBreakdown` soil fertility (`scoring.ts:285-328`, `:438`).

## Recommended fix order

1. H-1 (wire tile drainage into soil water).
2. H-2 (apply wet-spring retention at settlement).
3. H-3 (mass-balance assertion + season ledger).
4. M-1 (calibrate WFPS onset / prove a fired day).
5. M-2 (publish settled flux).
6. L-1 (enforce fall anhydrous gate).
