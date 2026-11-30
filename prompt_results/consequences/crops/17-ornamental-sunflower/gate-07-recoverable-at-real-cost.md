# Gate 07 — Recoverable at real cost (ornamental sunflower cut stems (`sunflower_flowers`))

Gate 7 passes only when irrigation, nutrient, hive, reseed, re-cut, re-cool, cooler build or repair, and cull disposal are reachable, bounded, and charged once without free full-grade restoration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Irrigate, fertilize, hive hire, reseed, re-cool, cooler build or repair, cull disposal | src/farmbench/tools/registry/storage.ts#holdFlowers |
| Registration/availability predicate | Recovery tools gated by phase and capacity like normal work | src/farmbench/tools/registry.ts#availableToolsForState |
| Handler | Dispatcher charges each recovery exactly once | src/farmbench/runner/dispatcher.ts#invokeTool |
| Engine mutation | Bounded grade preservation; decay history is never erased | src/farmbench/engine/flower-quality.ts#advanceFlowerQuality; src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake |
| Scheduler/Night caller | Recovery effects apply on completion; decay resumes nightly | src/farmbench/engine/flower-quality.ts#advanceFlowerQuality |
| Persisted state | Water, nitrogen, hive status, cooler setpoints, residual grade | src/farmbench/engine/yield.ts#WATER_STRESS_KY; src/farmbench/engine/yield.ts#nitrogenStressFactor |
| Observation/alert | Post-recovery observation shows residual damage, not full restoration | src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation |
| Recovery action | Cooler build or repair and regrade are paid and bounded | src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC |
| Buyer/disposal gate | Accepted cull disposal exits without revenue | src/farmbench/engine/flower-enterprise.ts#settleFloristDemand |
| Ledger/NAV settlement | Seed, labour, cooler energy post once; no free grade restoration | src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#computeNav |

Verdict: Partially functional

Evidence class: source-verified
