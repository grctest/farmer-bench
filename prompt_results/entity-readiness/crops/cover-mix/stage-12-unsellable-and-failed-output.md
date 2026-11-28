# Stage 12 — Unsellable and failed output — explicit

## Claim under audit

Verify settledLotPriceCents, buildSettlementTicket and invariants refuse to turn the mix into money.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `sell_*`, `terminate_intercrop` |
| Registration + availability predicate | market + field-work registry |
| Handler | harvest.ts:548-555; market-sale-paths.ts:221-229; state/invariants.ts |
| Engine mutation | No lot minted; zero price on null quote |
| Scheduler / Night caller | Night settlement/invariants |
| Persisted state + invariants | Ledger and field state |
| Observation / alert | UNSELLABLE_CROP / zero-price codes |
| Ledger / NAV settlement | No cash mint |
| Exact source symbols | harvest.ts:548-555; timing-curves.ts:1016-1036 (contract helpers inapplicable to null price) |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | No saleable lot | harvest.ts:548-555 | source-verified | PASS |
| 2 | Contract fallback helpers cannot price a null-price crop | market-sale-paths.ts:221-229 | source-verified | PASS |
| 3 | Poor biomass reduces N credit | crop-operations.ts:1109-1111 | source-verified | PASS |
| 4 | Double service-credit posting fully guarded | crop-operations.ts:1140 | source-verified | PARTIAL — CM-03 |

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

- **CM-03 (Low, open)** — Service-credit watermark is field-year, not a general once-per-crop guard

## Stage verdict

Stage 12 verdict: fail-closed; service-credit replay guard is field-year scoped.
