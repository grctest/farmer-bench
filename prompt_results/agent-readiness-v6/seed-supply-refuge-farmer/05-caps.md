# Stage 5 — Caps (category stock caps, positive safe-integer quantities, on-hand + incoming, honest buffer limits)

**Run context:** source-only re-audit; seed/rulesetId/opening scenario = N/A (no run), horizon = 365 days. Runtime behavior **not re-probed**. All claims **source-verified** unless labelled otherwise.

**Stage verdict: Fully functional (with caveat SS-08).** Category caps, engine-derived fill, positive safe-integer quantities, persisted-stock capping, and on-hand/incoming disclosure are all live. The "honest buffer" caveat is that the neutral standing factor silently reduces every fill to 90%, which is a disclosure problem rather than a cap failure.

## Evidence matrix

| Claim | Class | Source evidence | Gate |
|---|---|---|---|
| Category caps published | source-verified | `input-market.ts#INPUT_STOCK_CAPS` (`:274-285`), `seed: 20_000_000`; other categories bounded. `market-input-quote.ts:136-142` uses the same cap for `capUnits` | Exposed |
| Fill is engine-derived, not caller-forged | source-verified | `placeInputOrder:676-694`: `cap = INPUT_STOCK_CAPS[category]`, `orderStock = min(cap, persistedStock)`, `stocked = min(quantity, inputAvailability(orderStock, quantity, supplierScore/100))`. Caller `supplierStockUnits` ignored + echoed (`:682-683, 1021`) — **SS-04 resolved** | Effective |
| `supplierOrderFill` and `inputAvailability` bound quantity | source-verified | `supplierOrderFill` (`:144-172`) returns OK/PARTIAL_FILL/STOCK_OUT against stock+availability; `inputAvailability` (`:176-183`) applies reputation factor; `supplierConstrainedQuantity` (`:186-206`) validates percentage | Effective |
| Positive safe-integer quantity enforced at order and planting | source-verified | `placeInputOrder:617-623` (`Number.isSafeInteger(quantity) && quantity > 0`); `requireSeedInventoryForPlantOrder:1440-1455` (`seedUnits` whole-number > 0) | Executed |
| On-hand + incoming + cap disclosed before ordering | source-verified | `inputMarketQuote.onHand` (`:202-204`), `.inTransit` (`:205-208`), `.capUnits` (`:201`), `.available` (`:212`), `.etaTick` (`:211`); `get_input_market` publishes it all (`markets.ts:2070`) | Observable |
| Buffer/hoarding limit is the cap, not a per-agent quota | source-verified | `INPUT_STOCK_CAPS` is per product category and shared; no per-agent holding cap exists beyond the 20M seed cap; `mintOrderedSeedLot` mints one lot per order id (`:851-852, 857-877`) | Effective |
| Persistent stock authority | source-verified | `state.extendedSystems.inputMarket.stock` is the persisted supplier stock; both quote and order read it (`market-input-quote.ts:138-142`, `input-market.ts:677-681`) | Effective |
| Neutral standing silently enforces a 0.9 fill | source-verified | `inputAvailability(20M, q, 0.5)` = `0.9·q` → `PARTIAL_FILL` on every seed order at default score 50 (`input-market.ts:176-183, 686-694, 977`); quote `available` = `0.9 × capUnits` (`market-input-quote.ts:143-149`) | Effective — **hidden** (SS-08) |

## Complete trace

- **Public tool/action + exact schema.** `get_input_market` (stage 1) exposes `capUnits`, `onHand`, `inTransit`, `available`, `rationingPct`, `etaDay`/`etaTick`. `order_input` accepts `quantity`/`qty`, optional `supplierStockUnits`/`supplierStock` (ignored + echoed), `deliveryDay`, and returns `requestedQuantity`/`fulfilledQuantity` and `supplierStockUnits: orderStock` (the cap-clamped stock authority); the named `capUnits` field is published by `get_input_market`, not by the order result. `cancel_input_order` refunds prepaid capital.
- **Registration/availability.** `INPUT_STOCK_CAPS` is a module constant with no tool gating; `order_input`/`get_input_market` are admitted as in stages 1–2. No placeholder.
- **Handler.** `inputs.ts:167-172` parses `quantity`/`qty`; `placeInputOrder:617-623` validates; `:676-751` applies cap → persisted stock → standing → rationing → substitutes; `:813-849` costs the filled quantity and checks cash.
- **Engine mutation.** Only the fulfilled quantity is charged and scheduled (`placeInputOrder:813-920`); the unfilled remainder is never charged. `deliverDueInputOrders:1050-1135` materialises the filled quantity as an inventory lot. `revalidateSupplyShockExposure` can later reduce/refund pending rows (stage 4).
- **Scheduler/Night caller.** Morning delivery via `market-system.ts:987` → `deliverDueInputOrders`; seed consumption at plant binding via `registry-work-order-planting.ts:1673`/`scheduler/index.ts:1448` (stage 2, SS-01 resolved).
- **Persisted state/invariants.** `state.inventory` lot quantities are non-negative (`consumeSeedInventoryForPlantOrder:1521-1527` clamps at 0 and filters); `invariants.ts:263` rejects non-safe-integer/non-negative inventory values; `:1399-1400` scheduled id uniqueness; `:1614-1624` scheduled amount/due-day safety.
- **Observation/alert.** Quote fields listed in matrix; `INPUT_ETA_REVISED` on any short fill (`inputs.ts:429-470`); `SEED_INVENTORY_SHORTAGE` on active plant orders without real seed (`input-market.ts:1574-1621`) with `enablingTool: order_input`.
- **Ledger/NAV settlement.** Cost = `unitPriceCents × fulfillable` (`:813`), deposit = 10% inside that total (`:1011`); no charge for unfilled units. Inventory value = prepaid amount at delivery (`:1103-1113`), carried in NAV inventory bucket plus prepaid for in-transit (`scoring.ts:812-814, 1064`).
- **Exact source symbols.** `INPUT_STOCK_CAPS`; `supplierOrderFill`; `inputAvailability`; `supplierConstrainedQuantity`; `placeInputOrder`; `market-input-quote.ts#inputMarketQuote`; `cancelInputOrder`; `deliverDueInputOrders`; `consumeSeedInventoryForPlantOrder`.

## Guard paths and recovery

- Over-cap or out-of-stock order → `STOCK_OUT` with reason (`:695-704, 741-751`); partial → `PARTIAL_FILL` with `fulfilledQuantity` and ETA notice. No silent overcharge.
- Non-safe/non-positive quantity → `VALIDATION_ERROR` (`:617-623`); invalid forward day → `VALIDATION_ERROR` (`:884-891`).
- To hold a real buffer, the agent must order ≈ N/0.9 units because of the standing fill (SS-08); the cap is far above any routine order so it is not itself binding for seed.

## Finding pointer

SS-08 (Medium) — see [findings-and-fixes.md](findings-and-fixes.md). Caps themselves pass every applicable gate.
