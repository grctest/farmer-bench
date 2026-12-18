# Stage 2 — Purchase and inventory (biochar)

Result: **fully functional**. All claims **source-verified**; no dispatcher probe.

## Complete trace

| Item | Source evidence | Class |
|------|-----------------|-------|
| Public tool/action | `order_input` (`src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, order 51, domain `inputs`, phase `M/A/E`) | source-verified |
| Schema | `inputActionSchema('order_input')`, closed schema with `product`/`item` aliases and integer `quantity`/`qty` | source-verified |
| Registration/availability | one registry entry; `TOOL_BY_NAME` duplicate guard | source-verified |
| Handler | `src/farmbench/tools/registry/inputs.ts` lines 165–486 — resolves `productId` from the loaded catalog, supplier policy, optional future `deliveryDay`, then calls `placeInputOrder` | source-verified |
| Engine mutation | `src/farmbench/engine/input-market.ts#placeInputOrder`: positive safe-integer quantity (line 617), lead days from supplier delivery (655–660), funds check (840), single balanced posting `prepaid_expenses` debit / `cash` credit (921–933), schedules an `input_delivery` lot with `quantity` and `unit` (907–920) | source-verified |
| Scheduler/Night | `src/farmbench/engine/market-system.ts:987` calls `#deliverDueInputOrders`; `input-market.ts#deliverDueInputOrders` (1050) adds the inventory lot on a morning tick, balance `inventory` debit / `prepaid_expenses` credit (1078–1094), removes the scheduled item (1116) | source-verified |
| Persisted state/invariants | `FarmState.inventory` lot with integer `quantity`, `unit: 'acre'`, `valueCents = order.amountCents`; duplicate lot-id throws (1073–1077); `runTick` → `assertStateInvariants` (`src/farmbench/engine/tick.ts#runTick`) | source-verified |
| Observation/alert | `#inputMarketObservation` and observation input board; revised-ETA notice on short fills (`inputs.ts` 429–470) | source-verified |
| Ledger/NAV | cash debited once at order (not at delivery); `prepaidExpenses` NAV bucket (`src/farmbench/engine/scoring.ts` 902) | source-verified |

## Findings of the check

- Debits cash once: ✔ single ledger posting at order; delivery moves `prepaid_expenses`
  to `inventory`, not a second cash debit.
- Adds integer units: ✔ `placeInputOrder` rejects non-safe-integer/non-positive
  quantity; delivered lot carries the same integer `quantity` and `acre` unit.
- Lead time: ✔ `next_morning`=1, `weekly_slot`=7, else 3 days; forward-buy `deliveryDay`
  validated 1–365 and forced into the future.
- Rejected purchase posts nothing: ✔ every rejection (`VALIDATION_ERROR`,
  `STOCK_OUT`, `INSUFFICIENT_FUNDS`, `UNKNOWN_ID`) returns the original `state`
  before the ledger call.
- Note: `applySoilAmendment` consumes inventory opportunistically when a matching
  `acre` lot with value exists, but the public `apply_soil_amendment` tool does not
  set `requireInventory`, so a cash-only application also succeeds. This is the
  documented cash-fallback path, not a caller-forged price or quantity.

## Evidence matrix (E/R/X/F/O/S/P)

| Gate | Status | Note |
|------|--------|------|
| E Exposed | pass | one `order_input` entry; closed schema |
| R Reachable | pass | catalog/supplier state derived, no forged price |
| X Executed | pass | handler → `placeInputOrder` → scheduler lot |
| F Effective | pass | cash/inventory and NAV buckets change |
| O Observable | pass | input board, ETA notice |
| S Settled | pass | single posting, invariant-checked tick |
| P Repeatable | pass | second order gets a new `PO-…`/`L-PO-…` id |

No findings opened at this stage.
