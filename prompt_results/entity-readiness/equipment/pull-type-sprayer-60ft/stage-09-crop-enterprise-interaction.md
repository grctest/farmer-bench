# Stage 09 - Interaction with the crop enterprise

**Stage question:** Does a `spray` order flow into persisted pest/disease pressure, crop quality and yield; are label/PHI/REI/plant-back/buffer gates enforced from real crop and product state; does a pollinator notification change a nearby-hive/flowering-crop decision; does an overdue sprayer's over-application and overlap waste reach chemical cost and crop outcome?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Label check authority | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` (521) | source-verified | Confirmed |
| Label checks at booking | `src/farmbench/tools/work-order-label-checks.ts` (183, 270-333) | source-verified | Confirmed |
| PHI / REI / buffer / plant-back helpers | `application-constraints.ts#phiUntilDay` (305), `#reentryAllowed` (325), `#bufferMet` (335), `#plantBackMet` (418) | source-verified | Confirmed |
| Plant-back gate at planting | `src/farmbench/tools/registry-work-order-planting.ts` (831) | source-verified | Confirmed |
| Pollinator notice affects operation | `src/farmbench/engine/crop-operations.ts` (1011-1019); `src/farmbench/engine/bees.ts` (1114, 1608) | source-verified | Confirmed |
| Over-apply reaches chemical and efficacy | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (819-880); `src/farmbench/engine/agronomy-spray-efficacy.ts` | source-verified | Confirmed |
| Residue/carryover persisted | `application-constraints.ts#carryoverPlantBackDays` (430) | source-verified | Confirmed |

## Trace

Booking -> `checkApplicationLabel` over field/crop/weather -> PHI/REI/buffer/plant-back -> chemical reserve. Completion -> chemical debit -> efficacy -> pest/disease and quality. Pollinator -> notice -> bees/adjacency.

## Source-verified specifics and gaps

- The spray-to-crop loop is not record-only: label gates are hard, chemical is consumed, and efficacy/pollinator outcomes persist (source-verified).
- No core-loop defect found at this stage.
