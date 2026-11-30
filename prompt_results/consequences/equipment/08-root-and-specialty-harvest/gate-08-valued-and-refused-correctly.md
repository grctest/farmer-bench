# Gate 08 — Valued and refused correctly

Root and flower outlets and implement sale or collateral consume the same grade, contamination, safety, and condition truth; no caller upgrade is possible.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Spot, direct, florist, and auction tools share lot and machine truth | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` |
| Registration/availability predicate | Cooler capacity and demand caps refuse overflow before pricing | `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`, `src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches` |
| Handler | Sale handlers price from persisted bands, not caller crop/grade labels | `src/farmbench/engine/crop-quality.ts#specialtyCropBand` |
| Engine mutation | Bruise, frost, blight, cure, sugar/tare, and flower-grade math compose value | `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct`, `src/farmbench/engine/crop-quality.ts#sugarBeetQuality`, `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` |
| Scheduler/Night caller | Night regrading reaches every outlet before the next sale | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Lot grade, contamination, cooler state, and machine condition derive price | `src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality`, `src/farmbench/engine/flower-quality.ts#flowerLotGrade` |
| Observation/alert | Grade bands and demand limits published before commitment | `src/farmbench/engine/crop-quality.ts#SUGAR_BEET_QUALITY_BANDS`, `src/farmbench/engine/flower-contract.ts#FLOWER_GRADES` |
| Recovery action | Cure, cool, sort, and cull change value only via persisted state | `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` |
| Buyer/disposal gate | Saleable assertion plus florist caps refuse or downgrade bad lots | `src/farmbench/engine/elevator.ts#assertLotSaleable`, `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` |
| Ledger/NAV settlement | Implement resale and auction haircut by condition without NAV compounding | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` |

Verdict: Fully functional

Evidence class: source-verified
