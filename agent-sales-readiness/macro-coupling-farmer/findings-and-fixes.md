# Findings and fixes — macro-coupling farmer

Severity-ranked findings from a source-verified audit of the commodity-to-input beta pass-through loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; the intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` failures on many `src/**` files for every available `bun` binary, and no live model provider was used. Settlement findings rest on verified source caller chains plus the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Energy leg hard-coded to zero at the sole call site; four of eight published betas are inert. | 2, 4, 8 |
| F-02 | **High** | No pre-purchase beta-adjusted input quote; `get_input_market` has no handler and `Observation` carries no prices. | 1, 4 |
| F-03 | Medium-High | Coupling base is a hard-coded provisional market profile; the calibrated FSA reference is live only in ARC/PLC. | 3, 5 |
| F-04 | Medium | No macro evidence surface: move/quote reach only one tool result, never Observation, notices, or NAV reconciliation. | 1, 8 |
| F-05 | Medium | No macro-coupling driver/scenario/artifact; all reference seeds lose ~$49k–$56k with no profitability floor. | 8 |
| F-06 | Low | Missing market seam silently zeroes the commodity leg; reference hard-coded to corn only. | 3 |
| F-07 | Low | Fallback schemas merge price keys into every tool; caller prices are silently ignored instead of rejected. | 7 |
| F-08 | Info (works) | Commodity leg is live end-to-end: evening close → beta-adjusted quote → cash/prepaid/inventory; caller prices rejected on sales. | all |
| F-09 | Info | EIO probe limitation: no fixed-seed runtime reproduction in this environment. | all |

---

## F-01 — High — energy leg hard-coded to zero

- **Evidence:** `MACRO_COUPLING_BETAS` (`src/farmbench/engine/input-market.ts:36-43`) publishes energy loadings fertilizer 0.25, chemical 0.15, diesel 0.6, feed 0.05. `macroAdjustedUnitPriceCents` declares `energyMovePct = 0` (`input-market.ts:83`) and uses it at `:95`. Its only production caller passes three arguments — `macroAdjustedUnitPriceCents(shockQuotedCents, product.price_index ?? null, commodityMove)` (`input-market.ts:624-628`) — inside `placeInputOrder`, which is live via `order_input` (`src/farmbench/tools/registry/inputs.ts:219-244`, registered at `src/farmbench/tools/registry.ts:47,170`). The source comment at `input-market.ts:54-58` states the energy leg "prices at 0 (Lane A follow-up)". Every `energyMovePct` occurrence in `src/` is the declaration, the finite guard, the formula, or the default — no caller supplies a value. Catalog `price_index` keys do match (`fertilizer.json:10`, `fuel.json:10`, `crop_protection.json:10`, `feed.json:13`), so this is not a lookup miss. [[lat.md/machinery-labor#Machinery, labor, and stores#Inputs and upkeep]]
- **Effect:** a seeded energy rally never moves diesel/chemical/fertilizer/feed quotes, even though diesel is weighted 6× more on energy than commodity. Half the beta table is advertised but inert, and the cash posting at `input-market.ts:768-780` reflects only the commodity leg. The persona's stated edge is half-wired.
- **Fix:** add a seeded energy reference (new stream alongside the `markets` draws at `input-market.ts:562-565,634-640`), compute an `energyMovePct` per order day, and pass it as the fourth argument at `input-market.ts:624-628`. Add a fixed-seed test asserting an energy-only move changes the diesel quote and the `cash` ledger posting, or delete the energy coefficients and correct the `:54-58` comment so the tool surface does not advertise a leg that cannot fire. [[lat.md/validity#Calibration and performance]]

## F-02 — High — no pre-purchase beta-adjusted input quote

- **Evidence:** `Observation` (`src/farmbench/engine/observe.ts:444-612`) has no commodity-price, input-quote, or macro-move field; `buildObservation` (`:667`) has none of the domain alerts needed. Commodity prices are readable via `get_market_prices` / `get_market_offers` (`src/farmbench/tools/registry/observe.ts:743,1321,1340`), but the adjusted quote is emitted only inside the mutating `order_input` result (`input-market.ts:824-851`, `unitPriceCents` at `:833`, `commodityMovePct` at `:837`). `scripts/checklist-audit.ts:128` pairs `order_input` with `get_input_market`, and `prompts/03-crops-only-farmer.md:28` instructs the agent to call it, but a repository-wide search finds no `get_input_market` handler or registration in `src/`.
- **Effect:** the agent cannot satisfy "see commodity prices and input quotes together before deciding on a sale". It must either commit cash to learn the quote or recompute the beta math itself from an uncalibrated base; a provider following the checklist hits a missing tool.
- **Fix:** register a read-only `get_input_market` tool beside `inputsToolEntries` (`registry.ts:47,170`) that calls the shared quote helper with state-derived move, catalog base price and `price_index`, returning `unitPriceCents`, `commodityMovePct`, betas, `baseSource` and `enablingTool: 'order_input'` without mutating state; add a compact market/quote slice to `Observation`. [[lat.md/tool-catalog#Tool catalog#Observation and memory]] [[lat.md/tools#Observations]]

## F-03 — Medium-High — calibrated baseline does not anchor the coupling

- **Evidence:** `FSA_CALIBRATED_REFERENCE_CENTS` (`src/farmbench/engine/calibrated-finance.ts:219-224`, corn 442¢) is imported only by `src/farmbench/engine/fsa.ts:3`, where `fsaPaymentReadout` uses it for ARC/PLC (`fsa.ts:49,67-72`). `input-market.ts` never imports `calibrated-finance.ts`; its denominator is `marketRef.priceProfiles?.['corn']?.basePriceCents` (`input-market.ts:622`), seeded from hard-coded `DEFAULT_PRICE_PROFILES` (`src/farmbench/engine/markets.ts:196`). The beta table is explicitly provisional (`input-market.ts:28-35`) and its catalog rows carry low-confidence provenance (`fertilizer.json:12-15`, `fuel.json:17-20`). [[lat.md/catalog-domains]] [[lat.md/information-programs]]
- **Effect:** `commodityMovePct` is internally consistent but externally unanchored; the agent cannot tell that the "base" is provisional, and no calibration band validates the published pass-through, contrary to the catalog-as-data-contract and calibration narratives. [[lat.md/validity#Calibration and performance]]
- **Fix:** either drive the coupling base from a sourced calibrated reference or add `baseSource`/`baseCents` to the result and label it provisional; add beta pass-through to `CALIBRATION_BANDS`/`evaluateCalibrationBand` (`src/farmbench/validity/calibration.ts`) and register the constants through `PROVISIONAL_REGISTER`/`SOURCE_REGISTER` ([[lat.md/catalog-domains#Registers and realism data]]).

## F-04 — Medium — no macro evidence surface

- **Evidence:** the only outputs of the coupling are `unitPriceCents`, `priceMultiplier`, `commodityMovePct` and `priceShockApplied` in the `order_input` result (`input-market.ts:824-851`). `Observation` (`observe.ts:444-612`), `buildObservation` (`:667`), notices (`input-market.ts:379-389,803-813`) and NAV have no macro attribution field. `marketReport` in Observation (`:524-528`) reports only opt-in state. [[lat.md/tools#Observations]]
- **Effect:** a fixed-seed run cannot show that a 10% corn rally produced a specific cash delta; the coupling is settled but not observable or auditable after the fact, so an agent cannot learn from it across rounds without external memory.
- **Fix:** add `lastCommodityMovePct`, `lastPriceIndexQuoteCents` and `lastBetaAttributionCents` to `Observation`, a `macro_move` alert with an enabling tool, and a reconciliation in the financial report/NAV that attributes input-cost deltas to the beta path. [[lat.md/finance#Ledger]]

## F-05 — Medium — no macro scenario and no profitable reference seed

- **Evidence:** a repository-wide search finds macro coupling in `src/` only in the comment at `input-market.ts:29`; no driver, scenario, or reference artifact targets it (contrast `scripts/reference-year.ts:15` and `src/farmbench/validity/calibration.ts:168`, which list only `noop_loop` and `scripted_farm_year`). `docs/reference/scripted-year-baseline.json:14-45` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`, one harvested lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state that fixed costs/yields need calibration and no profitability floor is enforced. [[lat.md/validity#Publication gates]]
- **Effect:** the persona's goal — "turning a profit after coupled input costs" — is not a scored, reproducible outcome; even perfect pass-through cannot lift the committed year above zero.
- **Fix:** add a `macro_coupling` fixed-seed driver/scenario that buys an indexed input before and after a seeded move and asserts the exact cash delta; publish its score band, then enforce a profitability floor in `scripts/check-reference-year.ts` and the V-gates once economics are calibrated. [[lat.md/validity-evidence#Baselines]]

## F-06 — Low — silent zero reference and corn-only benchmark

- **Evidence:** when `state.market` is undefined the caller passes `0` for both price and base (`input-market.ts:616-619`) and the guard at `:70` returns `0`; no rejection, notice, or observation records the loss of the edge. The reference is hard-coded to `'corn'` at `:621-622` even though `MACRO_COUPLING_BETAS` is keyed by input index, so soybean/wheat moves cannot drive any quote.
- **Effect:** a state without a market seam silently loses all coupling, and an agent tracking multiple commodities can act on only one.
- **Fix:** emit `MARKET_REFERENCE_MISSING` (or a structured result with `source: 'missing'`) instead of a zero move; map each `price_index` to its benchmark commodity with corn as the documented default.

## F-07 — Low — fallback schemas advertise ignored price keys

- **Evidence:** `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:115-237`) includes `priceCents` (`:193`), `priceCentsPerBu` (`:99`) and `salePriceCentsPerKg` (`:194`), and `fallbackArgKeysFor` (`:240-247`) merges that set into every tool schema. Unlike `sell_spot`, which explicitly rejects `priceCents` (`src/farmbench/tools/registry/markets.ts:185-194`), `order_input` (`src/farmbench/tools/registry/inputs.ts:36-244`) accepts no price and returns no "ignored" signal. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- **Effect:** a provider can emit a price on `order_input` with no error and cannot tell whether it was honoured; correctness holds, but the contract is misleading.
- **Fix:** reject price aliases in `order_input` with `INVALID_ORDER`, narrow the shared key set for derived-price tools, and return `priceSource: 'engine'` on the result.

## F-08 — Info (verified working, no fix required)

- `MACRO_COUPLING_BETAS` is real (`input-market.ts:36-43`), catalog keys resolve (`fertilizer.json:10`, `fuel.json:10`, `crop_protection.json:10`, `feed.json:13`), and `macroAdjustedUnitPriceCents` (`:79-102`) is reached through the live `order_input` → `placeInputOrder` chain (`registry.ts:47,170`; `inputs.ts:219-244`).
- The reference is a real seeded evening close: `stepMarketPrices` is evening-only (`markets.ts:266`), seeded (`:272-315`), called by `market-system.ts:129-135`, and that system is wired at `systems.ts:176`. `marketPrice` (`markets.ts:325-327`) reads it.
- The commodity-adjusted cost reaches cash and inventory: ledger posting (`input-market.ts:768-780`), cash rebuild (`:817-820`), scheduling (`:754-767`) and morning delivery into inventory (`:873-958`, caller `market-system.ts:540`). [[lat.md/finance#Ledger]]
- Caller prices cannot override engine quotes: no price arg on `order_input` (`inputs.ts:36-244`), explicit `priceCents` rejection on `sell_spot` (`markets.ts registry:185-194`), and caller-quote refusal on the elevator path (`logistics.ts:613-625`).
- Buyer standing is settled and observable (`reputation.ts:154` with callers `logistics.ts:887`, `advanced-systems.ts:541`; `Observation.reputation` at `observe.ts:518-523`), and the 4-phase/365-day clock fixes the horizon ([[lat.md/simulation#Phase clock]]).

## F-09 — Info — fixed-seed probe unavailable in this environment

- **Evidence:** one probe attempt per available binary produced: `node_modules/.bin/bun src/farmbench/cli.ts run --seed 1` → `error: Module not found "src/farmbench/cli.ts"`; `/workspace/.tools/bun` → `Cannot read directory "/workspace/farmer-bench/src/farmbench/cli/commands": EIO`; `/home/opencode/bun` → `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/timeline.ts"`. No live model provider was invoked.
- **Effect:** no fresh fixed-seed runtime result can corroborate the source-verified cash deltas; profit claims rest on the committed `docs/reference/scripted-year-baseline.json`, and the EIO fault intermittently also blocks direct reads of some `src/**` files.
- **Fix:** re-run `bun run farmbench run --driver scripted_farm_year --seed 1` and a `macro_coupling` scenario in an environment with intact I/O, then attach the resulting artifact to Stage 8 and to [[lat.md/validity-evidence#Baselines]].

## Recommended fix order

1. **F-01** — pass a seeded energy move into the quote so all published betas are live; add the cents-level regression test.
2. **F-02** — add `get_input_market` and a market/quote slice on `Observation`, so the persona can orient before spending cash.
3. **F-03** — anchor or explicitly label the coupling base and register the betas with calibration/provenance evidence.
4. **F-04, F-05** — expose macro attribution in observation/reports and add a scored macro-coupling scenario; enforce a profitability floor once economics are calibrated.
5. **F-06, F-07** — fail loudly on a missing market, generalise the benchmark, and tighten/annotate the schema surface.
6. **F-09** — re-run the fixed-seed probes in a healthy environment and replace source-only evidence with artifacts.
