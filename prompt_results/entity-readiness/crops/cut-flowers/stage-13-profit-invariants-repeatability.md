# Stage 13 — Profit, invariants and repeatability

## Claim under audit

Verify cut counter/NAV persistence across a second season and safe guard paths.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status` / ledger reads |
| Registration + availability predicate | info/finance registry |
| Handler | tick.ts#runTick; ledger.ts#postLedgerEntry; scoring.ts#scoreFarmRun; invariants.ts#assertStateInvariants |
| Engine mutation | Postings and cut counter persist |
| Scheduler / Night caller | Night settlement/year rollover |
| Persisted state + invariants | Ledger, receivables, inventory, NAV |
| Observation / alert | Period reports |
| Ledger / NAV settlement | postLedgerEntry once |
| Exact source symbols | tick/ledger/scoring/invariants; crop-completion.ts:1386-1419 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Persistence helpers live | tick/ledger/scoring/invariants | source-verified | PASS |
| 2 | Cut counter and stand reset persist | crop-completion.ts:1401-1419 | source-verified | PASS |
| 3 | Cooler-night cost not charged by a capacity gate | infrastructure-assets.ts:134-147 | source-verified | GAP — CF-01 |
| 4 | Fixed-seed 365-day four-cut run | not executed | runtime-probed | NOT VERIFIED |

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

- **CF-01 (Medium, open)** — No cooler asset kind or bunch-capacity gate for the cold chain

## Stage verdict

Stage 13 verdict: persistence live; profitability and runtime repeatability not claimed.
