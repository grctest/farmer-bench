# Gate 01 — Triggerable and reachable (ornamental sunflower cut stems (`sunflower_flowers`))

Gate 1 passes only when a public plant, irrigate, cut, hold, sell, or Night path can reach every omission, delay, mistimed cut, warm hold, and bypass for the flower crop.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Plant, irrigate, cut, `hold_flowers`, `settle_florist_demand` reach sunflower_flowers omissions and bypasses | src/farmbench/tools/registry/storage.ts#holdFlowers; src/farmbench/tools/registry/diversification.ts (`settle_florist_demand`) |
| Registration/availability predicate | Registry entries gated by phase and farm state, not helpers alone | src/farmbench/tools/registry.ts#TOOL_REGISTRY; src/farmbench/tools/registry.ts#availableToolsForState |
| Handler | Dispatcher validates args and commits replacement state | src/farmbench/runner/dispatcher.ts#invokeTool |
| Engine mutation | Window gate and harvest completion stamp grade and cooler setpoints | src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows; src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion |
| Scheduler/Night caller | Nightly quality advance and demand settlement sequencing | src/farmbench/engine/flower-quality.ts#advanceFlowerQuality; src/farmbench/engine/flower-enterprise.ts#settleFloristDemand |
| Persisted state | Stand, `flowerCutting.cutsThisYear`, bunch lots, demand settlements for sunflower_flowers | src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear; src/farmbench/engine/crop-zones.ts#createFlowerCuttingState |
| Observation/alert | Field status, flower budget, hold rejection codes | src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation; src/farmbench/engine/infrastructure-assets.ts#COOLER_FULL_CODE |
| Recovery action | Re-irrigate, hive, reseed, re-cool, cooler build or repair | src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC |
| Buyer/disposal gate | Florist demand cap and grade gate at settlement | src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches |
| Ledger/NAV settlement | Ledger posting and dual-basis NAV scoring | src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#computeNav |

Verdict: Partially functional

Evidence class: source-verified
