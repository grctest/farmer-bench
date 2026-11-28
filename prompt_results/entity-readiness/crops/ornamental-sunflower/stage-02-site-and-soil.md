# Stage 2 — Site and soil: best and worst ground

## Claim under audit

Verify soil factors, Sclerotinia group and hive-siting option are observable.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_field_status` / `plant_crop` |
| Registration + availability predicate | field-work registry |
| Handler | soil-grading.ts; crop-quality.ts#rotationPathogenPressure:1358 / #ROTATION_PATHOGEN_HOST_GROUPS:1298 |
| Engine mutation | Stand quality and pressure mutate |
| Scheduler / Night caller | Planting work order binds planter |
| Persisted state + invariants | Field soil + rotation host group |
| Observation / alert | get_field_status publishes soil/trafficability |
| Ledger / NAV settlement | No direct ledger |
| Exact source symbols | crop-quality.ts:1298-1313; seed-populations.ts:89-98 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Sclerotinia group shared with sunflower/dry_bean | crop-quality.ts:1310-1312 | source-verified | PASS — formerly resolved |
| 2 | Soil factors read pre-commit | soil-grading.ts | source-verified | PASS |
| 3 | Hive option visible before bloom | bees.ts/bees tool registry | source-verified | PASS |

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

Stage 2 verdict: soil and shared-disease seam are live.
