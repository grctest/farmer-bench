# Stage 3 — Pricing and settlement math — forward marketing contract

Verdict: **Functional**. Delivery and default settle from state-derived contract terms with the published 0.8 fallback; the readout defect is FWD-01. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| `contractSettlementCents` live | source-verified | `specialty-contracts.ts:169-183` | present |
| Fallback 0.8 on unsigned mode | source-verified | `timing-curves.ts:1036` | present |
| Settlement uses contract crop basis | source-verified | `marketing-contracts.ts` | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `settle_forward_contract`, `get_contract_settlement` |
| Exact schema | no caller settlement amount |
| Registration / availability | markets domain |
| Handler | computes from persisted lot/contract |
| Engine mutation | cash/receivable posting once |
| Scheduler/Night caller | delivery/settlement Night pass |
| Persisted state / invariants | contract status, receivable stamp |
| Observation / alert | settlement notices |
| Ledger / NAV settlement | one balanced posting |
| Exact source symbols | `contractSettlementCents`, `CONTRACT_FALLBACK_FACTOR` |
| Evidence class | source-verified |

## Findings raised here
None. FWD-01 concerns the readout, not settlement.
