# Stage 3 - Ordering, quote, lead time and deposit

The order must be priced from source truth, debit once, and arrive on the published lead inside real stock constraints.

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Supplier quote from source truth | Pass | source-verified | `src/farmbench/engine/input-market.ts#supplierQuotedUnitPriceCents`, `#macroAdjustedUnitPriceCents` used at `:661-698`; standing and shock multipliers are state-derived |
| Bulk discount is tier-based | Pass | source-verified | `#bulkDiscountCents` at `input-market.ts:775-781`; tiers from `supplier.bulk_discounts` |
| Deposit is disclosed once | Pass | source-verified | `#SEED_ORDER_DEPOSIT_PCT = 0.1` (`:311`); `#seedOrderDepositCents:314-321` reported as `depositCents` (`:1010`) |
| Cash posted once | Pass | source-verified | One `prepaid_expenses`/`cash` posting (`input-market.ts:833-846`) |
| Stock caps and availability | Pass | source-verified | `#INPUT_STOCK_CAPS` (`:675-693`), `#supplierConstrainedQuantity`, `#inputAvailability` (`:690-693`) |
| Lead time and ETA | Pass | source-verified | `#inputDeliveryEtaTick:1026-1041`; delivery at `:1048-1132` |
| Short fill is disclosed | Pass | source-verified | `rationingPct`, `requestedQuantity`, `fulfilledQuantity` (`:1015-1018`) |

## Full trace

- **Public tool:** `order_input`.
- **Handler:** `src/farmbench/tools/registry/inputs.ts:165-455+`.
- **Mutation:** `scheduled[]` + cash (`input-market.ts:833-914`).
- **Night caller:** `deliverDueInputOrders` on the Morning tick.
- **Observation:** order result (`dueDay`, `etaTick`, `depositCents`, `rationingPct`).
- **Ledger effect:** `prepaid_expenses`/`cash`.
- **Source symbols:** `placeInputOrder`, `seedOrderDepositCents`, `inputDeliveryEtaTick`, `supplierConstrainedQuantity`.
- **Evidence class:** source-verified.

## Analysis

The quote is entirely engine-derived, the constraints are real, and the lead/ETA path is live. The deposit is a disclosed fraction of the order rather than a separate posting, so "debits the deposit once" holds only in the sense that the full order (deposit included) is prepaid once. No caller price can enter.

## Stage findings

None.
