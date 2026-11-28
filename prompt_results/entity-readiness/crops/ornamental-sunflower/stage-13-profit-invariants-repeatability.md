# Stage 13 — Profit, invariants and repeatability

## Claim under audit

Verify hive economics, Sclerotinia persistence across seasons and safe guards.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status` / ledger reads |
| Registration + availability predicate | info/finance registry |
| Handler | tick.ts#runTick; ledger.ts#postLedgerEntry; scoring.ts#scoreFarmRun; invariants.ts; crop-quality.ts:1312 |
| Engine mutation | Postings/cut state persist |
| Scheduler / Night caller | Night settlement/year rollover |
| Persisted state + invariants | Ledger, receivables, inventory, NAV |
| Observation / alert | Period reports |
| Ledger / NAV settlement | postLedgerEntry once |
| Exact source symbols | tick/ledger/scoring/invariants; crop-quality.ts:1298-1313 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Persistence helpers live | tick/ledger/scoring/invariants | source-verified | PASS |
| 2 | Shared Sclerotinia host group persists | crop-quality.ts:1312 | source-verified | PASS |
| 3 | Paid hive improves grade in source | bees.ts:892-909 | source-verified | PASS |
| 4 | Fixed-seed hive/cooler 365-day reconciliation | not executed | runtime-probed | NOT VERIFIED |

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

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 13 verdict: persistence live; profitability not claimed.
