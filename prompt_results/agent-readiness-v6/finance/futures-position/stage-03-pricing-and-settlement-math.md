# Stage 3 — Pricing and settlement math — futures position

Verdict: **Functional**. `futuresSettlementEntries` pays `max(0, margin+P&L)` and books losses past margin to `accounts_payable`; prices come from market truth. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Settlement pays non-negative cash | source-verified | `market-system.ts#futuresSettlementEntries` | present |
| Losses past margin to accounts_payable | source-verified | same | present |
| Mark from state, not caller | source-verified | market price resolver | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `close_position`, Night settlement |
| Exact schema | no caller settlement amount |
| Registration / availability | markets domain |
| Handler | closes at engine mark |
| Engine mutation | `futuresSettlementEntries` posts cash/payable |
| Scheduler/Night caller | Night market-system pass |
| Persisted state / invariants | position status, ledger |
| Observation / alert | P&L readout |
| Ledger / NAV settlement | one settlement posting |
| Exact source symbols | `futuresSettlementEntries` |
| Evidence class | source-verified |

## Findings raised here
None.
