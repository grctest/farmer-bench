# Stage 10 — Sale economics: service credit, not a buyer price

## Claim under audit

Verify no sale path can pay cash from a cover-mix lot and the service credit posts once.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `sell_*` all refuse a null-price lot |
| Registration + availability predicate | market registry + guards |
| Handler | market-sale-paths.ts#settledLotPriceCents:221-229; harvest.ts:548-555; scoring.ts#soilServiceCreditCents:875 |
| Engine mutation | Cash/other_income post once |
| Scheduler / Night caller | Night settlement |
| Persisted state + invariants | Ledger posting with SOIL_SERVICE_CREDIT_MEMO |
| Observation / alert | get_enterprise_status/observability show service credit |
| Ledger / NAV settlement | postLedgerEntry once per field-year |
| Exact source symbols | market-sale-paths.ts:221-229; crop-operations.ts:1137-1185; scoring.ts:875-884 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Zero market quote yields zero price | market-sale-paths.ts:221-229 | source-verified | PASS |
| 2 | Service credit read from ledger, not caller label | scoring.ts:875-884 | source-verified | PASS |
| 3 | Caller cannot mint cash from cover_mix | harvest.ts:548-555 + zero-quote guard | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PARTIAL | CM-03 |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 10 verdict: the economic loop is the service credit and it is live; replay guard is partial.
