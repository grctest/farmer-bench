# Stage 3 - Hold

A supplier hold must block procurement with an enabling tool and be cleared only by the documented action.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `record_returned_payment` and `clear_supplier_hold` are registered (`src/farmbench/tools/registry/finance-credit.ts:1068`, `:1149`). | source-verified |
| Reachable | Pass | Returned payment writes the hold; clear requires the hold and a reinstatement path. | source-verified |
| Executed | Pass | Hold marker written at `finance-credit.ts:1097-1110`; cleared at `:1183-1266`. | source-verified |
| Effective | Pass for supplier credit | `supplierHoldOnRecord` gates `supplier_credit` in `src/farmbench/engine/credit.ts:679`; the read is defined at `:794-806`. | source-verified |
| Observable/recoverable | Pass | `request_credit` returns `supplierHold` and enabling tool (`finance-credit.ts:261-300`); clear names `REINSTATEMENT_REQUIRED` (`:1245-1255`). | source-verified |
| Settled/durable | Pass | Hold and reinstatement markers persist in applications; clearing writes `SUPPLIER_HOLD_RELEASED` (`finance-credit.ts:1258-1285`). | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tool/schema: `record_returned_payment { supplierId? }`; `clear_supplier_hold { supplierId?, all?, reinstate? }`.
- Registration/availability: finance domain, phase `M/A/E`.
- Handler: inline (`finance-credit.ts:1076`, `:1162`).
- Engine mutation: `SUPPLIER_HOLD_PREFIX` markers, credit rating event, reinstatement marker (`finance-credit.ts:1094-1121`, `:1258-1266`).
- Scheduler/Night caller: none; agent-driven.
- Persisted state/invariants: `programsState.applications`.
- Observation/alert: returned-payment notice (`finance-credit.ts:1123-1136`).
- Ledger/NAV: returned-payment fee and reinstatement fee post `fines`/`professional_fees` against cash.
- Source symbol: `src/farmbench/engine/credit.ts#supplierHoldOnRecord`.
- Evidence class: source-verified.

## Stage verdict

**Fully functional at source level for the supplier-credit hold.** The hold is not consulted by cash input ordering; the documented tool text scopes it to new supplier credit. Runtime not re-probed.
