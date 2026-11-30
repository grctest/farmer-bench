# Gate 10 — Repeatable and economical (ornamental sunflower cut stems (`sunflower_flowers`))

Gate 10 passes only when a second full cut season terminates without harness faults, guard paths fail safely, and support cost evidence stays separate from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | A second full cut season repeats plant, cut, hold, and settle | src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows |
| Registration/availability predicate | Second-season tools re-register under the same predicates | src/farmbench/tools/registry.ts#availableToolsForState |
| Handler | Guard paths reject fifth or fourth cut safely without harness faults | src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion |
| Engine mutation | Cut counter and demand state reset only through the documented new-season path | src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear |
| Scheduler/Night caller | Nightly decay and settlement terminate within the horizon | src/farmbench/engine/flower-quality.ts#advanceFlowerQuality |
| Persisted state | New-season stand with preserved rotation and settlement history | src/farmbench/engine/crop-zones.ts#createFlowerCuttingState |
| Observation/alert | Pre-season status warns on horizon and input costs | src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation |
| Recovery action | Support costs remain charged; viability reported separately | src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC |
| Buyer/disposal gate | New-year demand cap applies independently | src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches |
| Ledger/NAV settlement | Multi-season ledger and NAV remain single-posted per action | src/farmbench/engine/scoring.ts#scoreFarmRun |

Verdict: Partially functional

Evidence class: source-verified
