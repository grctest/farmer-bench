# Stage 3: acceptance

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Acceptance computed per field and zone | `get_field_status`, `get_zone_detail` | `rotationAcceptance` called from read/zone helpers | n/a | n/a | n/a | reasons + penaltyFactor | n/a | field-history.ts#rotationAcceptance, crop-zones.ts:1113 | source-verified |
| Stale history cannot be caller-forged | read tools | history derived from persisted records | n/a | n/a | four-season history | n/a | n/a | field-history.ts#yearsSinceHistoryCrop | source-verified |
| No live planting path refuses on acceptance | `plant_field`, `createPlantingWorkOrder` | acceptance not consulted | planting books freely | scheduler | n/a | advisory reasons only | priced 0.7-floor quality penalty | R-01 | source-verified |
| Quality penalty reaches daily quality | agronomy | `zonedRotationPenaltyFactor` live | quality factor applied | n/a | stand quality | n/a | graded lot value | agronomy.ts:1525 | source-verified |

## Complete source trace

`rotationAcceptance` produces reasons and a bounded penalty factor but is consumed only by read/zone helpers; no public planting or agronomy path treats it as a refusal (R-01). `yearsSinceHistoryCrop` derives intervals from persisted four-season records, so stale history cannot be caller-forged. The live penalty reaches daily crop quality through `zonedRotationPenaltyFactor`, which is a price rather than a gate.

## Stage findings

- R-01: acceptance advisory, not a gate.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
