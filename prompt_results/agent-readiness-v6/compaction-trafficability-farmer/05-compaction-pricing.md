# 05 Compaction pricing

`compactionUplift` is a persisted state increment, not a price. Real costs come from fuel/wear settlement.

## Evidence matrix

| Gate | Public path | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | compaction written by plant/till/spray? | driven by `plant_field` (plant completion) and `start_work_order operation=till` (till completion); no dedicated "compaction" tool | `compactionAfterPass` → `compactionUplift` | `applyCropWorkOrderCompletion` (plant) and `applyFieldOperationCompletion` (till) | `field.compaction` bounded 0..1; `field.deepCompaction`, `field.rootingDepthCm` | `get_field_status.compaction`; `get_soil_report`; `compactionProjection` in observation | none (state only) | `src/farmbench/engine/soil-grading.ts#compactionUplift` | source-verified |
| Reachable | inputs | implement weight from `machine.configure.implementWeightKg` (catalog floor fallback); tyre pressure from configure/effect; traffic lane from configure/effect | `machinePhysicsForOrder` | — | — | — | — | `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder` | source-verified |
| Executed | plant completion | plant order carries `effectData` with optional `tyrePressureKpa`/`trafficLaneId`; implement weight from machine config/catalog | `applyCropWorkOrderCompletion` → `applyPlantCompletion` | scheduler completion | writes `field.compaction` | — | — | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Executed | till completion | till order carries `till_soil` effect | `applyFieldOperationCompletion` | scheduler completion | writes `field.compaction`, `deepCompaction`, `rootingDepthCm` | — | — | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Effective | yield drag | `compactionYieldFactor` = max(0.75, 1 − compaction×0.6) → at most 25% loss | `soilGradingQualityFactor` in harvest settlement; also `agronomy.ts` applies `1 − 0.2×compaction` daily quality | harvest completion | `harvestQualityOverlay` reads field state | `fieldDecisionProjection` shows the factor | harvest lot value (grade/quality) | `src/farmbench/engine/soil-grading.ts#compactionYieldFactor` | source-verified |
| Effective | wet-field uplift coupling | `soilGradingQualityFactor` re-applies `compactionUplift` from live WFPS when `compaction>0`, for a further bounded drag | harvest completion / observation | — | — | — | — | `soil-grading.ts#soilGradingQualityFactor` | source-verified |
| Observable & recoverable | readout | `get_field_status` returns `compaction` and `get_soil_report`/observation expose a projection | — | — | — | `COMPACTION_PROJECTION_ID` / `DEEP_COMPACTION_CARRYOVER_ID` with enabling tool `get_soil_report` | — | `src/farmbench/engine/soil-grading.ts#compactionUplift` (comment block) | source-verified |
| Settled & durable | year boundary | `deepCompactionCarryover` persists 90% per crop year on absolute ordinals | alert path `deepCompactionCarryoverAlerts` | — | survives `Day 365 → Day 1` | NAV soil-quality sub-bucket reads `deepCompaction` | NAV signed write-down (`1 − deepCompaction×0.08`) | `soil-grading.ts#deepCompactionCarryover` | source-verified |
| Repeatable | second cycle | compaction accumulates up to 1 and is relieved by tillage | — | — | — | — | — | — | source-verified |

## Trace

1. `compactionUplift({implementWeightKg, tyrePressureKpa, trafficLaneId, saturation, waterFilledPoreSpace})`:
   - `wet = wetness > 0.85`;
   - weight term ≤0.12 (wet) / 0.04 (dry) at 6,000 kg;
   - pressure term ≤0.08 (wet) / 0.02 (dry) from kPa above 80;
   - flat +0.02 when wet;
   - traffic lane halves the result;
   - clamped 0..0.25.
2. `compactionAfterPass` adds a flat +0.15 to the prior compaction when live WFPS >0.85, so a wet field both retains and gains compaction; dry field adds only the uplift.
3. Tillage completion computes compaction relief from seedbed quality, depth factor, policy factor and implement condition; yields `compacted` written to `field.compaction`.
4. Planting applies `wetBase + uplift`; the value reaches `field.compaction`.
5. `soilGradingQualityFactor` multiplies class ceiling × compaction drag (floor 0.75) × stone × rooting depth × lime staleness; called from `crop-completion-harvest.ts` (harvest settlement) and `observe-views.ts` (explain). The same `compactionYieldFactor` reaches harvest quality and therefore lot value.
6. Daily `agronomy.ts` quality multiplies by `(1 − 0.2 × compaction)`.
7. NAV: `environmentalQualityBreakdown` writes a signed soil-quality adjustment for compaction and deep compaction.
8. Cost: there is no separate compaction price. The real costs are the operation's fuel, wear, seed, and (optionally) the `trafficOverride` wear/fuel uplift in `postWorkOrderCosts`.

## Defect (Medium)

- **CT-13 (Medium).** `compactionUplift` has no direct economic feedback except through yield/NAV. `soilGradingQualityFactor` also re-applies a wet `compactionUplift` (capped 0.25) at settlement, so compaction is double-counted on a wet field (once in `field.compaction`, and again as a harvest-settlement uplift). The intent is defensible (wet terrain is worse), but the agent cannot observe the second term in `get_field_status` (only `compaction` is published) and the explanation calls it `soilGradingQualityFactor` input. Reconciliation is possible because `compactionYieldFactor` floors at 0.75; still a hidden state term.

## Status

- Evidence class: `source-verified`.
- Outcome: **functional** — state mutation, callback into quality, NAV and persistence are all wired; no cost is minted; the hidden wet-uplift term is a documentation/observability gap.
