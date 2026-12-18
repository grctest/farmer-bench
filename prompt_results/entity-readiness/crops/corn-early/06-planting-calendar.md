# Stage 6 - Planting calendar: right, too early, too late (`corn_early`)

Fixed scenario: seed `1` (declared, not executed), ruleset `realism_v1`, canonical `standard` opening, 365-day horizon. No runtime probe: runtime-probed = none; runtime behaviour not re-probed.

Catalog window Apr 10 - May 25 (run days 41-86), optimum Apr 15 - May 5 (run days 46-66). `PLANTING_SLOPES.corn_early.optimalDay = 115` is Jan-based (run day 56).

## Evidence matrix

| Gate | Result | Evidence | Evidence class |
|---|---|---|---|
| Published window/optimum exposed | pass | `plantingWindowsForCrop('corn_early', crop)` returns catalog optimum and `catalogWindowStartRunDay/EndRunDay` (`src/farmbench/tools/work-order-planning.ts:183-256`) |
| Own planting slope, not corn's | pass | `PLANTING_SLOPES.corn_early = {optimalDay:115, early:0.004, late:0.012, minSoilTempC:10}` vs corn `{121, 0.004, 0.009, 10}` (`src/farmbench/engine/timing-curves.ts:39-51`) | source-verified |
| Settlement uses calibrated window | pass | `applyPlantCompletion` calls `calibratedPlantingYieldFactor('corn_early', plantingJanDay)` when `calibratedPlantingCropForCrop` resolves (`src/farmbench/engine/crop-completion.ts:841, 850-857`) | source-verified |
| Late penalty steeper for the early hybrid | **fail** | `CALIBRATED_PLANTING_WINDOWS.corn_early` late tiers are `126-140: 0.005/day`, `141+: 0.015/day` (`timing-curves.ts:323-331`) - the same magnitudes as corn's `131-140` / `141+` tiers (`:312-320`). The 0.012 late slope is only in the non-settling `PLANTING_SLOPES`. See CE-02 | source-verified |
| Soil-temperature gate live | pass | `minSoilTempC: 10` in both tables; `calibratedPlantingSoilTempGate` used by zoned planting (`crop-zones.ts:368-370`); `germinationFactor` prices cold seedbeds on whole-field planting (`crop-completion.ts:877-884`) |
| Final planting day 155 | pass (with CE-03) | `RMA_CROP_PROFILES.corn_early.finalPlantingDay = 155` (`src/farmbench/engine/calibrated-finance.ts:148-160`) merged into `FINAL_PLANTING_DAYS` (`timing-curves.ts:982-991`); `finalPlantingCoverage` -> `void_uninsured` after it (`:1019-1030`) |
| Non-RMA status consistent | **fail** | `corn_early` is in the RMA profile set (insurance prices, APH 187.2, prevented-planting factor 0.55: `insurance-engine.ts:311-341`, `tools/registry/insurance.ts:302-303, 708, 825`), which contradicts the documented non-RMA final-planting status. See CE-03 | source-verified |
| Void factor applied | pass | `FINAL_PLANTING_VOID_FACTOR = 0.7` (`timing-curves.ts:1033`) multiplied into planting fitness (`crop-completion.ts:858-868`) |
| Caller override rejected publicly | pass | `createPlantingWorkOrder` returns `VALIDATION_ERROR` for `finalPlantingOverride` (`registry-work-order-planting.ts:1334-1345`) |
| Too-early cold soil priced | pass | frost gate requires override; germination factor; crusting after planting |
| Replant work order rebinds seed/labour/machine and produces a new stand | partial | `createPlantingWorkOrder` accepts `replant: true` for a failed stand and `applyPlantCompletion` replaces the stand (`crop-completion.ts:794-800`); but the *trigger* never fires for corn_early (CE-06) and `replantEconomics` is only quoted on the refusal path (`registry-work-order-planting.ts:855-885`) |

## End-to-end trace

| Step | Authoritative symbol | Detail | Evidence class |
|---|---|---|---|
| Tool/schema | `plant_field` | accepts `replant`, `frostOverride`, `variety`, `population`; rejects `finalPlantingOverride` | source-verified |
| Availability predicate | phase `'*'` | standard | source-verified |
| Handler | `createPlantingWorkOrder` | window warnings, frost gate, replant trigger, trafficability, seed cost | source-verified |
| Engine mutation | `applyPlantCompletion` | `plantingFitness` (calibrated factor × herbicide × carryover), `lateInsuranceFactor`, `gddTarget`, yield potential | source-verified |
| Scheduler/Night | `runScheduler` | binds machine/operator; plant completion hook | source-verified |
| Persisted state | `plantingDay`, `plantingYear`, `gddTarget`, `plantingFitness`, `targetPlantsPerAcre` | durable | source-verified |
| Observation | `plantingWindow` deadlines (`plantingWindowDeadlines`), field status window and predicted maturity | enabling tool `plant_field` | source-verified |
| Ledger/NAV | seed expense; growing-crop NAV | standard | source-verified |
| Repeat path | second season | same window per year |

## Findings

- **CE-02 (Medium)** - late-planting settlement for the early hybrid is the corn-magnitude tier table; its own steeper slope is not the settlement authority.
- **CE-03 (Medium)** - the RMA profile contradicts the non-RMA claim and drives coverage, void and prevented planting.
- **CE-06 (High)** - replant recommendation never triggers for `corn_early`.

## Verdict

**Partially functional.** The window, gate, void factor and override rejection are live; the late-penalty differentiation and the replant trigger are not.
