# Stage 10 — Sale economics by quality grade

## Claim under audit

Verify grade discounts, settledLotPriceCents and contract fallback across outlets.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `sell_spot`, `sell_direct`, `sell_product` |
| Registration + availability predicate | market registry |
| Handler | market-sale-paths.ts#settledLotPriceCents:205; elevator.ts#buildSettlementTicket:871 |
| Engine mutation | Cash/receivable/inventory mutate |
| Scheduler / Night caller | Night settlement |
| Persisted state + invariants | Ledger postings |
| Observation / alert | Sale result reports grade/price |
| Ledger / NAV settlement | postLedgerEntry once |
| Exact source symbols | market-sale-paths.ts:128-129,205-290; grade-discounts.ts:21-65 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | All outlets read persisted grade | market sale paths | source-verified | PASS |
| 2 | Caller price ignored | settledLotPriceCents market+lot truth only | source-verified | PASS |
| 3 | Prompt 20,000¢/t figure stale | alfalfa.json:46 | source-verified | GAP — AF-02 |
| 4 | 0.8 fallback for unsigned alfalfa lot | timing-curves.ts:1012,1036 | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | AF-02 |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **AF-02 (Medium, open)** — Base price is 15,000¢/t in catalog, 20,000¢/t in the prompt

## Stage verdict

Stage 10 verdict: sale integrity live; prompt price figure stale.
