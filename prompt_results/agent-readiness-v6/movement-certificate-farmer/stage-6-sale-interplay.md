# Stage 6 — Sale interplay

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do `cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock action=auction|processor_delivery|sell` and `sell_product` enforce certificate, standstill, quarantine, withdrawal and deadstock gates with all-outlet parity and a named recovery tool?

## Trace

| Element | Value |
|---|---|
| Gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool` |
| Herd scope | `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` (1706) |
| Outlets | cull (`animal-care.ts`), auction/processor/sell (`registry-livestock-depth.ts`), `send_to_processing` (`markets.ts`), `process_livestock`, `sell_product`
| Certificate | `certificateForHerd` checked by the gate for departures
| Rollback | rejection returns original state
| Persisted state | head/value removal only after gates
| Ledger/NAV | proceeds post once
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
