# Stage 5 — Management practices: best and worst

## Claim under audit

Verify crop-scoped cutter enforcement and recoverable blocks.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `start_work_order` → harvest |
| Registration + availability predicate | work-order registry; machine capability |
| Handler | scheduler/machine-capability.ts:652-690; application-constraints.ts#flowerHarvestHeaderAllowed:1300 |
| Engine mutation | Field/work-order/machine state mutate |
| Scheduler / Night caller | Scheduler binds flower cutter + crew or queues |
| Persisted state + invariants | Machine inventory, labour hours |
| Observation / alert | Rejection codes + enablingTool |
| Ledger / NAV settlement | Labour/custom costs post |
| Exact source symbols | machine-capability.ts:652-690; scheduler/capacity.ts:97-113 (hand-cut crew) |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Flower cutter enforced as crop-scoped | machine-capability.ts:652-690 | source-verified | PASS |
| 2 | Crew hours are a capacity input | scheduler/capacity.ts:97-113 | source-verified | PASS |
| 3 | Blocked work stays recoverable | work-order queue paths | source-verified | PASS |
| 4 | Immediate cooling required before booking | crop-completion.ts:1326-1385 | source-verified | GAP — CF-04 |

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

- **CF-04 (Medium, open)** — Post-cut cooling is not a hard gate before the lot is booked

## Stage verdict

Stage 5 verdict: cutter/crew gates live; cooling gate missing (CF-04).
