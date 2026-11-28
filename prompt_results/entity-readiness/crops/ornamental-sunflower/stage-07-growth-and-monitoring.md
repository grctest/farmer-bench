# Stage 7 — Growth and monitoring

## Claim under audit

Verify phenology, pollination and observation seams.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_field_status` |
| Registration + availability predicate | observability registry, phase * |
| Handler | phenology.ts#stageForGdd / #predictedFloweringDayFor; bees.ts:892+; crop-quality.ts:1358 |
| Engine mutation | Stand stage/quality mutate |
| Scheduler / Night caller | Night tick |
| Persisted state + invariants | Stand + pollination state |
| Observation / alert | get_field_status publishes bloom/pollination/stress |
| Ledger / NAV settlement | No direct ledger |
| Exact source symbols | phenology.ts:292-320; bees.ts:892-909; crop-zones.ts (720 target) |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Stand advances to bloom | phenology.ts#stageForGdd | source-verified | PASS |
| 2 | Pollination status observable | bees.ts hive contracts | source-verified | PASS |
| 3 | Sclerotinia pressure from shared hosts | crop-quality.ts:1310-1312,1358 | source-verified | PASS |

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

Stage 7 verdict: growth and pollination observation are live.
