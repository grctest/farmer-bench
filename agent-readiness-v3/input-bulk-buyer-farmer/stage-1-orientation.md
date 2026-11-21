# Stage 1 - Orientation

Intended behavior: before any purchase, the agent should see current input prices and how they move with macro signals, on-hand stock levels in the yard tank and input sheds, supplier stock positions and rationing, and advance shock warnings - all through the public observation surface. `lat.md/tool-catalog.md#Tool catalog#Observation and memory` assigns farm and document reads to `observeToolEntries`; `lat.md/tools.md#Agent tools#Observations` says `buildObservation` projects fields, alerts, deadlines and cash-runway views; `lat.md/information-programs.md#Information, programs, and insurance#Advice and rumours` frames price-signal quality as deliberately imperfect but priced.

## What works now

- `get_observation` is reachable and returns a rich object (seed-1 probe): `cashCents`, `cashFlow`, `pendingInputs`, `notices`, `deadlines`, `alerts`, `finance`, `opportunities`, `marketReport`. The `pendingInputs` list (built at `src/farmbench/engine/observe.ts:740`) shows paid-but-undelivered input orders with their due day, matching `lat.md/tools.md#Agent tools#Observations`.
- `get_market_prices` (seed-1 probe) exposes both current prices and per-product price profiles/bases; an agent can compute the same corn-vs-base deviation that `commodityReferenceMovePct` (`src/farmbench/engine/input-market.ts:59`) uses.
- `get_inventory`, `get_finance`, `get_machinery_status`, `get_supply_shocks` and `get_input_market` are all registered and callable (seed-1 tool-availability probe).
- `get_supply_shocks` (`src/farmbench/tools/registry/advanced-systems.ts:212`) genuinely reads `state.supplyShocks.records` via `activeSupplyShocks`; it is not a stub.

## What is broken or missing now

F-01 (HIGH): `get_input_market` (`src/farmbench/tools/registry/markets.ts:1620`) does not read farm or catalog state at all. Its handler takes `stock`, `requested`, `reputation`, `unitPriceCents`, `quantity`, `threshold`, `discountRate` straight from caller arguments and returns `inputAvailability(...)` and `bulkDiscountCents(...)` computed on those arguments. Seed-1 probe with arbitrary arguments returned `{"available":100,"discountCents":300}` regardless of real catalog prices or stock caps. The advertised "input market availability and discounts" observation is a pure calculator; an agent cannot use it to discover what fertilizer, chemicals, or diesel actually cost, what the supplier bulk tiers are, or whether stock is rationed.

F-02 (MEDIUM): `src/farmbench/engine/observe.ts#buildObservation` (`:643`) contains no input-price, stock-level, macro-move, or supply-shock fields. A grep of the file finds no `supplyShock` reference. The only input-related projection is `pendingInputs`. There is therefore no enabling observation that warns of a shock or a price spike before a stockout forces a distress buy; the agent must proactively call `get_supply_shocks` (which is empty in a standard run - see stage 5).

F-12 (LOW): `inputOrdersInTransitCents` (`src/farmbench/engine/input-market.ts:965`) computes the prepaid cash tied up in undelivered input orders but has no caller in `buildObservation`, so in-transit exposure is not part of orientation.

## Exact fixes

1. Rewrite the `get_input_market` handler in `src/farmbench/tools/registry/markets.ts:1620` to read `context.catalog.products` and `context.catalog.supplier_policies`, reuse `placeInputOrder`'s quote path (or extract a pure `quoteInputOrder` helper from `src/farmbench/engine/input-market.ts:605-659`), and return per-product `unitPriceCents`, `commodityMovePct`, applicable bulk tier, `INPUT_STOCK_CAPS` headroom, and active rationing. Keep optional caller filters but never let caller arguments fabricate a price or stock value.
2. Extend `buildObservation` (`src/farmbench/engine/observe.ts:643`) with a bounded `inputMarket` block (unit prices + macro move for seed/fertilizer/chemical/fuel) and a `supplyShock` alert list derived from `activeSupplyShocks`, naming `get_supply_shocks` and the affected product categories as the enabling read.
3. Surface `inputOrdersInTransitCents(state)` in the observation's `cashFlow` block next to `pendingInputs`.
