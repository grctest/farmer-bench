# 4. Bulk inputs

**Verdict: Partially functional.** `order_input` is exposed, schema-admitted, reachable and settles prepaid → delivered → consumed correctly, with working supplier tiers, per-order caps, partial fills, forward-buy dates, and cancellation refunds. Neutral-standing orders are always 10% short and falsely labelled as rationed (IB-F07), the supplier stock seam is dead (IB-F12), and the same tool creates ungraded diesel (IB-F01) and bypasses the yard tank cap (IB-F03).

## Scope

Trace `order_input` for fertilizer and chemicals: quantity aliases, supplier bulk discounts, stock caps, partial fills, delivery scheduling, and prepaid/inventory settlement.

## Evidence matrix

| Gate | Requirement | Public surface (schema) | Registration / availability | Handler / engine | Result | Evidence |
|---|---|---|---|---|---|---|
| Exposed | One `order_input` entry, args admitted | `order_input` phase `M/A/E`; schema admits `product`/`item`, `quantity`/`qty`, `supplier`/`supplier_id`, `deliveryDay`/`delivery_day`/`deliverDay`, `supplierStockUnits`, seed-lot args | `registry/inputs.ts#inputsToolEntries` (order 51); one entry | `placeInputOrder` | **Pass** | `source-verified`: schema enumerated; aliases read in handler |
| Reachable | Phase and catalog | M/A/E; no prerequisite | `availableToolsForState` | unknown product/supplier → `UNKNOWN_ID`; wrong variety → `VALIDATION_ERROR` | **Pass** | `source-verified` |
| Executed | Quantity validation | `quantity` positive safe integer | `placeInputOrder` | rejects non-safe/≤0 with `VALIDATION_ERROR` | **Pass** | `source-verified` |
| Effective | Supplier bulk discount | response `discountCents`, `grossCostCents` | `supplier.bulk_discounts` | `tier = reverse().find(fulfillable >= minimum_units)`; `bulkDiscountCents(unitPrice, fulfillable, …)` | **Pass (uses filled qty, documented)** | `source-verified` |
| Effective | Stock caps / partial fills | `capUnits`, `supplierStockUnits`, `fulfilledQuantity`, `PARTIAL_FILL` | `INPUT_STOCK_CAPS` (fertilizer 1,000,000; crop_protection 50,000; fuel 50,000 …) | `inputAvailability(orderStock, quantity, score/100)`; with neutral score 50 → 0.9× | **Partial (IB-F07)** | `source-verified` |
| Effective | Caller stock cannot forge availability | `supplierStockUnits` echoed in `ignoredArgs` | `placeInputOrder` | ignores caller stock; reads `state.extendedSystems.inputMarket.stock` (no writer, IB-F12) | **Pass (caller-safe)** | `source-verified` |
| Effective | Delivery scheduling | `dueDay`, `dueYearIndex`, `etaTick` | `placeInputOrder` | lead 1 day (`next_morning`) or `deliveryDay` (future, roll-over); day-365 order rolls to next year | **Pass** | `source-verified` |
| Settled | Prepaid posting | response `costCents` | `placeInputOrder` | `postLedgerEntry` debit `prepaid_expenses` / credit `cash`; ledger balance re-synced to `finance.cashCents` | **Pass** | `source-verified` |
| Settled | Delivery to inventory | `deliverDueInputOrders` | `market-system.ts` Morning tick | debit `inventory` / credit `prepaid_expenses`; lot value = order cost; duplicate lot throws | **Pass** | `source-verified` |
| Observable | Shortfill notice | `INPUT_ETA_REVISED` | `inputs.ts` handler | emitted for `fulfilled < requested` even when `rationingPct === 100` | **Fail (misleading, IB-F07)** | `source-verified` |
| Recoverable | Cancel and refund | `cancel_input_order` | `input-market.ts#cancelInputOrder` | full refund for non-seed; seed restocking fee; removes `scheduled`; standing −1 | **Pass** | `source-verified` |
| Effective | Consumption | fertilizer work order; spray | `crop-operations.ts` | consumes inventory lots / charges expense | **Pass** | `source-verified` |

## End-to-end trace

| Step | Public tool | Registration & availability | Handler | Engine mutation | Night/morning caller | Persisted state | Observation/alert | Ledger/NAV | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Order | `order_input {product, quantity, deliveryDay?}` | `inputs`, M/A/E, order 51 | `inputs.ts` handler → `placeInputOrder` | `stocked`, `fulfillable`, `unitPriceCents`, `costCents`, `orderId` | — | `scheduled` item `kind:'input_delivery'`, `inventoryLotId`, `supplierId` | `INPUT_ETA_REVISED` on shortfill | prepaid debit / cash credit | `input-market.ts#placeInputOrder` | source-verified |
| Deliver | `get_input_market` (read) / morning tick | — | `deliverDueInputOrders` | adds inventory lot, removes scheduled item | `market-system.ts` morning tick line 1008 | `inventory[]`, `prepaid_expenses` cleared | `INPUT_DELIVERY_LATE` if missed | inventory debit / prepaid credit | `input-market.ts#deliverDueInputOrders` | source-verified |
| Consume | `create_work_order` (fertilizer) / `spray_field` | work-order/spray registries | crop operations | consumes lot, posts expense | scheduler/machinery | inventory reduced | work status | expense posting | `crop-operations.ts#applyFertilizerWorkOrder` | source-verified |
| Cancel | `cancel_input_order {orderId}` | `inputs`, M/A/E | `cancelInputOrder` | refund | — | scheduled removed, standing −1 | `INPUT_ORDER_CANCELLED` | cash debit / prepaid credit (fee to marketing) | `input-market.ts#cancelInputOrder` | source-verified |

## Findings in this stage

- **IB-F07 (Medium)** — 10% neutral-standing shortfall + misleading `INPUT_ETA_REVISED` notice.
- **IB-F12 (Low)** — `extendedSystems.inputMarket.stock` read but never written.
- **IB-F01 / IB-F03 (High)** — `order_input` accepts `diesel` and creates an ungraded lot, bypassing the yard tank cap and delivery fee.

## Arithmetic notes (source-derived)

- Neutral supplier score 50 → `0.8 + 0.2×0.5 = 0.9`: ordering 1,000 lb fertilizer returns `fulfilledQuantity: 900` and `code: PARTIAL_FILL`.
- `coop_standard` tier 50 units → 10% discount. Because the tier tests `fulfillable`, an agent must order ≈56 units to receive 50 and reach the top tier.
- `INPUT_STOCK_CAPS.fertilizer = 1,000,000` lb; an 18,000 lb year of N is well inside, so the cap is only reachable by very large forward buys.

## What was not verified

- No fixed-seed dispatcher probe was run; the actual seed-1 quote and fill quantities are not claimed.
