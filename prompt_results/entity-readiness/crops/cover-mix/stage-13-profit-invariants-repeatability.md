# Stage 13 — Profit, invariants and repeatability

## Claim under audit

Verify service credit posts once, survives NAV, and second-season carry-over is attributable.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status` / ledger reads |
| Registration + availability predicate | info/finance registry |
| Handler | tick.ts#runTick; scoring.ts#soilServiceCreditCents:875; ledger.ts#postLedgerEntry; invariants.ts |
| Engine mutation | Credit persists in ledger/NAV |
| Scheduler / Night caller | Night settlement/year rollover |
| Persisted state + invariants | Ledger, soil, field history |
| Observation / alert | Period reports |
| Ledger / NAV settlement | One posting per field-year |
| Exact source symbols | scoring.ts:875-884,998; crop-operations.ts:1137-1185; crop-quality.ts:606-611,1406 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Service credit included in scoring | scoring.ts:998 | source-verified | PASS |
| 2 | N/quality/weed carry-over live | crop-operations.ts:1109; crop-quality.ts:606-611,1406 | source-verified | PASS |
| 3 | Replay across years could double-post | crop-operations.ts:1140 | source-verified | GAP — CM-03 |
| 4 | Fixed-seed 365-day NAV reconciliation | not executed | runtime-probed | NOT VERIFIED |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PARTIAL | CM-03 |
| Repeatable and economical | GAP | NOT VERIFIED |

## Findings pinned to this stage

- **CM-03 (Low, open)** — Service-credit watermark is field-year, not a general once-per-crop guard

## Stage verdict

Stage 13 verdict: economic loop live; replay guard and runtime confirmation remain open.
