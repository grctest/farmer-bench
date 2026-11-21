# Stage 5 - Caps

**Do stock caps bound hoarding, and do they shape a buffer strategy?**

## Intended behavior

`lat.md/machinery-labor.md#Inputs and upkeep` names `INPUT_STOCK_CAPS` as the bound on input hoarding and says inputs are exposed to shocks and strikes. The intended loop: an agent may build a seed buffer, but a published cap prevents unlimited forward buying, and partial fills under a shock force a smaller order.

## What works now (probe/code verified, seed 1)

- `INPUT_STOCK_CAPS` is published with `seed: 20_000_000` and per-category caps for fertilizer, crop protection, feed, fuel, etc. (`src/farmbench/engine/input-market.ts#INPUT_STOCK_CAPS:234-245`).
- `placeInputOrder` applies the cap to the requested quantity before any shock math: `orderStock = min(cap, supplierStockUnits ?? cap)`, `stocked = inputAvailability(orderStock, quantity, 1)` (`input-market.ts:536-557`), then shock rationing and bulk pricing operate on the fulfilled quantity (`:581-659`). `supplierOrderFill` (`:105-133`) and `supplierConstrainedQuantity` (`:145-166`) implement the bounded fill arithmetic.
- An explicit `supplierStockUnits`/`supplierStock` argument is accepted by the tool (`src/farmbench/tools/registry/inputs.ts:228-232`). Probe: `quantity:100, supplierStockUnits:30` returned `fulfilledQuantity:30` with `PARTIAL_FILL` semantics and a 30-seed lot; an uncapped order of the same size filled 100.
- Bulk tiers are chargeable only on the filled quantity (`input-market.ts:651-659`), so a short fill also shortens the discount - the economics compose correctly.

## What is broken or missing now

- **F-07 (Medium): the seed cap cannot bind realistic play.** `seed: 20_000_000` is far above any 365-day seed need (a 40-acre corn crop at ~33,500 seeds/ac needs ~1.34M seeds, still below the cap but within an order of magnitude; typical orders are tens of thousands). In probes, 100-200 seed orders filled in full at 1 cent each, so the cap never shaped a decision. The comment at `input-market.ts:229-233` itself says caps "sit far above routine orders so only bulk forward buys can trigger a seeded partial fill; calibration is open."
- The only way to see a partial fill is to **supply your own** `supplierStockUnits` argument; the catalog exposes no per-supplier stock position, and `get_input_market` does not publish one (F-06). A real stock-out is therefore agent-supplied fiction rather than a world state.
- Because a shortage does not block planting (F-01), a partial fill simply means paying a slightly different provisional price; it does not force a buffer strategy. The "hold buffer stock within caps" edge has no consequence.
- Supplier strikes/rationing that would genuinely cap seed supply cannot fire (F-02), so caps are the only limit and they never engage.

## Exact fixes

1. Replace `INPUT_STOCK_CAPS.seed` (`input-market.ts:235`) with a sourced, season-scale cap and add a regression asserting that a routine forward buy at seed 1 fills below the cap only when a real supplier constraint exists.
2. Surface the applied cap and supplier stock through `get_input_market` (F-06) and include `capCents`/`capUnits` in the `order_input` result so the agent can plan a buffer against a visible ceiling.
3. With F-01 fixed (shortage blocks/queues planting), a partial fill becomes a real reason to order earlier or split suppliers; verify that path end to end.
