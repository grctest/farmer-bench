# Findings and fixes — supply-shock-pricing farmer

Original v2 source audit of the input-shock sales loop. Each section-4 symbol was opened in current source and callers traced (ruleset gate, roll/record, re-quote, rationing, supplier flags, settlement). v1 findings were re-derived. The fixed-seed probe could not run (`bun` EIO on `cli/commands/verify-bundle.ts` and `catalog/loader.ts`); no live model provider was used and no result fabricated.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Supply shocks remain gated to `realism_v1`; no shock rolls in the scored `standard --seed 1` year. | 1–8 |
| F-02 | **Critical** | Catalog is input/infrastructure-only and sale-price effect is explicitly `none`; no output-commodity shock can re-quote a sale. | 4, 8 |
| F-03 | Medium-High | Orientation cannot see shocks in standard; observation has no shock block; record-level detail absent. | 1 |
| F-04 | Medium-High | Supplier price-shock flags exclude fertilizer suppliers and the energy beta is priced at 0. | 6 |
| F-05 | Medium | Advisory shock `priceMultiplier` unlabelled; `sell_spot` fallback still advertises rejected `priceCents`. | 7 |
| F-06 | Medium | Shock substitutes are published names with no purchasable reroute. | 5 |
| F-07 | **High** | No shock-to-NAV counterfactual/driver; seed 1 unprofitable and all standard policies end at the same sale price. | 8 |
| F-08 | Info (works) | Live record creation, input re-quote, fuel rationing with balanced refunds, shared diesel quote, real settlement with caller-price rejection. | all |
| F-09 | Info | Fixed-seed probe unreproducible in this environment (`EIO` on `src/**`); no result fabricated. | all |

---

## F-01 — Critical — shocks absent from the scored ruleset

- **Evidence:** `[src/farmbench/engine/systems.ts#catalogSystemOptions]` returns no `supplyShocks` unless `rulesetId === 'realism_v1'` (`systems.ts:69-112`, gate `:81-94`); `standardSystemNames`/`createStandardSystems` omit the system (`:136-153,157-211`), and `createMarketSystem` is built with only `grainHandling` (`:193`), so `market-system.ts:132-148` never advances shocks. `[[lat.md/architecture#Rulesets and comparability]]`
- **Effect:** `state.supplyShocks` stays undefined and `get_supply_shocks` reports empty context in every scored run; no shock, rationing, re-quote or notice exists for the agent to observe or exploit.
- **Fix:** add a versioned run-config option enabling `createSupplyShockSystem` in `standard` without changing the leaderboard default; initialize the seam in opening state, bump the comparability hash, and add a seeded test that ≥1 catalog shock rolls in a seed-1 year.

## F-02 — Critical — no output-commodity shock by design

- **Evidence:** `catalog/data/supply-shocks/shocks.json:5-99` contains only `fuel`, `fertilizer`, `parts`, `grid`, `bridge`, `broadband`; `counterpartySalePriceCents` (`market-system.ts:890-904`) and `settledLotPriceCents` (`market-sale-paths.ts:101-194`) have no shock factor. `supplyShockReadContext` returns `context:'input-cost'`, `salePriceEffect:'none'` (`market-rhythm.ts:194-231`) and `get_supply_shocks` documents "not to crop sale prices" (`advanced-systems.ts:231-232`). `[[lat.md/events-markets#Supply shocks and competitors]]`
- **Effect:** even with shocks enabled, a shocked fuel/fertilizer day changes input cost at most; a harvested lot's sale price is identical to the unshocked case. The prompt's suspected seam is confirmed — shock-adjusted *sale* value is unreachable.
- **Fix:** add catalog output-commodity shocks with provenance and apply a bounded factor in the sale quote path (preserving caller-price rejection), or re-scope the prompt/lens to input-cost context only.

## F-03 — Medium-High — orientation blind in standard

- **Evidence:** `get_supply_shocks` exists (`advanced-systems.ts:223-247`) but is empty in standard (F-01); `buildObservation` has no input-price/shock block (`observe.ts`, `observe-views.ts`); record-level fields are not returned by the read tool.
- **Effect:** the agent cannot watch for a shock before committing to a sale or order, and cannot distinguish "shocks off" from "no shocks rolled". `[[lat.md/tools#Observations]]`
- **Fix:** add a bounded `inputMarket`/`supplyShock` observation slice with `shockExposureEnabled` and record-level detail plus `enablingTool:'order_input'`.

## F-04 — Medium-High — supplier shock flags and energy beta

- **Evidence:** `SUPPLIER_PRICE_SHOCK_PROBABILITY = 0.2`/`PCT = 25` (`input-market.ts:54-57`) apply only when `supplier.price_shock_events === true` (`:661`); `coop_standard` (fertilizer/seed) has `null`, only `fuel_terminal` is flagged (`manifest.json:46-108`). `macroAdjustedUnitPriceCents` is called without `energyMovePct` (`input-market.ts:652-656`, comment `:641-643`), so energy beta 0.6 never applies.
- **Effect:** the persona's fertilizer supplier can never fire a supplier price shock, and a published probability is dead where it buys.
- **Fix:** flag or add fuel/fertilizer suppliers with sourced provenance; pass a priced `energyMovePct` or delete the dead energy betas.

## F-05 — Medium — advisory/settlement price ambiguity

