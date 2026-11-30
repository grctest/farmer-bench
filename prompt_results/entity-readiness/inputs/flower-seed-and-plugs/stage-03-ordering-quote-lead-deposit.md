# Stage — Ordering, quote, lead time and deposit — Flower seed and plug SKUs — Fully functional

Audited against current `src/` for entity `flower_seed_and_plugs`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| Quote/deposit/cash-on-delivery/bulk discount live | SV | `input-market.ts#supplierQuotedUnitPriceCents/#macroAdjustedUnitPriceCents/#bulkDiscountCents/#SEED_ORDER_DEPOSIT_PCT/#seedOrderDepositCents` | PASS |
| placeInputOrder debits deposit once | SV | `input-market.ts#placeInputOrder` | PASS |
| ETA + deliverDueInputOrders on published lead | SV | `input-market.ts#inputDeliveryEtaTick/#deliverDueInputOrders` | PASS |
| Stock caps / supplier constraint enforce scarcity | SV | `input-market.ts#INPUT_STOCK_CAPS/#supplierConstrainedQuantity/#inputAvailability` | PASS |

## Complete trace

- **Tool**: `order_input` (provider-visible, single registration).
- **Schema**: productId, quantity (integer), supplier, deliveryDay, attested refuge keys admitted.
- **Availability**: Requires catalog product, cash for deposit, supplier stock and supplier policy.
- **Handler**: Quote from source truth; deposit posted once; ETA derived from supplier lead.
- **Mutation**: On-order input state and cash persist; delivery mints inventory on due day.
- **Night**: `deliverDueInputOrders` and `inputDeliveryEtaTick` run in the Night/order lifecycle.
- **State**: Input orders and cash persist across ticks; no caller-supplied price is accepted.
- **Observation**: On-order cash (`inputOrdersInTransitCents`) and lead disclosed.
- **Ledger**: Deposit and cash-on-delivery post once; restocking economics applied.

## Open findings for this stage

- No open finding: every applicable gate passes in current source (source-verified).

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `crops.ts`, `economics.ts`, `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-completion.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
