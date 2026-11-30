# Gate 04 — Propagating

Gate 4 requires that a refusal or spill reaches siblings, herd, intake, neighbours, capacity and NAV via real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Sibling lots | An unsound stamp reaches sibling lots via shared ids | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Herd | A condemnation reaches the herd and next sale gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Food bank | A refusal reaches the food-bank intake seam | `src/farmbench/engine/community.ts#neighbourSaleBlock` |
| Neighbours | Standing and multiplier reach neighbour terms | `src/farmbench/engine/community.ts#communityStandingMultiplier` |
| Processor | A carcass grade reaches processor capacity and finished goods | `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` |
| Insurance | A loss reaches claim keys and indemnity markers | `src/farmbench/engine/non-crop-insurance.ts#resolveNonCropLoss` |
| Water/soil | A reportable spill reaches water and soil; Night spread caller is thin | MISSING — `spill-to-water Night spread posting caller` |
| Predation | Uncollected carcasses raise predation and disease factors | `src/farmbench/engine/predation.ts#predationAlerts` |
| Head/value2 | Condemned head follows once-only removal | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` |
| NAV3 | All spreads settle into shared NAV | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Partial

Evidence class: source-verified
