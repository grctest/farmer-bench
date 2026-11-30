# Gate 03 — Progressive and bounded (ornamental sunflower cut stems (`sunflower_flowers`))

Gate 3 passes only when per-cut GDD lag, stress, nightly decay, and grade downgrade worsen under explicit clamps, integer bunches, and safe rounding with no arbitrary reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated missed cuts and warm holds compound across windows and nights | src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows |
| Registration/availability predicate | No extra registration; bounds live in engine | src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality |
| Handler | Completion and storage handlers apply clamped arithmetic | src/farmbench/engine/crop-completion.ts#flowerCutHoursValueFactor |
| Engine mutation | Per-cut GDD lag, water and nitrogen stress, nightly decay cascade grade toward cull | src/farmbench/engine/flower-quality.ts#advanceFlowerQuality; src/farmbench/engine/yield.ts#WATER_STRESS_KY; src/farmbench/engine/yield.ts#nitrogenStressFactor |
| Scheduler/Night caller | Nightly decay advances vase life loss monotonically | src/farmbench/engine/flower-quality.ts#advanceFlowerQuality |
| Persisted state | Integer bunch quantities; grade ladder florist_a, florist_b, florist_c, cull | src/farmbench/engine/flower-contract.ts#FLOWER_GRADES; src/farmbench/engine/flower-contract.ts#FLOWER_STEMS_PER_BUNCH |
| Observation/alert | Progressive grade and vase-life decline is observable before cull | src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation |
| Recovery action | Re-cool bounds further decay but never restores lost vase life | src/farmbench/tools/registry/storage.ts#holdFlowers |
| Buyer/disposal gate | Downgraded grade flows to settlement pricing | src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS |
| Ledger/NAV settlement | No ledger reset; decay carries no credit | src/farmbench/engine/ledger.ts#postLedgerEntry |

Verdict: Partially functional

Evidence class: source-verified
