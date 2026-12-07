# Stage 1 — Identity and terms

**Stage verdict: fully functional** for identity; **partially functional** for the "stored grain" restriction.

The receipt is identified by a real inventory lot id and a state-derived value. A caller-declared value is ignored. The only gap is that the lot is not required to be stored grain.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | `record_warehouse_receipt` registered once at `src/farmbench/tools/registry/finance-credit.ts:1292` (order 21.93), provider-visible through `TOOL_REGISTRY` (`registry.ts:586`, `providerVisibleTools` `registry.ts:778`). Schema is generated; `lotId`/`lot_id` are admitted by `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:794-795`). |
| Reachable | Phase `M/A/E`; no cash, certification or capacity prerequisite. Any inventory lot is accepted. |
| Executed | Handler `finance-credit.ts:1298-1332` → `recordWarehouseReceipt` (`lender.ts:169-189`). |
| Effective | Marker key `warehouse_receipt:<lotId>` (`lender.ts:153-157`) is what `eligibleCollateralFromState` filters on (`lender.ts:236-242`). |
| Observable | Response returns `receiptKey`, `valueCents`, `alreadyFiled`, `enablingTool:'pledge_collateral'` (`finance-credit.ts:1322-1331`). |
| Settled | No cash movement; receipt is an applications marker, persisted in `programsState.applications`. |
| Repeatable | Idempotent: `recordWarehouseReceipt` returns the same state when already filed (`lender.ts:181`). |

## Trace

- Public tool: `record_warehouse_receipt` (`finance-credit.ts:1292`).
- Handler reads `lotId`/`lot_id`, rejects blank (`VALIDATION_ERROR`) and unknown lots (`UNKNOWN_LOT`) at `finance-credit.ts:1300-1311`.
- Engine mutation: appends `warehouse_receipt:<lotId>` to `programsState.applications` (`lender.ts:180-188`).
- Scheduler/Night caller: none needed; synchronous.
- Persisted state/invariant: applications string list; no dedicated invariant for the receipt marker.
- Observation/alert: receipt appears indirectly as `warehouseReceipt` on pledged lots in `buildObservation` (`observe.ts:2900`).
- Ledger/NAV: no ledger effect; value enters the borrowing-base read through `eligibleCollateralFromState` (`lender.ts:233-305`).

## Assessment

Identity is state-bound: the handler echoes `lot.valueCents`, not the caller's `valueCents`/`grainWithReceiptsCents`, and `eligibleCollateralFromState` recomputes from inventory (`finance-credit.ts:1328`, `lender.ts:237-242`). However `recordWarehouseReceipt` only checks that the id exists in `state.inventory` (`lender.ts:176-179`); it does not check product, unit, quantity or storage. See finding WR-01.
