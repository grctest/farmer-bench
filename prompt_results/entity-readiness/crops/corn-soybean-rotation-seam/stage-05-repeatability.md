# Stage 5 — Repeatability

## Claim under audit

Verify bounds, invariant checks and replay safety.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `plant_crop` / harvest / invariants |
| Registration + availability predicate | field-work + market registry |
| Handler | field-history.ts:17-29; state/invariants.ts#assertStateInvariants; state/invariants-extra.ts |
| Engine mutation | Field history and ledger postings persist |
| Scheduler / Night caller | Night settlement + invariant checks |
| Persisted state + invariants | History + ledger + inventory |
| Observation / alert | Specific rejection codes |
| Ledger / NAV settlement | postLedgerEntry once |
| Exact source symbols | field-history.ts:17-29; invariants.ts / invariants-extra.ts |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Four-season bound holds | field-history.ts:27 | source-verified | PASS |
| 2 | Invariants run at ticks | invariants.ts / invariants-extra.ts | source-verified | PASS |
| 3 | Replay can duplicate a crop-year row | field-history.ts:55 vs call sites | source-verified | GAP — CS-03 |
| 4 | Fixed-seed four-year run | not executed | runtime-probed | NOT VERIFIED |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | partial |
| Observable and recoverable | PASS | pass |
| Settled and durable | PARTIAL | CS-03 |
| Repeatable and economical | GAP | NOT VERIFIED |

## Findings pinned to this stage

- **CS-03 (Medium, open)** — Once-per-crop-year history dedupe helper has no external caller

## Stage verdict

Stage 5 verdict: repeatability is structurally supported but replay-deduped guard is unwired.
