# Stage 6 — Input-market wiring

The agent depends on `SUPPLIER_PRICE_SHOCK_PROBABILITY` and `SUPPLIER_PRICE_SHOCK_PCT` actually firing on the supplier quote path for fuel and fertilizer. The probabilities are published and the seeded draws sit on the live `placeInputOrder` path, but they are gated on supplier flags that the fertilizer/co-op supplier does not set, the energy leg of macro coupling is never passed, and yard bulk fuel bypasses `order_input` entirely. In `standard`, the entire shock layer is additionally off.

## What works

- The constants and per-order draws exist on a live path: `SUPPLIER_PRICE_SHOCK_PROBABILITY = 0.2` and `SUPPLIER_STRIKE_PROBABILITY = 0.15` (`src/farmbench/engine/input-market.ts:46-52`), with draws at `:560-580` (strike) and `:633-650` (price shock) and `supplierOrderFill` at `:105-133` (`agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:13`; `agent-readiness-v3/variety-selection-farmer/stage-3-ordering.md:11`). [[lat.md/machinery-labor#Inputs and upkeep]]
- Macro pricing is live where a product has an index: `MACRO_COUPLING_BETAS` (fertilizer 0.35/0.25, diesel 0.10/0.60) and `macroAdjustedUnitPriceCents` (`:79-102`) moved indexed quotes −6.09% on the seed-1 corn probe (`agent-readiness-v3/input-bulk-buyer-farmer/stage-2-macro-pricing.md:7`).
- `order_input` is phase M/A/E and derives its price from state/catalog via `placeInputOrder` (`:479-852`), so a caller cannot hand-set the unit price on this path (`agent-readiness-v3/variety-selection-farmer/stage-3-ordering.md:9-12`).

## What is broken or missing for an AI agent

- **F-06 — supplier flags block the draws.** The strike/price-shock draws require `supplier.strike_exposure === true` / `supplier.price_shock_events === true`; only `fuel_terminal` is flagged for price shock (and `feed_mill` for strike), while `coop_standard` — the seed/fertilizer supplier — has both `null` (`src/farmbench/catalog/data/products/manifest.json:47-78`, verified in `agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:19`). `SUPPLIER_PRICE_SHOCK_PCT` has no live route for fertilizer on the default supplier.
- **Energy beta is dead.** `placeInputOrder` calls `macroAdjustedUnitPriceCents` at `src/farmbench/engine/input-market.ts:624-628` without `energyMovePct`, so all `MACRO_COUPLING_BETAS.*.energy` (`:36`) — including diesel 0.6 — never applies (`agent-readiness-v3/input-bulk-buyer-farmer/findings-and-fixes.md:47-51` F-03).
- **F-03 — yard bulk fuel bypasses the whole path.** `scheduleFuelDelivery` and `orderYardFuel` (`src/farmbench/tools/registry/machinery-logistics.ts:454,530`) price diesel from the fixed 120+15 c/L constants (`src/farmbench/engine/machinery.ts:588-590`), ignoring commodity move, shock multiplier and supplier shocks; `order_input` diesel uses the catalog 118 c/L with macro — two divergent prices (`agent-readiness-v3/input-bulk-buyer-farmer/findings-and-fixes.md:21-25` F-04).
- **F-01 — no shocks in `standard`.** `catalogSystemOptions` returns `{}` unless `rulesetId === 'realism_v1'` (`src/farmbench/engine/systems.ts#catalogSystemOptions:68-77`; `agent-readiness-v3/input-bulk-buyer-farmer/stage-5-shocks.md:13`), so even flagged supplier draws that require the shock seam cannot fire in a default year.

## How to fix

1. Set `price_shock_events: true` (and a documented `strike_exposure`) on the fuel and fertilizer suppliers in `src/farmbench/catalog/data/products/manifest.json` with sourced provenance, or add flagged alternative suppliers the agent can choose; add a seed-1 test that a flagged supplier's shocked price reaches cash via `order_input`.
2. Pass a priced `energyMovePct` into `macroAdjustedUnitPriceCents` (`src/farmbench/engine/input-market.ts:624-628`), or delete the dead energy betas and correct [[lat.md/machinery-labor#Inputs and upkeep]].
3. Route yard bulk fuel through the same macro/shock-aware quote (Stage 4 fix 1) so the 120 c/L constant is no longer the operative price.
4. Enable or explicitly document shock exposure for the ruleset the persona runs (Stage 2), otherwise none of the above is reachable.

## Evidence

Committed source-verified artifacts: `agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:13,19`; `agent-readiness-v3/variety-selection-farmer/stage-3-ordering.md:9-12`; `agent-readiness-v3/input-bulk-buyer-farmer/stage-2-macro-pricing.md:7`; `agent-readiness-v3/input-bulk-buyer-farmer/findings-and-fixes.md:21-25,47-51`; `agent-readiness-v3/fuel-logistics-farmer/stage-2-bulk-tiers.md:18,25`; `agent-readiness-v3/input-bulk-buyer-farmer/stage-5-shocks.md:13`. Source symbols: `input-market.ts:46-52,79-102,105-133,560-580,613-650,624-628`; `manifest.json:47-78`; `machinery-logistics.ts:454,530`; `machinery.ts:588-590`; `systems.ts#catalogSystemOptions:68-77`. Runtime seeded probe unavailable (environment EIO), see folder README.
