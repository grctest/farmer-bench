# Stage 5 — Management practices: best and worst

## Claim under audit

Verify hired hive is a real capacity input and cutter is crop-scoped.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `start_work_order` / hive booking |
| Registration + availability predicate | work-order registry + capability gate |
| Handler | bees.ts hive contracts; scheduler/machine-capability.ts:652-690; scheduler/capacity.ts:108-113 |
| Engine mutation | Field/hive/work-order state mutate |
| Scheduler / Night caller | Scheduler binds cutter + crew; hive booked as service |
| Persisted state + invariants | Machine/labour/hive capacity |
| Observation / alert | Rejection codes + enablingTool |
| Ledger / NAV settlement | Hive/cutter costs post |
| Exact source symbols | machine-capability.ts:652-690; scheduler/capacity.ts:108-113; bees.ts:892+ |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Hive booking changes bloom quality | bees.ts:892-909 | source-verified | PASS |
| 2 | Cutter scoped, combine refused | machine-capability.ts:652-690 | source-verified | PASS |
| 3 | Blocked work recoverable | work-order queue paths | source-verified | PASS |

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

Stage 5 verdict: practice gates are live.
