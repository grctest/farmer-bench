# Gate 8 — Valued and refused correctly

**Verdict: Fully functional (source-verified).**

Every sale, processing, donation and collateral outlet consumes the same propagated truth.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `sell_product`, processor delivery, donation/insurance/collateral |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | none (read-only gates) |
| Scheduler / Night caller | n/a |
| Persisted state | herd disease/treatment, lot grade/hold, neighbour standing |
| Observation / alert | `herdDecisionProjection` |
| Recovery action | treat/contain |
| Buyer / disposal gate | `livestockSaleGate`, `lotConsumptionBlock`, `sharedOutletLotBlock`, `communityTermsMultiplier` |
| Ledger / NAV settlement | `postLedgerEntry` |
| Exact source symbol | `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` |
| Evidence class | source-verified |

## Notes
`sharedOutletLotBlock` unifies the consumption outlets (`food-safety.ts:904-923`), and the drift chain
prices buyer terms from persisted standing (`community.ts:893`). The processor's *acceptance* gate
(gate 4 gap) is the one place a caller could pass a stale boolean; the sale gate itself is authoritative.
