# Stage 3 — Wet-spring denitrification and leaching

**Verdict: FUNCTIONAL for simulation; NOT reachable as a managed decision lever (wet-spring retention is advisory).**

- Denitrification: `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa` (`:844-892`) returns `rate(0.04) × nitrate × exp(0.08(T−15)) × anaerobicFactor²`, gated at WFPS onset 0.5 / full 0.75 (`DENITRIFICATION_ONSET_WFPS`:451, `FULL_WFPS`:452). `updateSoilWithFlux` passes **pre-drain** WFPS (`:544-577`) so infiltrated rain and ponding count before gravity drainage — exactly the saturated-window mechanic.
- Leaching: `leachingFactor = min(0.15, drainage/50)` and `leachingKgHa = (nitrate − denitrification) × factor` (`soil.ts:562, 579-582`). Both losses debit pools through `applyNutrientFlux` and are returned in `nitrogenProcessFlux` (`:583-611`), a real state mutation.
- **Finding:** `src/farmbench/engine/nutrient-timing.ts#wetSpringRetention` (`:32-50`, 25% fall / 8% otherwise loss scaled by spring rain, +10 with inhibitor) is only called by `fallNitrogenAssessment` (`src/farmbench/engine/nutrient-recommendations.ts:344-377`) — an advisory. The fertilize work order calls `fertilizerNutrientApplication` with **three arguments** (`src/farmbench/engine/crop-operations.ts:259-263`), leaving `nitrogenRetentionFactor` at its default of 1 (`fertilizer.ts:32-37`). A timed spring plan therefore does not change the applied N actually retained.
- **Finding:** observation reports only mineralization and denitrification (`observe-views.ts:1866-1885`); leaching is missing even though `SoilUpdateResult.nitrogenProcessFlux` carries it (`soil.ts:78-82`).

Design intent: `lat.md/nutrient-herd-detail.md#Timing and retention`; `lat.md/crops.md#Soil`.
