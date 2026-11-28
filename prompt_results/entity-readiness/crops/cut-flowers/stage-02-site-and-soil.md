# Stage 2 — Site and soil: best and worst ground

## Claim under audit

Verify soil factors and pathogen pressure are read before commitment.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_field_status` / `plant_crop` |
| Registration + availability predicate | field-work registry |
| Handler | soil-grading.ts; crop-quality.ts#rotationPathogenPressure:1358; application-constraints.ts#flowerHarvestHeaderAllowed |
| Engine mutation | Stand quality and spray legality mutate |
| Scheduler / Night caller | Planting/spray work orders bind machines |
| Persisted state + invariants | Field soil/rotation state |
| Observation / alert | get_field_status publishes soil + neighbour context |
| Ledger / NAV settlement | No direct ledger |
| Exact source symbols | soil-grading.ts; crop-quality.ts:1358-1385; application-constraints.ts:1295-1300 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Soil factors read by decision path | soil-grading.ts | source-verified | PASS |
| 2 | Rotation pathogen pressure live | crop-quality.ts:1358-1385 | source-verified | PASS |
| 3 | Bloom-spray neighbour caution modelled | application-constraints.ts:1295+; bees.ts bloom-spray | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 2 verdict: soil and spray seams are live.
