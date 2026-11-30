# Gate 4 — Propagating (planters/seeding)

Planting failure reaches the tractor, seed supply, field zones, stands, later operations, workers, contractors and shared capacity through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | One `plant` order binds planter + tractor + seed lot + field zone + operator | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` |
| Registration/availability predicate | `operatorQualifiedForOperation` gates T2 acquisition/operation work; underpowered binding refuses before spread | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`, `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Handler | Planter or tractor breakdown pauses the same order; both units gated against rebinding | `src/farmbench/engine/machinery.ts#rollBreakdown`, `#machineGrounded` |
| Engine mutation | `machinePhysicsForOrder` folds planter condition into rate/quality; seed error and seedbed factor write the stand all later operations inherit | `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder`, `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor` |
| Scheduler/Night caller | Paused planting holds crew/machine slots; `autoResumeDecision` vs carry-over shifts queued windows; missed windows void later establishment | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` |
| Persisted state | Shared seams: compaction, seed debt, failed/thin stands, crop-year history, fuel stock, contractor load | `src/farmbench/engine/soil-grading.ts#compactionUplift`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Observation/alert | Breakdown/stand/window alerts name the failed unit, affected field/zone and the resume/replant tool | `src/farmbench/engine/observe-alerts.ts` |
| Recovery action | Reseed/replant, custom planting, repair-with-parts, replacement purchase — each consumes cash/seed/labour/parts/lead time | `src/farmbench/engine/timing-curves.ts#replantTriggered`, `src/farmbench/engine/shop.ts#openRepairJob` |
| Buyer/disposal gate | Thin/failed stands flow into lot grade truth; no weaker outlet upgrades them | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Ledger/NAV settlement | Lost stands reduce harvested revenue and NAV through the same settlement every outlet reads | `src/farmbench/engine/scoring.ts#computeNav` |

MISSING — contaminated seed/fertilizer has no lot-identity propagation to stored lots,
crops, workers, soil or water (gap F-P1); fire/spill spread likewise absent (F-P2/F-P3).
Wet-planting compaction is the one fully traced cross-season spread path.

Verdict: **Partially functional** (implemented coupling complete; contamination/fire/spill spread missing)

Evidence class: source-verified
