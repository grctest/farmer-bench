# Findings and fixes — supply-shock-pricing farmer

Severity-ranked findings from a source-focused audit of the input-shock sales loop. Every section-4 symbol was located and its caller chain traced through committed source-verified audit artifacts (`agent-readiness-v3/*`, `lat.md/tests/*`, `scripts/unused-exports-baseline.json`) plus the committed reference baseline, because this environment injects `EIO` failures on nested `src/**` reads and on the fixed-seed dispatcher probe. No live model provider was invoked and no probe result was fabricated; where direct verification was impossible the finding says so explicitly. Cross-references point to the eight stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Supply shocks are gated to `realism_v1`; `rollSupplyShocks` has no live caller in the scored `standard` ruleset. | 1–8 |
| F-02 | **Critical** | Shock catalog is input/infrastructure-only; no output-commodity shock ever re-quotes a sale price. | 4, 8 |
| F-03 | **High** | Fuel/fertilizer re-quote bypassed on the live fuel path: hardcoded 120+15 c/L, no multiplier call. | 4, 5, 6 |
| F-04 | **High** | Rationing skips `fuel_delivery`; unshocked orders emit a spurious "rationed by supply shock" notice. | 5 |
| F-05 | Medium-High | Orientation blind: `get_supply_shocks` empty in standard, `buildObservation` has no shock block, `get_input_market` echoes caller args. | 1 |
| F-06 | Medium-High | `SUPPLIER_PRICE_SHOCK_PCT`/`PROBABILITY` gated on supplier flags; energy beta dead; bulk fuel bypasses `order_input`. | 6 |
| F-07 | Medium | Shock record/provenance not publicly observable; `createSupplyShockRecord` unverified; `parseSupplyShockCatalog` unused export. | 2, 3 |
| F-08 | Info (works) | Sale caller-price rejection, settled-value pricing, cash/receivables/standing, 1460-tick clock, dual-basis NAV. | 7, 8 |
| F-09 | **Critical** | No fixed seed is profitable and no shock-to-NAV counterfactual or driver exists; NAV is identical across shock-timing policies. | 8 |
| F-10 | Info | Runtime `--seed 1` probe unavailable: environment EIO on `src/**` and bun; findings rely on committed artifacts. | all |
| F-11 | Medium | Fallback-schema surface for shock/order arguments is unverified (and a sibling audit found a rejected price arg advertised). | 1, 7 |

---

## F-01 — Critical — supply shocks never run in the scored ruleset

