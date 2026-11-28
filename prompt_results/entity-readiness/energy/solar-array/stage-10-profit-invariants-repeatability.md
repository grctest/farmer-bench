# Stage 10 — Profit, invariants and repeatability

## Claim under audit

Verify invariant bounds, NAV persistence and second-year settlement history.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status` / ledger reads |
| Registration + availability predicate | info/finance registry |
| Handler | tick.ts#runTick; ledger.ts#postLedgerEntry; scoring.ts#computeNav; invariants.ts / invariants-extra.ts:238,261 |
| Engine mutation | Postings, meter and site state persist |
| Scheduler / Night caller | Night settlement/year rollover |
| Persisted state + invariants | Ledger, structure, energy site, NAV |
| Observation / alert | Period reports |
| Ledger / NAV settlement | postLedgerEntry once per year |
| Exact source symbols | tick/ledger/scoring/invariants-extra.ts:238-276 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Invariant bounds for energy sites | invariants-extra.ts:238-276 | source-verified | PASS |
| 2 | lastSettledYearIndex persists | diversified-enterprises.ts:859 | source-verified | PASS |
| 3 | Decommission liability persists without discharge | diversified-enterprises.ts:699-703 | source-verified | GAP — SO-01 |
| 4 | Fixed-seed two-year payback | not executed | runtime-probed | NOT VERIFIED |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | partial |
| Observable and recoverable | PASS | pass |
| Settled and durable | PARTIAL | SO-01 |
| Repeatable and economical | GAP | NOT VERIFIED |

## Findings pinned to this stage

- **SO-01 (Medium, open)** — Decommission liability has no discharge or execution seam

## Stage verdict

Stage 10 verdict: structure persists; payback and profitability not claimed.
