# Stage 6: Harvest and sale

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: harvest, store/dry, `sell_spot`; rotation/amendment/cover effects reach grade, yield and value; lot identity and delivery gates hold; cash posts once.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Executed | harvest completion | `applyCropWorkOrderCompletion` (`crop-completion.ts:1663`) | source-verified | pass |
| Effective | harvest grade | `harvestGradeForCrop` (`crop-quality.ts:2682`) used `crop-completion-harvest.ts:1347` | source-verified | pass |
| Effective | rotation quality | `refinedRotationQualityFactor` (`crop-quality.ts:640`) | source-verified | pass |
| Effective | rotation acceptance | `rotationAcceptance` (`field-history.ts:138`) | source-verified | pass |
| Effective | rotation penalty | `rotationPenaltyForFieldZone` (`field-history.ts:516`) | source-verified | pass |
| Settled | nutrient export at harvest | `settleCropNutrientsAtHarvest` (`crop-nutrients.ts:331`) | source-verified | pass |
| Exposed | `sell_spot` | markets domain (`markets-tool-sell-spot.ts`) | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `harvest_field` and `sell_spot` are registered in their domains.
- **Registration/availability:** harvest requires a completed work order; sale applies delivery/lien gates.
- **Handler:** `applyCropWorkOrderCompletion` grades the lot and writes inventory (`crop-completion.ts:1663`, `crop-completion-harvest.ts:1347`).
- **Engine mutation:** nutrient export settles once at harvest (`crop-nutrients.ts:331`); rotation history updates for the next planting.
- **Scheduler/Night caller:** `runScheduler` (`scheduler/index.ts:663`).
- **Persisted state/invariants:** lot identity is persisted with provenance; duplicate ids are checked by `assertStateInvariants`.
- **Observation/alert:** grade and yield factors are surfaced in the harvest result.
- **Ledger/NAV:** sale proceeds post to `crop_sales` once through the canonical sale path.
- **Source symbol:** `harvestGradeForCrop` (`crop-quality.ts:2682`).
- **Evidence class:** source-verified.

## Result

Rotation, amendment and cover effects reach the graded harvest and sale value. No defect in the traced scope. Not re-probed at runtime.
