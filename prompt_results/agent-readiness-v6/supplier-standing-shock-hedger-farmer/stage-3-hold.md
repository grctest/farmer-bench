# Stage 3 - Hold

Verdict: **Fully functional** for the scope the engine implements (credit hold).

Goal: a supplier hold blocks procurement with an enabling tool and is cleared only by the documented action.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Hold record | `supplierHoldOnRecord(applications, supplierId?)` (`src/farmbench/engine/credit.ts:920`) over `SUPPLIER_HOLD_PREFIX` entries |
| Block | `creditProductAvailable` refuses `supplier_credit` with reason `SUPPLIER_HOLD` (`credit.ts:805`) |
| Status disclosure | `src/farmbench/tools/registry/finance-credit.ts:280,309` publishes `supplierHold` |
| Clearing tool | `clear_supplier_hold` (`finance-credit.ts:1210`), with `enablingTool` returned on refusal (`:1237,1324`) and a reinstatement fee (`:1354`) |
| Scope | the hold gates the `supplier_credit` product, not cash input orders (`input-market.ts#placeInputOrder` does not read it) | source-verified |
| Once | hold key resolved from the applications seam; clearing posts once |

## Gate results

- Exposed/reachable: pass - both request_credit status and clear tool are registered.
- Executed: pass - clearing removes the hold key and charges the fee.
- Effective: pass - the credit product is unavailable while held.
- Observable: pass - hold key and enabling tool published.
- Settled/durable: pass - persisted on the applications seam.
- Repeatable: pass - a stale filing cannot reissue a cleared hold because the hold is read from persisted entries.

Note (not a finding): cash purchases are not blocked by a supplier hold - that matches a supplier *credit* hold, and `lat.md/finance.md#Credit and debt` describes it under credit products.

No findings at this stage.
