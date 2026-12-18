# Stage 9 — Failure modes and recovery

**Result: fully functional** for the seed path. Gates: **E/R/X/F/O/S/P pass.**
Each guard was forced by source inspection (no dispatcher probe).

## Guard matrix

| Forced guard | Specific code | Non-destructive / recovery | Exact source symbol | Class |
|---|---|---|---|---|
| Unknown SKU | `UNKNOWN_ID` | State unchanged; published catalog list is the correction path | `tools/registry/inputs.ts#inputsToolEntries` (173–177) | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` with `requiredCents`/`availableCents`; COD variant names `borrow_operating_line`/`raise_cash` | No ledger/inventory write before the check | `input-market.ts#placeInputOrder` (840–849); `inputs.ts` (419+) | source-verified |
| Stock cap / supplier constraint | `STOCK_OUT` or `PARTIAL_FILL` with `rationingPct`; caller stock echoed in `ignoredArgs` | No posting; quote tool shows same cap | `input-market.ts#supplierOrderFill` (144–172), `#placeInputOrder` (676–751) | source-verified |
| Deposit without delivery | Deposit is inside the single prepaid debit; `inputOrdersInTransitCents` reports it; morning delivery or `INPUT_DELIVERY_LATE` notice | Cash parked as prepaid asset, no expense until planting | `input-market.ts#placeInputOrder` (921–933), `#deliverDueInputOrders` (1117–1131), `#inputOrdersInTransitCents` | source-verified |
| Cancelled order | `OK` with `refundCents`, `feeCents`, `depositForfeitedCents`; notice `INPUT_ORDER_CANCELLED`; standing docked once via marker | Refund only, no inventory minted, balance restored | `input-market.ts#cancelInputOrder` (396–511) | source-verified |
| Wrong-crop lot at plant | `VALIDATION_ERROR` reason `seed lot is not seed-<cropId> seed` | State unchanged; correct `seedLotId` is the retry | `tools/registry-work-order-planting.ts` (1194–1207) | source-verified |
| No seed at plant | `INSUFFICIENT_INVENTORY` / `SEED_INVENTORY_SHORTFALL` with `enablingTool: order_input` | Order stays queued; seed not consumed until bound | `input-market.ts#requireSeedInventoryForPlantOrder` (1458–1470); `scheduler/index.ts` (1465–1475) | source-verified |
| Rejected refuge/identity check | `REFUGE_REQUIRED`, `REFUGE_SHORTFALL` with `requiredRefugePct` and `enablingTool: order_input`; trait lot refusal with enabling tool | Gate before state change; caller acres echoed as ignored when persisted identity exists | `input-market.ts#refugeOrderGate` (1253–1333); `registry-work-order-planting.ts` (1180–1193) | source-verified |
| Stale lot after planting | `ALREADY_CONSUMED` on a second consume; `seedSettled` prevents second expense | No double mint/expense; seam `inputMarketSeedConsumption.workOrderIds` | `input-market.ts#consumeSeedInventoryForPlantOrder` (1495–1505); `registry-work-order-planting.ts#markPlantingSeedSettled` | source-verified |

## Complete trace

- **Public tool/action and schema.** `order_input`, `cancel_input_order`, `create_planting_work_order`, `relicense_seed`, `get_input_market`; all declared in their domain entries with alias-expanded schemas.
- **Registration and availability.** Single registrations; dispatcher rejects undefined values, oversized args and unknown keys before handlers (`tools.md#Dispatcher sessions`).
- **Handler → engine mutation.** Every financial/mutation gate is checked before `postLedgerEntry` or inventory writes; refusals return the original state object.
- **Scheduler/Night caller.** Dispatch re-checks seed availability and posts once; cancellation marker and standing are Night-visible.
- **Persisted state and invariants.** Ledger balanced after every posting; `state.scheduled` removed on delivery/cancel; consumption seam prevents replay.
- **Observation/alert.** Each refusal code is registered (`tool-codes.ts`) and maps to `rejected`/`error` status with an enabling tool; notices disclose cancellations and late deliveries.
- **Ledger/NAV settlement.** No double posting on retry; cancelled orders restore cash minus the published seed fee.
- **Exact source symbols.** As in the guard matrix.

## Gaps surfaced by forcing guards

- A **plug** lot at plant is refused as "not seed-<crop> seed" — correct for
  identity, but it means the plug SKU has no valid plant path at all (FLW-01).
- Cancelling a **plug** order forfeits no deposit because `isSeedProductId`
  excludes plug ids, even though the plug order paid a seed-category deposit
  (FLW-04).
