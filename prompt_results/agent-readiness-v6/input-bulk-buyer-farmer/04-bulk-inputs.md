# Stage 4 — Bulk inputs (`order_input` for fertilizer and chemicals: quantity aliases, bulk discounts, stock caps, partial fills, delivery scheduling, prepaid settlement)

**Stage verdict: Fully functional for fertilizer and crop-protection chemicals (F-01/F-06 remain when the ordered product is diesel).** The route is exposed, reachable, executed, effective, observable and durable. Supplier stock overrides from callers are ignored; the persisted stock seam and category caps are authoritative. The generated provider schema admits every handler alias — the historical S9 schema-parity concern no longer reproduces (see `verification.md`).

## Gate assessment

| Gate | Status | Evidence (class) |
|---|---|---|
| Exposed | Pass — one `order_input` entry (order 51, domain `inputs`, phase `M/A/E`); the generated closed schema admits all handler aliases (`item`, `qty`, `quantity`, `supplier`, `supplierStockUnits`, `variety`, `varietyId`, `deliveryDay`/`delivery_day`/`deliverDay`, seed-lot keys, refuge keys) via `tools/input-schema-fallbacks.json#tools.order_input` → `TOOL_ARG_KEYS_BY_NAME` → `fallbackArgKeysFor`. | source-verified `inputs.ts:154-164`; `input-schema-fallbacks.ts:297-300,1401-1420`; `schema-extras.ts:17-42` |
| Reachable | Pass — no domain prerequisite; `supplier_id`/`product` from catalog; cash gate (`:840-849`); COD/credit-rating gate (`:376-394,419-428`); refuge attestation for seed (`:327-344`). | source-verified |
| Executed | Pass — `invokeTool` → `placeInputOrder` with catalog product/supplier and normalized args; `quantity` validated as positive safe integer (`:617-623`). | source-verified `inputs.ts:165-486`; `input-market.ts:596-624` |
| Effective | Pass — supplier bulk tier applied to the **fulfilled** quantity (`:804-812`), catalog-derived unit price, shock/standing/macro applied; partial fills report `requestedQuantity`/`fulfilledQuantity`/`rationingPct`. | source-verified |
| Observable/recoverable | Pass — `INPUT_ETA_REVISED` notice on a rationed short fill (`inputs.ts:429-471`), `cancel_input_order` refunds prepaid (`:497-511`), `get_input_market` shows `etaTick`/`inTransit`; `supplierStockUnits` echoed ignored. | source-verified |
| Settled/durable | Pass — prepaid `prepaid_expenses`/`cash` at order, inventory lot at delivery, unique `PO-*`/`L-PO-*` IDs, NAV counts inventory and prepaid. | source-verified `input-market.ts:851-933,1050-1135`; `scoring.ts:765-814` |
| Repeatable/economical | Pass for fertilizer/chemicals; **fails for diesel** (F-01) and the 2,000 L cap is bypassed (F-06). | source-verified |

## Complete trace

