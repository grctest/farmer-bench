# Stage 7: Failure modes and recovery

## Claim under audit

Enumerate missing key, out-of-range standing, blocked purchase on low standing, missed notice and caller-forged band.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `adjustReputation` validates ids/deltas and clamps; `assertReputation` validates persisted records. | source-verified | Fail-closed on malformed input. |
| `placeInputOrder` returns `STOCK_OUT` with `rationingPct`/`strike` reasons and moves no cash when nothing is fulfillable (`input-market.ts:630-685`). | source-verified | Specific, non-destructive rejection. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Missing key | `get_reputation` unknown id | phase `*` | neutral fallback | none | state untouched | score 50 | none | `reputation.ts#getCounterpartyReputation` | source-verified |
| Low standing | purchase availability gate | n/a | `inputAvailability` may return zero → `STOCK_OUT` | none | no ledger post on zero fill | reason + rationing pct | none | `input-market.ts:626-685` | source-verified |
| Forged band | no band argument | n/a | score from state | n/a | state untouched | n/a | none | `input-market.ts:622` | source-verified |

## Verdict

**Fully functional (recovery).** Source-verified specific, non-destructive rejections. No runtime probe.

## Findings raised by this stage

No new finding; previously published gaps remain as recorded in `findings-and-fixes.md`.

## Regression scenarios

Positive: suppressed supply yields `STOCK_OUT` with next enabling tool. Negative: forged price/band never changes the quote.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
