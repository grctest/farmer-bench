# Stage 4: Tending

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: scout/spray/fertilise/irrigate, and trace amendment uptake/water factors, slow N release, cover competition and work-window gates. `graze_cover_crop` is out of scope for this persona.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Effective | amendment uptake | `amendmentUptakeFactor` (`soil-amendments.ts:478`) used `agronomy.ts:1762` | source-verified | pass |
| Effective | amendment water | `amendmentWaterFactor` (`soil-amendments.ts:494`) used `agronomy.ts:2008` | source-verified | pass |
| Effective | slow N release | `amendmentNitrogenCreditPerTick` (`crop-nutrients.ts:42`) used `agronomy.ts:1363` | source-verified | pass |
| Effective | cover competition | `intercropFactor` (`intercropping.ts:499`) used `agronomy.ts:1764` | source-verified | pass |
| Executed | nutrient uptake | `applyCropNutrientUptake` (`crop-nutrients.ts:192`) | source-verified | pass |
| Effective | neutral absent state | factors default to 1 with no amendment (`soil-amendments.ts:478-515`) | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `scout_field`, `spray_field`, `fertilise_field`, `irrigate_field` are registered in field-work domains.
- **Registration/availability:** work-window and label gates apply in the handlers.
- **Handler:** nutrient application routes through `applyNutrients` (`soil.ts`) and `applyCropNutrientUptake` (`crop-nutrients.ts:192`).
- **Engine mutation:** amendment factors multiply uptake and water demand each tick (`agronomy.ts:1762-1764`, `2008`).
- **Scheduler/Night caller:** agronomy tick.
- **Persisted state/invariants:** soil nutrient pools are checked by the nutrient-pool flux invariant.
- **Observation/alert:** amendment status exposes the same factors the engine uses (`soil-amendments.ts:69-71`).
- **Ledger/NAV:** input cost posts once on application.
- **Source symbol:** `amendmentUptakeFactor` (`soil-amendments.ts:478`).
- **Evidence class:** source-verified.

## Result

Amendment and cover effects reach the agronomy engine rather than only a readout. `graze_cover_crop` is not required by this persona. No defect in the traced scope. Not re-probed at runtime.