- **Public tool / exact schema:** `order_input` (order 51, `domain:'inputs'`, `action:'order_input'`, phase `M/A/E`), description promises next-morning delivery and `dueDay`/`etaTick` (`inputs.ts:155-164`). Schema from `inputActionSchema('order_input')` = `schemaWithExtraArgs(name,'inputs', READ_ONLY_IGNORED_ARG_KEYS→readOnly)` (`inputs.ts:56-67`; `schema-extras.ts:17-42`), whose keys come from `fallbackArgKeysFor('order_input')` (`input-schema-fallbacks.ts:1401-1420`). Handler reads: `product`/`item`, `quantity`/`qty`, `supplier`/`supplier_id`, `variety`/`varietyId`/`variety_id`, `deliveryDay`/`delivery_day`/`deliverDay`, `supplierStockUnits`/`supplierStock`, refuge and seed-lot keys (`:167-418`). The generated per-tool table `tools/input-schema-fallbacks.json#tools.order_input` includes every one of these aliases; `TOOL_ARG_KEYS_BY_NAME = {...raw.tools, ...}` (`input-schema-fallbacks.ts:297-300`) feeds the fallback resolver, so schema parity holds and historical S9 does not reproduce.
- **Registration / availability:** single entry in `inputsToolEntries`, spread into `TOOL_REGISTRY` (`tools/registry.ts:61,197`); uniqueness asserted (`:908-917`); `'M/A/E'` gating via `toolsForPhase` (`:1037-1039`).
- **Handler:** `inputs.ts:165-486` — resolves catalog product (`context.catalog.products.products`) and supplier policy, optional variety premium path (`:187-263`), refuge attestation (`:290-344`), COD gate (`:376-394`), then `placeInputOrder(...)` with seed, deliveryDay, stock and seed-lot options (`:395-418`); maps `INSUFFICIENT_FUNDS`→`COD_REQUIRED` when COD (`:419-428`); emits `INPUT_ETA_REVISED` on short fill (`:429-471`).
- **Engine mutation (`placeInputOrder`):** quantity guard (`:617-623`); supplier offers category (`:624-634`); lead days 1/7/3 by `supplier.delivery` (`:655-660`); `INPUT_STOCK_CAPS[product.category] ?? MAX_SAFE` with persisted stock seam and **caller `supplierStockUnits` ignored** (`:676-694`, `:1021`); seeded strike (`:705-727`); active shocks → rationing + substitutes (`:728-751`); shock/shock-multiplier/standing price (`:752-803`); highest qualifying bulk tier on `fulfillable` (`:670-672,804-812`); gross/discount/cost safe-integer checks (`:813-849`); cash check (`:840-849`); forward or lead-time due date (`:879-906`); scheduled `kind:'input_delivery'` with `inventoryLotId` (`:907-920`); balanced `prepaid_expenses`/`cash` ledger posting (`:921-933`); standing debit (`:978-986`); data includes `etaTick`, `commodityMovePct`, `macroCouplingReadout`, `requestedQuantity`, `fulfilledQuantity`, `supplierStockUnits` (`:990-1022`).
- **Supplier bulk tiers:** `chemical_dealer` and `coop_standard` at 10/25/50 units → 4%/7%/10% (`manifest.json:61-73,84-97`); `fuel_terminal` 500/1,000 units → 2%/5% (`:117-126`). `bulkDiscountCents` = `round(unitPrice * quantity * rate)` (`input-market.ts:259-267`). IB-03 resolved.
- **Stock caps:** `INPUT_STOCK_CAPS` (`input-market.ts:274-285`) — fertilizer 1,000,000; crop_protection 50,000; fuel 50,000; seed 20,000,000. Caps bound one order; they do **not** bound on-hand + incoming holdings (F-06-adjacent; historical F-08). Category cap is applied to both read (`market-input-quote.ts:136-149`) and mutation (`input-market.ts:676-694`).
- **Scheduler/Night caller:** `createMarketSystem.run` uses `completedClock` and returns `deliverDueInputOrders(next)` on morning completion (`market-system.ts:439-440,987`); `deliverDueInputOrders` (`:1050-1135`) posts `inventory`/`prepaid_expenses`, appends the lot, removes the scheduled item, and notices late deliveries. For diesel, the minted lot has **no `fuelGrade`** — F-01.
- **Observation / alert:** `get_input_market` shows on-hand, in-transit, ETA, available, rationing, substitutes, shock ids; `market-input-read.ts#inputMarketExtras` publishes `inputOrdersInTransitCents` and seed-shortage alerts (`lat.md/marketing-channels.md:115,121`; `input-market.ts#inputOrdersInTransitCents:1142-1146`); `INPUT_ETA_REVISED`, `INPUT_DELIVERY_LATE`, `SEED_REFUGE_SHORTFALL` notices. `logistics.pendingInputs` undercounts (OBS-01, stage 1).
- **Invariants:** unique inventory-lot and scheduled-item IDs (`invariants.ts:1374-1401`); `inputMarket.stock` validated non-negative finite (`invariants-extra.ts:2744-2756`); no cap invariant for yard diesel.
- **Ledger / NAV:** `postLedgerEntry` (`ledger.ts:150`); inventory valued at `lot.valueCents` and `prepaid_expenses` counted in NAV (`scoring.ts:765-814,1922`). Prepaid input cash is not double-counted as a payable (relevant to F-07).

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `order_input` is the sole input-order tool, catalog-priced, next-morning | `inputs.ts:154-164`; `lat.md/tool-catalog.md:82` | source-verified |
| Quantity/price aliases are handled; caller stock override is ignored | `inputs.ts:167-172,404-408`; `input-market.ts:682-683,1021` | source-verified |
| Supplier bulk tiers and partial fills are engine-authoritative | `manifest.json:61-73,84-97,117-126`; `input-market.ts:670-672,804-812,977` | source-verified + committed-artifact |
| Prepaid settlement and unique IDs survive delivery | `input-market.ts:851-933,1050-1135`; `invariants.ts:1374-1401` | source-verified |
| Provider schema admits all handler aliases (S9 no longer reproduces) | `input-schema-fallbacks.json#tools.order_input` lists `item`, `qty`, `supplier`, `variety`, `deliveryDay`, seed-lot keys; `input-schema-fallbacks.ts:297-300,1401-1420` | source-verified |
| Ordered diesel is ungraded and unburnable | `input-market.ts:907-920,1050-1135`; `machinery-logistics.ts:1029-1044` | source-verified (F-01) |
| `supplierOrderFill` has no live caller; fill is inlined | `input-market.ts#supplierOrderFill:144-172` (grep: no invocations) vs `placeInputOrder:691-751` | source-verified (D-01) |
| Category caps do not bound yard diesel against 2,000 L | `input-market.ts:274-285,676-681` vs `machinery.ts#YARD_TANK_CAPACITY_L:1394` | source-verified (F-06) |
| No runtime probe | operator prohibition | not re-probed |

## Findings raised here

- **F-01 (High)** and **F-06 (Low)** when diesel is ordered, and **D-01 (Low)** dead fill helper; see `findings-and-fixes.md`. No schema finding: S9 no longer reproduces.
