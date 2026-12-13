# Stage 3 - Hold

A returned payment writes a supplier hold that blocks `request_credit` for the supplier-credit product and is cleared only through `clear_supplier_hold` with a paid reinstatement. The hold is not enforced on `order_input`, so cash procurement proceeds while a hold is on record (SUP-02).

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Hold written | returned-payment handler | `financeCreditToolEntries` | Posts a fee, downgrades the rating, appends `supplier_hold[:<id>]` | Persisted marker in `programsState.applications` | - | `supplierHoldOnRecord` reads it | `RETURNED_PAYMENT` notice names the hold | Fee posted | `src/farmbench/tools/registry/finance-credit.ts:1150-1200`; `src/farmbench/engine/credit.ts#supplierHoldOnRecord`, `#SUPPLIER_HOLD_PREFIX` | source-verified |
| Blocks credit | `request_credit` (`product=supplier_credit`, `supplierId`) | Same | `request_credit` invoke | `creditProductAvailable` prerequisite `supplierHold` -> decision `SUPPLIER_HOLD` | - | - | Denial reason | Nothing posted | `src/farmbench/tools/registry/finance-credit.ts:276-328`; `src/farmbench/engine/credit.ts:679` | source-verified |
| Clear tool | `clear_supplier_hold` (`supplierId`, `all`, `reinstate`) | Order 21.96 | Handler | Removes the hold marker only after a reinstatement marker exists; `reinstate:true` posts `SUPPLIER_REINSTATEMENT_FEE_CENTS` to `professional_fees`/`cash` | - | `EXPLICIT_ALL_REQUIRED` when no supplier id and `all` is not true; `NO_HOLD` when none; `REINSTATEMENT_REQUIRED` before mutation | `SUPPLIER_HOLD_RELEASED` notice | Reinstatement fee | `src/farmbench/tools/registry/finance-credit.ts:1207-1354` | source-verified |
| Does not block procurement | `order_input` | `marketInputToolEntries` | `placeInputOrder` | No `supplierHoldOnRecord` check anywhere in the order path | - | - | - | Order posts normally | `src/farmbench/engine/input-market.ts` (no hold reference) | source-verified |

## Walk decision

- A supplier hold blocks procurement with an enabling tool: **no** - it blocks supplier credit only.
- Cleared only by the documented action: **yes**.
- Fully functional: **partially** (SUP-02).
