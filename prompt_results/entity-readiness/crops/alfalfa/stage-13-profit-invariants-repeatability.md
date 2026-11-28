# Stage 13 — Profit, invariants and repeatability

## Claim under audit

Verify NAV persistence, stand-age decay to floor and +2% rotation across seasons.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status` / ledger reads |
| Registration + availability predicate | info/finance registry |
| Handler | tick.ts#runTick; ledger.ts#postLedgerEntry; scoring.ts#scoreFarmRun; invariants.ts#assertStateInvariants |
| Engine mutation | Postings persist across tick/year |
| Scheduler / Night caller | Night settlement/year rollover |
| Persisted state + invariants | Ledger, receivables, inventory, NAV |
| Observation / alert | Period reports |
| Ledger / NAV settlement | postLedgerEntry once |
| Exact source symbols | tick.ts/ledger.ts/scoring.ts/invariants.ts; crop-quality.ts:606-611,1322 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Persistence helpers live | tick/ledger/scoring/invariants | source-verified | PASS |
| 2 | Stand-age floor 0.65 and +2% successor bonus live | crop-quality.ts:536,606-611 | source-verified | PASS |
| 3 | 12% vs 8% decay changes multi-year economics | crop-quality.ts:536 | source-verified | GAP — AF-01 |
| 4 | Fixed-seed multi-season run | not executed | runtime-probed | NOT VERIFIED |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | partial |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | GAP | NOT VERIFIED |

## Findings pinned to this stage

- **AF-01 (Medium, open)** — Stand-age decay is 12%/year in source, 8%/year in the prompt

## Stage verdict

Stage 13 verdict: persistence live; profitability not claimed.
