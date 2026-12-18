# Gate 2 — Immediate and stateful

**Verdict: Pass.** Each soybean omission's first effect lands in persisted state, not in prose: a stand with a changed population/quality, a field with changed soil water/N, a pest pressure record, a work order with a persisted effect, or a harvested lot with grade and moisture.

| Trace item | Soybean evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `spray_field`, `harvest_field`, `irrigate_field`, `store_grain`. |
| Registration and availability predicate | `TOOL_REGISTRY` → `availableToolsForState` (phase `M/A/E`, no prerequisite for these crop tools). |
| Handler | `registry-work-order-planting.ts#createPlantingWorkOrder`; `registry-work-orders.ts#createSprayWorkOrder`; `registry-work-order-harvest.ts#createHarvestWorkOrder`; `registry/field-work.ts#fieldWorkToolEntries`. |
| Engine mutation | `crop-completion.ts#applyPlantCompletion` writes `cropStand` via `phenology.ts#createCropStand`, with `populationFactor` reduced by `effectData.frostStandFailed ? 1 - failedStandRisk : 1` and `seedQuality` from seedbed × rotation; `crop-completion-harvest.ts#applyHarvestCompletion` mints the graded lot through `harvest.ts#harvestToInventory`; `crop-operations.ts#applySprayWorkOrder` stamps carryover/residue/resistance. |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem` → `crop-completion.ts#applyCropWorkOrderCompletion`; `agronomy.ts#createAgronomySystem` advances the stand each tick. |
| Persisted state | `cropStand` (`stage`, `gddAccrued`, `populationFactor`, `cumulativeQuality`, `infectionPressure`, `shatterPct`, `soilNutrientUptakeKgHa`), `field.soil`, `field.fieldHistory`, inventory lot (`quantity`, `moisturePct`, `grade`, `storageQuality`, `wetHoldingHours`). |
| Observation/alert | `get_field_status` projects the stand; `buildObservation` includes field/alert slices (`observe.ts`, `observe-alerts.ts`). |
| Recovery action | Replant (`plant_field` with `replant` on a failed stand), spray, dry, terminate (failed/cover). |
| Buyer/disposal gate | The harvested lot's persisted grade/moisture feed `effectiveGradeForLot` and `settledLotPriceCents`. |
| Ledger/NAV settlement | Seed and harvest cost post at completion (`postLedgerEntry`); the stand and lot enter `computeNav`. |
| Exact source symbol | `crop-completion.ts#applyPlantCompletion`; `crop-completion-harvest.ts#applyHarvestCompletion`; `harvest.ts#harvestToInventory`; `phenology.ts#advanceCropStandTick`. |
| Evidence class | source-verified. |

Concrete first effects: a frost-exposed late planting that draws `frostStandFailed` thins `populationFactor` at completion (`plantingFrostStandFails`); a mature stand left standing accrues `shatterPct` every Night (`phenology.ts`); a too-fast combine changes `crackedGrainPct`/dockage and stamps `combineLossApplied`; damp beans in a bin get a persisted `wetHoldingHours`/`wetHoldingLimitHours` clock and a `storageQuality` record, then Night shrink. Each is durable state, not a warning.
