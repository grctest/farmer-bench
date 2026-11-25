# Supply-shock-pricing farmer — agentic readiness audit (v2)

This folder audits, from current source, whether an agent can play a full 365-day season whose edge is watching fuel/fertilizer supply shocks, re-quoting input costs and adjusting which enterprises to sell and when. The persona does no genetics or fancy agronomy: it needs shocks to roll in the scored ruleset, commodity-specific records to exist, re-quotes and rationing to reach real state, and shocked value to be observable and settled.

## Scope and method

- Grounded in `README.md` and non-test docs `[[lat.md/events-markets#Supply shocks and competitors]]`, `[[lat.md/catalog-domains#Products, markets, and finance]]`, `[[lat.md/enterprise-economics#Chains and sale paths]]`, `[[lat.md/architecture#Rulesets and comparability]]`, `[[lat.md/validity]]`, `[[lat.md/validity-evidence#Baselines]]`, `[[lat.md/tool-catalog]]`, `[[lat.md/tool-domains]]`, `[[lat.md/simulation#Tick ordering]]`.
- Opened every section-4 symbol (`supply-shocks.ts#rollSupplyShocks/#createSupplyShockRecord/#supplyShockPriceMultiplier/#rationedSupplyQuantity`, `catalog/data/supply-shocks/shocks.json`, `input-market.ts#SUPPLIER_PRICE_SHOCK_PROBABILITY/#SUPPLIER_PRICE_SHOCK_PCT`, `observe.ts#buildObservation`, `input-schema-fallbacks.ts`) and traced all callers across `src/` and `tests/`.
- One fixed-seed probe attempted: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` failed with `EIO reading ".../cli/commands/verify-bundle.ts"`; a facade import failed on `catalog/loader.ts`. No live model provider was used; no result fabricated.

## Verdict

**Not ready.** Supply shocks are still gated to the opt-in `realism_v1` ruleset — `catalogSystemOptions` returns no `supplyShocks` for the default `standard` ruleset — so no shock rolls in a scored `--seed 1` year; and the shipped catalog is explicitly input/infrastructure-only, with `get_supply_shocks` now documenting `salePriceEffect:'none'`. The single most important gap is that **the persona's shock-adjusted sale value cannot exist in the default run or by catalog design**, even though input re-quote and rationing plumbing has been substantially repaired since v1.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `get_supply_shocks`/`get_input_market` exist but report no shocks in standard. |
| 2. Shock rolling | [stage-2-shock-rolling.md](stage-2-shock-rolling.md) | `rollSupplyShocks` live only for `realism_v1`; none in the scored default. |
| 3. Shock record | [stage-3-shock-record.md](stage-3-shock-record.md) | `createSupplyShockRecord` is a real commodity-specific record with a live caller. |
| 4. Price multiplier | [stage-4-price-multiplier.md](stage-4-price-multiplier.md) | Re-quote helper works for inputs; no output-commodity shock exists. |
| 5. Rationing | [stage-5-rationing.md](stage-5-rationing.md) | Rationing now covers fuel deliveries and no longer emits false ETA notices. |
| 6. Input-market wiring | [stage-6-input-market-wiring.md](stage-6-input-market-wiring.md) | Shared diesel quote is shock-aware; supplier shock flags/energy beta still gated. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | Sale paths reject caller prices; advisory quote fields unlabelled. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Sale settlement real; no shock-to-NAV counterfactual, seed 1 unprofitable. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-10, resolved-since-v1 list, fix order. |

## Cross-cutting facts

- `[src/farmbench/engine/systems.ts#catalogSystemOptions]` (`systems.ts:69-112`) returns `{}` for `rulesetId !== 'realism_v1'`; the `supplyShocks` tick system is only created at `:100-107`, and `createMarketSystem` is built without shock options (`systems.ts:193`). `[[lat.md/architecture#Rulesets and comparability]]`
- `[src/farmbench/engine/supply-shocks.ts#rollSupplyShocks]` (`supply-shocks.ts:216-234`) is called by `advanceSupplyShocks` (`:257-327`), which is called by `createSupplyShockSystem` (`:330-355`) and the market tick when `options.supplyShocks` is supplied (`market-system.ts:132-148`).
- `shocks.json` contains only `fuel`, `fertilizer`, `parts`, `grid`, `bridge`, `broadband` categories; `[src/farmbench/engine/market-rhythm.ts#supplyShockReadContext]` (`market-rhythm.ts:194-231`) explicitly returns `context:'input-cost'`, `salePriceEffect:'none'`, and the `get_supply_shocks` tool description states shocks do not affect crop sale prices (`tools/registry/advanced-systems.ts:223-247`). `[[lat.md/events-markets#Supply shocks and competitors]]`
- `[src/farmbench/engine/market-rhythm.ts#supplyShockReadContext]` and `get_supply_shocks` both read `state.supplyShocks?.records`; `get_input_market` (`tools/registry/markets.ts:1211-1258`) now reads catalog + active shocks instead of echoing caller args.
- Fuel quote: `[src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL]` (`machinery.ts:819-855`) applies `supplyShockPriceMultiplier(active,'fuel',productId)` and macro coupling; `refuel` uses it (`tools/registry/machinery-logistics.ts:214-225`).
- Evidence: `docs/reference/scripted-year-baseline.json:14-44` — seed 1 −470,673c unprofitable, seeds 2/3 profitable; no shock counterfactual. `[[lat.md/validity-evidence#Baselines]]`
