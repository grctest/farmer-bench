# Stage 1 — History write

## Claim under audit

Verify persistence, sequence and years-since helpers.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `plant_crop` / harvest completion |
| Registration + availability predicate | field-work + market registry |
| Handler | field-history.ts#withFieldHistory:17-29 / #cropHistorySequence:65 / #yearsSinceHistoryCrop:73 |
| Engine mutation | Field fieldHistory array mutates |
| Scheduler / Night caller | Planting/harvest work orders |
| Persisted state + invariants | Bounded four-row history in field state |
| Observation / alert | get_field_status can expose history |
| Ledger / NAV settlement | No direct ledger |
| Exact source symbols | field-history.ts:17-29,65-89; crop-completion.ts:1391,2403,2427 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | History append and 4-row bound | field-history.ts:17-29 | source-verified | PASS |
| 2 | Sequence and years-since helpers live | field-history.ts:65-89 | source-verified | PASS |
| 3 | Dedupe helper unwired | field-history.ts:55-62 | source-verified | GAP — CS-03 |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PARTIAL | CS-03 |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **CS-03 (Medium, open)** — Once-per-crop-year history dedupe helper has no external caller

## Stage verdict

Stage 1 verdict: history write is live; dedupe guard is dead code.