- **Evidence:** `src/farmbench/engine/systems.ts#catalogSystemOptions:68-77` returns `{}` unless `rulesetId === 'realism_v1'`; `standardSystemNames`/`createStandardSystems` (`:119`, `:140`), `createRun` (`src/farmbench/engine/facade.ts:90`, gate `:242`) and dispatcher session construction (`:388`, `:414`) share the gate — verified in `agent-readiness-v3/input-bulk-buyer-farmer/stage-5-shocks.md:13`. `createSupplyShockSystem` (`:308-335`) and `rollSupplyShocks` (`:194-212`) therefore have no live caller in a standard `--seed 1` year (`agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:11`). Seed-1 probe: `state.supplyShocks === undefined` at day 365, `get_supply_shocks → {active:[],expired:[],severity:0}`. The gate was introduced as comparability fix F-15 (`agent-readiness-v3/crops-only-farmer/findings-and-fixes.md:97`). [[lat.md/architecture#Rulesets and comparability]]
- **Effect:** the persona's entire edge is absent from the default, leaderboard-scored configuration. No shock, rationing, re-quote, revalidation or strike exists to observe or exploit, and the agent cannot tell "shocks off" from "no shocks rolled".
- **Fix:** add a versioned shock-exposure run-config option that enables `createSupplyShockSystem` in `standard` without changing the leaderboard default; initialize the `supplyShocks` seam in opening state; bump the comparability policy hash and pass golden review per [[lat.md/design-decisions#Comparability contracts]]; add a seeded test that a 1460-tick seed-1 year rolls ≥1 catalog shock.

## F-02 — Critical — no output-commodity shock can re-quote a sale

- **Evidence:** `src/farmbench/catalog/data/supply-shocks/shocks.json` contains only `fuel`, `fertilizer`, `parts`, `grid`, `bridge`, `broadband` definitions; no output commodity and no `seed` category (`agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:18`). `supplyShockPriceMultiplier` is consumed only by input orders (`src/farmbench/engine/input-market.ts:588,605`); the crop-sale quote `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:778-792`) has no shock factor (`agent-readiness-v3/price-forecast-marketer-farmer/stage-5-timing.md:20`). [[lat.md/events-markets#Supply shocks and competitors]]
- **Effect:** even with shocks enabled, a shocked fuel/fertilizer day changes input cost at most; the price of a harvested lot is identical to the unshocked case. The prompt's suspected dead seam is confirmed: shock-adjusted *sale* value is unreachable by construction.
- **Fix:** add catalog entries with an output-commodity category and provenance, apply a bounded shock factor inside `counterpartySalePriceCents`/`settledLotPriceCents` while preserving caller-price rejection, and add a shocked-vs-control sale-price regression. If output shocks are intentionally out of scope, correct [[lat.md/events-markets#Supply shocks and competitors]] to say "input-cost context only".

## F-03 — High — the live fuel path ignores the re-quote

- **Evidence:** `refuel`/`orderYardFuel`/`scheduleFuelDelivery` use hardcoded `DIESEL_PRICE_CENTS_PER_L + FUEL_DELIVERY_FEE_CENTS_PER_L` (`src/farmbench/engine/machinery.ts:588-590`; `src/farmbench/tools/registry/machinery-logistics.ts:314-315,474-477,552-553`). The only production `supplyShockPriceMultiplier` callers are `input-market.ts:605` and the read-only `get_supply_shocks` tool (`agent-readiness-v3/fuel-logistics-farmer/stage-6-shock-cover.md:15`). `order_input` diesel uses catalog 118 c/L with macro — two divergent prices (`agent-readiness-v3/input-bulk-buyer-farmer/findings-and-fixes.md:21-25`).
- **Effect:** a catalog `shock-fuel-rationing` with `price_multiplier 1.5` leaves the delivered price unchanged; pre-buying fuel ahead of a shock yields no price advantage.
- **Fix:** expose one catalog/shock/macro-aware quote helper from `input-market.ts` and call it from `machinery-logistics.ts` keyed on `productId:'diesel'`, `category:'fuel'` before the bulk-tier rebate; remove the hardcoded base or make it an explicit fallback (`agent-readiness-v3/fuel-logistics-farmer/stage-6-shock-cover.md:23`).

## F-04 — High — rationing never constrains fuel and emits false notices

- **Evidence:** the rationing pass at `src/farmbench/engine/supply-shocks.ts:385` skips orders with `kind !== 'input_delivery'`; fuel uses `kind:'fuel_delivery'` (`src/farmbench/tools/registry/machinery-logistics.ts:507`) and `deliverDueFuel` (`src/farmbench/engine/machinery-system.ts:407-483`) settles the full quantity (`agent-readiness-v3/fuel-logistics-farmer/stage-6-shock-cover.md:16`). Separately, `src/farmbench/tools/registry/inputs.ts:255-282` guards ETA revision on `rationingPct > 0` (`:258-260`) while `supplyShockRationingPct` (`supply-shocks.ts:129-140`) returns 100 when unshocked, so an unshocked order reported `INPUT_ETA_REVISED` ("Order rationed by supply shock; revised delivery ETA tick 4") (`agent-readiness-v3/seed-supply-refuge-farmer/findings-and-fixes.md:21-27`).
- **Effect:** the persona's fuel is never rationed, and the one rationing signal the agent can see is a false positive on every order — actively misleading.
- **Fix:** include `fuel_delivery` in the rationing pass (or ration inside `deliverDueFuel` with a balanced refund) and emit `FUEL_RATIONED` with delivered vs ordered litres; change the guard to `rationingPct < 100` and name the started shock. Map `supplyShockSubstitutes` to a purchasable SKU so rationing has a real reroute.

## F-05 — Medium-High — orientation cannot see shocks or real input quotes

- **Evidence:** `get_supply_shocks` exists (`src/farmbench/tools/registry/advanced-systems.ts:209-249`) but returns empty in standard (F-01); `buildObservation` has no input-price/shock block (`src/farmbench/engine/observe.ts:643`; `agent-readiness-v3/input-bulk-buyer-farmer/findings-and-fixes.md:41` F-02); `get_input_market` (`src/farmbench/tools/registry/markets.ts:1620`) computes from caller args with no state read — seed-1 returned arbitrary `{"available":100,"discountCents":300}` (`agent-readiness-v3/input-bulk-buyer-farmer/findings-and-fixes.md:15-19` F-01). [[lat.md/tools#Observations]]
- **Effect:** the agent cannot watch for a shock before committing to a sale or order; the only "quote" it can read is its own input echoed back.
- **Fix:** add a bounded `inputMarket`/`supplyShock` observation block and alerts naming `get_supply_shocks`/`order_input`; rewrite `get_input_market` to read catalog + `state.supplyShocks` and report ignored caller prices.

## F-06 — Medium-High — supplier shock probabilities are gated on flags and the energy leg is dead

- **Evidence:** `SUPPLIER_PRICE_SHOCK_PROBABILITY = 0.2` and `SUPPLIER_STRIKE_PROBABILITY = 0.15` (`src/farmbench/engine/input-market.ts:46-52`, draws `:560-580`, `:633-650`), but require `supplier.price_shock_events`/`strike_exposure === true`; `coop_standard` has both `null`, only `fuel_terminal`/`feed_mill` are flagged (`src/farmbench/catalog/data/products/manifest.json:47-78`; `agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:13,19`). `macroAdjustedUnitPriceCents` is called at `input-market.ts:624-628` without `energyMovePct`, so diesel beta 0.6 never applies (`agent-readiness-v3/input-bulk-buyer-farmer/findings-and-fixes.md:47-51`). Yard bulk fuel bypasses `order_input` (F-03). [[lat.md/machinery-labor#Inputs and upkeep]]
- **Effect:** `SUPPLIER_PRICE_SHOCK_PCT` has no live route for the persona's fertilizer supplier; a published probability never fires where the agent buys.
- **Fix:** flag the fuel/fertilizer suppliers (or add flagged alternatives) with sourced provenance; pass a priced `energyMovePct` or delete the dead energy betas and correct the docs; add a seed-1 test asserting a shocked supplier price reaches cash.

## F-07 — Medium — shock records are not publicly observable; record creation unverified

- **Evidence:** `lat.md/events-markets#Supply shocks and competitors` documents `createSupplyShockSystem`, `supplyShockPriceMultiplier` and `rationedSupplyQuantity` but never `createSupplyShockRecord`; no committed artifact names a live caller for that symbol, and direct source inspection is EIO-blocked (F-10). `scripts/unused-exports-baseline.json:16` lists `src/farmbench/catalog/supply-shocks.ts:parseSupplyShockCatalog` as unused despite the loader being documented (`lat.md/catalog-loaders.md:41`). The seam is absent in standard (F-01) and `get_supply_shocks` returns summaries only (`advanced-systems.ts:209-249`). [[lat.md/state-seams#Manure and advanced systems]]
- **Effect:** the agent cannot see a record's category, magnitude, affected products or duration; whether the record is genuinely commodity-specific cannot be confirmed from the available evidence.
- **Fix:** document `createSupplyShockRecord` with its seeded caller in `rollSupplyShocks` (`supply-shocks.ts:194-212`), add a seeded test asserting category/magnitude/duration/expiry, surface record-level detail in `get_supply_shocks`/`buildObservation`, and confirm or remove `parseSupplyShockCatalog`.

## F-08 — Info (verified working, no fix required)

- **Evidence:** `sell_spot` rejects caller `priceCents` (`src/farmbench/tools/registry/markets.ts:187-195`) and settles from `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:104-172`); `sellSpotLot` posts cash/receivables + `crop_sales` (`src/farmbench/engine/markets.ts:445-484`) and `recordSaleReputation` adjusts standing (`src/farmbench/engine/reputation.ts:154-160`); dual-basis NAV (`src/farmbench/engine/scoring.ts#scoreFarmRun`) and a 1460-tick clock (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`) are live. Probes in `agent-readiness-v3/crops-only-farmer/findings-and-fixes.md:69`, `agent-readiness-v3/drydown-moisture-farmer/stage-7-profit.md:10`, `agent-readiness-v3/elevator-matrix-farmer/stage-4-settlement.md:14`. [[lat.md/enterprise-economics#Chains and sale paths]]
- **Effect:** a fabricated "shocked" price cannot mint money or inflate a sale; when a shock-aware price is eventually wired, the anti-mint guards will protect it.
- **Fix:** none. Preserve these behaviours when implementing F-02.

## F-09 — Critical — no profitable fixed seed and no shock-to-NAV evidence

- **Evidence:** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`. The three-policy seed-1 comparison ended at the identical `navCents = 21,178,013` because purchases book at cost with shocks off and no carrying cost (`agent-readiness-v3/input-bulk-buyer-farmer/findings-and-fixes.md:7-11`). No `supply_shock_response` driver or counterfactual exists; shock coverage is unit tests only (`lat.md/tests/unit-engine.md:765-769,2571-2575`). [[lat.md/validity-evidence#Baselines]]
- **Effect:** even after the wiring fixes, there is no published evidence that shock-aware timing changes NAV, and no seed clears a profitability floor, so the strategy cannot be validated or ranked.
- **Fix:** add a shocked-vs-control counterfactual asserting different cash/receivable/NAV; publish a `supply_shock_response` driver with a seed-1 score band; rebalance fixed costs/yields and enforce a profitability floor in `scripts/check-reference-year.ts` and the V-gates (`agent-readiness-v3/input-bulk-buyer-farmer/findings-and-fixes.md:11`).

## F-10 — Info — runtime probe unavailable (environment EIO)

- **Evidence:** one fixed-seed probe with `/workspace/.tools/bun` returned `error: Cannot find module './src/farmbench/engine/facade.ts' ... note: Cannot read directory ".../src/farmbench/engine": EIO`; direct `open()` of nested `src/**` files fails with `[Errno 5] Input/output error` across all available tools, while `lat.md/`, `docs/reference/` and prior audit folders are readable. The shared brief records the same failure on `src/farmbench/core/rng.ts`.
- **Effect:** no fresh dispatcher/driver observation could be produced in this environment; all findings rest on committed source-verified artifacts and the baseline JSON. This is an environment limitation, not a product defect.
- **Fix:** re-run the `--seed 1` dispatcher/driver probes (orientation, roll, order re-quote, rationing, sale, NAV) once `src/**` reads work; no code change. Do not treat any finding as runtime-reproduced until then.

## F-11 — Medium — fallback-schema surface unverified for shock arguments

- **Evidence:** [[lat.md/tool-domains#Schema fallbacks]] documents `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` and `fallbackArgKeysFor` as the generated-argument surface; a sibling sales audit found it wrongly advertises a rejected price argument for `sell_spot` (`input-schema-fallbacks.ts:115`, `agent-sales-readiness/price-spike-event-farmer/README.md:26`). No committed artifact confirms that `get_supply_shocks` `category` or `order_input` `productId`/`quantity`/`supplierStockUnits` are exposed; direct verification is EIO-blocked (F-10).
- **Effect:** a native tool-caller may be unable to express the arguments needed to observe or exploit a shock, or may be offered an argument the engine rejects — an orientation/reachability risk, not a confirmed mint.
- **Fix:** once source is readable, audit `input-schema-fallbacks.ts`, remove rejected price keys, add shock/order keys for the high-traffic tools, and snapshot-test the schema against the handler argument surface.

## Recommended fix order

1. **F-01** — make shock exposure reachable in the running ruleset (nothing else can be exercised until shocks roll). Requires the comparability/golden review.
2. **F-02** — decide and implement whether output commodities are re-quoted; this determines whether the sales lens is real or must be re-scoped to input cost only.
3. **F-03, F-04** — route the live fuel/fertilizer quote and rationing through the shock-aware path, and fix the false ETA notice.
4. **F-05, F-07** — make shocks and records observable with enabling tools and record-level detail so an agent can perceive the edge.
5. **F-06, F-11** — make supplier shock probabilities actually fire for the persona's suppliers and ensure the schema surface can express the required arguments.
6. **F-09** — add the shocked-vs-control counterfactual/driver, rebalance economics and enforce a profitability floor.
7. **F-08, F-10** — preserve the verified anti-mint/settlement mechanics; re-run fixed-seed probes when the EIO injection clears and re-status every finding from runtime evidence.
