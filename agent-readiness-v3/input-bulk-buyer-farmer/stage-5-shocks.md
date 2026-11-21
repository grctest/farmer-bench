# Stage 5 - Shocks

Intended behavior: price shocks and supplier strikes should ration or re-quote supply, and inventory bought ahead should bridge the gap. `lat.md/events-markets.md#Markets and risks#Supply shocks and competitors` names `createSupplyShockSystem`, `supplyShockPriceMultiplier`, and `rationedSupplyQuantity`. `lat.md/machinery-labor.md#Machinery, labor, and stores#Inputs and upkeep` names `SUPPLIER_PRICE_SHOCK_PROBABILITY` and `SUPPLIER_STRIKE_PROBABILITY`.

## What works now (mechanics exist)

- The helper layer is complete: `supplyShockPriceMultiplier` (`src/farmbench/engine/supply-shocks.ts:108`), `supplyShockRationingPct` (`:130`), `rationedSupplyQuantity` (`:158`), `revalidateSupplyShockExposure` (`:350`), and the tick system `createSupplyShockSystem` (`:308`).
- `placeInputOrder` consumes all of them: seeded strike draw (`:560-580`), active-shock rationing (`:581-604`), shock price multiplier (`:605-612`), and seeded supplier price shock (`:633-649`). `order_input` passes `context.seed` from the dispatcher (inputs.ts:239), so the seeded draws are reachable in principle.
- `get_supply_shocks` (`src/farmbench/tools/registry/advanced-systems.ts:212`) reads the real state seam.

## What is broken or missing now

F-09 (HIGH): in a default run the entire shock layer is absent. `catalogSystemOptions` (`src/farmbench/engine/systems.ts:68`) returns `{}` unless `rulesetId === 'realism_v1'`, so `supplyShocks` is never created for the standard ruleset (`:75-77`). `standardSystemNames` (`:119`) and `createStandardSystems` (`:140`) only include the `supplyShocks` system when that option is present. Both `createRun` (`src/farmbench/engine/facade.ts:90`, via `catalogSystemOptions` at `:242`) and dispatcher session construction (`:388`, `:414`) use the same gate. Seed-1 probe: opening `state.supplyShocks` is `undefined` and `get_supply_shocks` returns `{"active":[],"expired":[],"severity":0}`.

Consequence: in the ruleset the benchmark actually scores (standard, per `README.md#Rulesets`), there are no supply shocks, no rationing, no strike, and no post-shock order revalidation. The persona's "ride out shocks on inventory" edge has nothing to act on. A separate seeded supplier price-shock mechanism (`SUPPLIER_PRICE_SHOCK_PROBABILITY = 0.2` for `fuel_terminal` on `order_input`) does exist in standard, but the yard bulk-fuel path bypasses it (F-04), so the bulk buyer never sees it either.

F-02 (MEDIUM): even where shocks exist, `buildObservation` has no shock field, so there is no proactive warning before a stockout - only an explicit `get_supply_shocks` call.

## Exact fixes

1. Wire `createSupplyShockSystem` into `catalogSystemOptions` for the standard ruleset (or add an explicit run-config knob for standard shock exposure), and initialize the `supplyShocks` seam in the opening state. This changes hashes/system sets, so it requires the golden/comparability review documented in `lat.md/design-decisions.md#Design decisions#Comparability contracts` and `lat.md/simulation.md#Simulation core#Tick ordering`.
2. Route the yard bulk-fuel path through the same shock/price logic (F-04) so a fuel shock can actually force a distress buy.
3. Add shock warnings to `buildObservation` (F-02), naming `get_supply_shocks` and the affected input categories.
