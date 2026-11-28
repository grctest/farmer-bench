# Stage 5 — Management practices: best and worst

## Claim under audit

Verify cutter is crop-scoped and blocked work is recoverable.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `start_work_order` |
| Registration + availability predicate | work-order registry; machine capability |
| Handler | scheduler/machine-capability.ts |
| Engine mutation | Field/work-order state mutate |
| Scheduler / Night caller | Scheduler binds cutter/crew or queues |
| Persisted state + invariants | Machine inventory and work orders |
| Observation / alert | Rejections carry enablingTool |
| Ledger / NAV settlement | Fuel/custom-hire costs post |
| Exact source symbols | scheduler/machine-capability.ts:729-786; application-constraints.ts#flowerHarvestHeaderAllowed analogous scope gate |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Crop-scoped implement gate exists | machine-capability.ts:729-786 | source-verified | PASS |
| 2 | Untrafficable/calibration blocks are recoverable | work-order queue paths | source-verified | PASS |
| 3 | Wet baling is a hard rejection | completion/overlay paths | source-verified | GAP — AF-04 |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | partial |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **AF-04 (Medium, open)** — Stand-age decay reaches the hay quality overlay but wet-baling combustion is advisory in the paths read

## Stage verdict

Stage 5 verdict: practice gates mostly live; wet-bale rejection not found (AF-04).
