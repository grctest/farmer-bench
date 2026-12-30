# 2. Purchase and inventory

## Scope

Verify the purchase tool debits cash once, adds integer units to input
inventory, enforces lead time, and posts nothing on a rejected purchase.

## Reality

- `order_input` (`src/farmbench/tools/registry/inputs.ts:158`) resolves the
  product from `context.catalog` and calls `placeInputOrder`
  (`src/farmbench/engine/input-market.ts:595`).
- `placeInputOrder` rejects a non-positive or non-safe-integer quantity before
  touching state (`quantity must be a positive safe integer`), then rejects an
  unsupported supplier/category, stock-outs, seed refuge gates, and insufficient
  cash — all before any ledger posting.
- The `coop_standard` supplier policy in `products/manifest.json` lists
  `soil_amendment`, `delivery: "next_morning"`, so `leadDays = 1` and the
  scheduled item carries `dueDay = clock.day + 1`.
- The order posts **once**: `prepaid_expenses` debit and `cash` credit for
  `costCents` (`input-market.ts`, ledger block after `scheduled`). The catalog
  price is discounted by the supplier's bulk tier (`>=10/25/50` units →
  4%/7%/10%). For a 40-acre mycorrhizal order: 40 × 2,600 = 104,000¢ gross,
  25-tier 7% discount → 96,720¢.
- `deliverDueInputOrders` (`input-market.ts:1049`, called from
  `market-system.ts:1008`) materialises the lot on the morning tick:
  `inventory` debit / `prepaid_expenses` credit, and the lot gets
  `unit` from the catalog (`acre`) and `valueCents = order.amountCents`. A late
  delivery files an `INPUT_DELIVERY_LATE` notice rather than double-charging.
- Inventory can also be read by `get_inventory`
  (`src/farmbench/tools/registry/observe.ts:478`).

## End-to-end trace (stage 2)

| Gate | Evidence |
|---|---|
| Exposed | `order_input` at order 51, domain `inputs`, phase `M/A/E`, generated closed schema, `providerVisibleTools` includes it. |
| Reachable | No domain prerequisite on `order_input`; `coop_standard` offers `soil_amendment`; starting cash 10,000,000¢ covers a 40-acre order. |
| Executed | `placeInputOrder` validates integer quantity, prices from catalog, debits cash once, schedules delivery at `dueDay = day + 1`. |
| Effective | `deliverDueInputOrders` adds the `acre`-unit lot on the next Morning; ledger moves prepaid → inventory. |
| Observable | `order_input` returns `dueDay`, `etaTick`, `costCents`, `discountCents`, `unitPriceCents`; `get_inventory` lists the lot. |
| Settled | Cash debited once at order; prepaid cleared at delivery; no second cash movement. |
| Repeatable | Scheduled item id `PO-######` from ledger length; lot id `L-PO-######`. |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Integer quantity enforced before posting | `source-verified` | `input-market.ts#placeInputOrder` |
| Cash debited once (prepaid), inventory added on next-morning tick | `source-verified` | `placeInputOrder` ledger block; `deliverDueInputOrders` |
| Rejected purchase returns original state | `source-verified` | all early returns in `placeInputOrder` return `state` |
| Delivered lot uses catalog unit `acre` and carries the paid value | `source-verified` | `deliverDueInputOrders` |
| `soil_amendment` is offered by `coop_standard` | `source-verified` | `catalog/data/products/manifest.json` |
| Supplier bulk discount applies | `source-verified` | `bulkDiscountCents` / `placeInputOrder` |

## Verdict (stage 2)

**Fully functional** (source-verified). Runtime not probed.