- **Evidence:** `supplyShockReadContext.priceMultiplier` is a bare number with no `isSettlementPrice:false` despite `salePriceEffect:'none'` (`market-rhythm.ts:202-228`); `COMMON_TOOL_ARG_KEYS` advertises `priceCents` (`input-schema-fallbacks.ts:424,471-478`) though `sell_spot` rejects it (`markets-tool-sell-spot.ts:132-144`).
- **Effect:** an agent may multiply a sale quote by the shock multiplier or attempt a forged price call.
- **Fix:** label advisory numbers explicitly and remove rejected price keys from the `sell_spot` fallback entry; add a schema/handler agreement test.

## F-06 — Medium — substitutes not reroutable

- **Evidence:** `supplyShockSubstitutes` returns catalog substitute names (`supply-shocks.ts:164-177`) and `rationedSupplyQuantity` credits a 50% recovery (`:200-212`), but the revalidation pass (`supply-shocks.ts:403-465`) adjusts quantities/refunds only; no SKU purchase action is created.
- **Effect:** a rationed order has a computed substitute share the agent cannot actually buy.
- **Fix:** map substitute names to catalog SKUs and emit an `enablingTool:'order_input'` reroute suggestion with the recoverable quantity.

## F-07 — High — no shock evidence and seed 1 unprofitable

- **Evidence:** `docs/reference/scripted-year-baseline.json:14-44` records seed 1 −470,673c unprofitable, seeds 2/3 profitable, one harvested lot; no `supply_shock_response` driver/counterfactual exists and shocks are off in standard (F-01). `[[lat.md/validity-evidence#Baselines]]`
- **Effect:** no published NAV band proves shock-aware timing matters; all standard policy arms end at the same sale price, so regressions are undetectable.
- **Fix:** after F-01/F-02, add a shocked-vs-control counterfactual and driver with published NAV band; enforce a calibrated profitability floor.

## F-08 — Info (verified working, no fix required)

- Real shock record with live caller: `createSupplyShockRecord` (`supply-shocks.ts:21-70`) called at `:289-305`; `parseSupplyShockCatalog` loader at `catalog/supply-shocks.ts:16`.
- Input re-quote and shared fuel quote: `supplyShockPriceMultiplier` (`supply-shocks.ts:109-128`) → `input-market.ts:633-640` and `dieselQuoteCentsPerL` (`machinery.ts:819-855`, tool caller `machinery-logistics.ts:214-225`).
- Rationing incl. `fuel_delivery` with balanced refunds (`supply-shocks.ts:403-465`) and truthful ETA guard (`tools/registry/inputs.ts:306-318`).
- Settlement and caller-price rejection: `markets-tool-sell-spot.ts:132-167,476-496`; `market-system.ts:890-904`; `markets.ts:567-681`; `reputation.ts:154-161`; NAV `observe.ts:1273`.

## F-09 — Info — fixed-seed probe unreproducible

- **Evidence:** `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` → `EIO reading ".../cli/commands/verify-bundle.ts"`; `bun -e "import ... from './src/farmbench/engine/facade.ts'"` → `EIO reading ".../catalog/loader.ts"`. Only `node_modules/.bin/bun` (v1.3.14) available; no live model provider invoked.
- **Effect:** no runtime observation of a rolled shock, re-quote or NAV delta; all findings source-verified or artifact-backed.
- **Fix:** re-run the seed-1 probe in a clean filesystem and attach observed shock records, cash postings and NAV to Stage 8; no code change.

## Resolved since v1

- **v1 F-03 (live fuel path ignores re-quote):** fixed — `dieselQuoteCentsPerL` at `src/farmbench/engine/machinery.ts:819-855` applies the fuel shock multiplier and macro coupling, called by `refuel`/yard/scheduled delivery at `src/farmbench/tools/registry/machinery-logistics.ts:214-225,531-553,612-628`.
- **v1 F-04 (rationing skips fuel_delivery / false ETA notices):** fixed — `fuel_delivery` included at `supply-shocks.ts:403-416` with balanced refunds at `:441-465`; truthful guard at `tools/registry/inputs.ts:306-318` using `activeRationingShock` (`supply-shocks.ts:147-162`).
- **v1 F-05 (`get_input_market` echoes caller args):** fixed — state/catalog-derived quotes at `tools/registry/markets.ts:1211-1258`.
- **v1 F-07 (`createSupplyShockRecord` unverified / `parseSupplyShockCatalog` unused):** fixed — live caller at `supply-shocks.ts:289-305` and loader caller at `catalog/supply-shocks.ts:16`.
- **v1 F-08/F-01 (all seeds unprofitable):** partially fixed — seeds 2/3 profitable per `docs/reference/scripted-year-baseline.json:25-44`; seed 1 and no shock counterfactual remain open (F-07).

## Recommended fix order

1. **F-01** — make shock exposure reachable in the scored ruleset (requires comparability/golden review); nothing else can be exercised until shocks roll.
2. **F-02** — decide and implement output-commodity shocks or formally re-scope the persona to input cost only.
3. **F-03, F-04** — make shocks observable and make supplier probabilities/energy beta real for the persona's suppliers.
4. **F-05, F-06** — label advisory prices/fields and make substitutes purchasable.
5. **F-07** — publish the shocked-vs-control counterfactual/driver and profitability check.
6. **F-09** — restore runtime probes and re-verify before publication.
