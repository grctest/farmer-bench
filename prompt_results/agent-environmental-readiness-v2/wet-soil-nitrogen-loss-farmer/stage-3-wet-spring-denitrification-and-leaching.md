# Stage 3 — Wet-spring denitrification and leaching

**Design intent.** `lat.md/crops.md#Soil` and `lat.md/weather.md#Daily weather` say saturated conditions remove nitrate; the previous audit claimed the WFPS ceiling was unreachable and wet-spring retention never applied.

**Exposed / reachable / functional**

- **Denitrification is live and dynamic**: `updateSoilWithFlux` computes `preDrainWfps` from current water + infiltrated rain + ponding (`src/farmbench/engine/soil.ts:491-508`, helper `#preDrainWaterFilledPoreSpace` :370-379) and calls `dailyDenitrificationLossKgHa` (`:518-522`, definition `:792-824`) with `anaerobicFactor = ((WFPS-0.6)/0.4)^2`. The static `soil.saturation` gate from the prior audit is gone.
- **Leaching is live**: `leachingFactor = min(0.15, drainage/50)` (`soil.ts:509`) times nitrate remaining after denitrification (`:523-527`); both losses are subtracted via `applyNutrientFlux` (`:528-538`).
- `get_nitrogen_balance` publishes the 0.60 gate (`observability.ts:1233-1248`) and `environmentalReadinessAlerts` emits a high-severity WFPS alert naming `get_drainage_risk` (`observe-alerts.ts:744-753`).

**Broken / missing for an AI agent**

- **Reachability is borderline on the canonical loam opening.** Loam field capacity 200 mm and saturation 0.4 → pore water 400 mm (`soil.ts:157-173`, `#waterFilledPoreSpace` :351-363), so WFPS ≈ 0.50 at field capacity; gravity drainage removes essentially all excess above field capacity (`soil.ts:461-479`) and each tick applies only `precipMm/4` (`agronomy-field-weather.ts:204`). Crossing 0.60 requires a rare, field-amplified convective day; there is no published seed demonstrating a realized denitrification day.
- **Wet-spring retention is advisory-only.** `wetSpringRetention` (`src/farmbench/engine/nutrient-timing.ts:32-50`) is called only by `fallNitrogenAssessment` (`nutrient-recommendations.ts:274-304`); fertilize settlement applies only split-N and urea-incorporation efficacy (`src/farmbench/engine/crop-operations.ts:206-230`), never the retained fraction.
- Read-side denitrification uses post-drain WFPS (stage 1), so the agent may see the gate as closed when the live loss fired.

**Fix.** Apply `wetSpringRetentionFromHistory` in `applyFertilizerCompletion` using observed spring rain, publish the realized pre-drain WFPS/denitrification ledger, and calibrate the WFPS onset against real loam rain distributions (or lower the gate to ~0.55 with a graded ramp).
