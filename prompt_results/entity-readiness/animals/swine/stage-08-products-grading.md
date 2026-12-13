# Stage 8 - Products and quality grading (pork, piglets)

**Status: Partially functional (source-verified).** Pork (75 c/lb), piglets (5,000 c/head) and manure are catalog products; the processor derives a swine carcass grade from persisted herd state and the live-head gate runs before removal. Product-vs-head identity is enforced, but a non-scheduled lamb/pork sale can silently ignore a `head` argument.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Pork 75 c/lb, piglet 5,000 c/head | `sell_product` | `catalog/data/products/livestock.json`; `speciesForLivestockProduct` (`pork/piglet -> swine`) | catalog | market report | product sale | source-verified |
| 140 kg market endpoint | growth/readiness | `SPECIES_GROWTH_CURVES.swine.marketWeightKg=140`; `COHORT_MARKET_WEIGHT_KG.swine=140`; `weightAtAgeKg` | `avgWeightKg` | status | value | source-verified |
| Processor grade from persisted state | `send_to_processing`, `manage_processor_queue` | `livestock-processing.ts#swineCarcassGradeForHerd` -> `#processorDeliveryAcceptance`; `registry-livestock-depth.ts` derives `deliveryGrade` | herd weight/condition/health/quarantine | delivery result | per-head settlement | source-verified |
| Only eligible animals admitted | processor | `livestockSaleGate` before `removeHeadAndValue`; `processorDeliveryAcceptance` reasons (clinical, quarantine, withdrawal, welfare, weight, capacity) | gate result | refusal codes | none | source-verified |
| Piglet cannot pass as pork (or reverse) | `sell_product`, `collect` | `speciesForLivestockProduct`; `CULL_PRODUCT_BY_SPECIES.swine='pork'`; `sellLivestockProduct` head-removal only for the matching cull product | n/a | `VALIDATION_ERROR` for a mismatched head | none | source-verified |
| Transport welfare on the haul | auction, processor | `livestock-welfare.ts#transportWelfare` in `registry-livestock-depth.ts` auction path | transport args | result | price multiplier | source-verified |

## Trace

A pork lot's grade is the worst of persisted lot grades, and the processor grade comes
from `swineCarcassGradeForHerd` (weight vs 140 kg, condition, health, quarantine).
Selling the cull product with `schedulePickup` (or `channel:processor`) runs the full
sale gate, then removes head and value, books a receivable, and settles at pickup.
Selling an existing lot without pickup does not remove head. Piglets are sold as
young stock with a weaned premium carried on the lot, not as market pork.

## Findings

- **SW-L5 (Low):** in `sellLivestockProduct`, a `head` argument is accepted but silently
  ignored unless the pickup path runs (`ignoredHeadArgs` is only populated when head
  was already removed). Fix: echo `head`/`headCount` in `ignoredArgs` when no head
  removal occurs, or refuse the argument. Positive: the caller sees the value was
  discarded. Negative: the pickup path is unchanged.
