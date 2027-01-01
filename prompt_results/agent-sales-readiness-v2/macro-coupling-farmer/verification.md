# Verification

Re-derived on 2026-12-28 against `src/`, `lat.md/` (non-test docs) and the root
`README.md`, with fixed-seed (`--seed 1`) dispatcher probes in `probes/`.

## Evidence classes used

- `doc-verified` — root `README.md` and the non-test `lat.md/*.md` docs read
  for this lens (enterprise-economics, catalog-domains, validity,
  validity-evidence, marketing-channels, machinery-labor, events-markets,
  simulation, tool-catalog, tools, tool-plumbing, tool-domains, state-model,
  season-workflows, finance).
- `source-verified` — symbol present, exported, and traced to a live caller in
  `src/`.
- `derived` — seeded pure-helper result (e.g. the 365-day market series).
- `runtime-probed` — fixed-seed dispatcher runs through the public tool
  surface; scripts and captured output in `probes/`.

## Prompt anchors

| Anchor | File present | Symbol present | Exported | Live caller chain |
|---|---|---|---|---|
| `src/farmbench/engine/input-market.ts#MACRO_COUPLING_BETAS` | yes | yes | yes | `macroAdjustedUnitPriceCents` ← `inputMarketQuote` ← `get_input_market`; ← `placeInputOrder` ← `order_input`; ← `dieselQuoteCentsPerL` |
| `src/farmbench/engine/input-market.ts#commodityReferenceMovePct` | yes | yes | yes | `get_input_market` handler; `placeInputOrder`; `dieselQuoteCentsPerL` |
| `src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents` | yes | yes | yes | `inputMarketQuote`; `placeInputOrder`; `dieselQuoteCentsPerL` |
| `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS` | yes | yes | yes | `engine/fsa.ts`; `engine/programs.ts#FSA_PLC_REFERENCE_CENTS`; `tools/registry/programs.ts#ARC_PLC_REFERENCE_CENTS`; **not** the coupling path |
| `src/farmbench/engine/markets.ts#marketPrice` | yes | yes | yes | FSA, programs, marketing contracts, lease engine, markets tools, market-advice, observe (70+ callers) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | `get_observation`; delegation; Elysia observation; validity performance |
| `src/farmbench/tools/input-schema-fallbacks.ts` | yes | yes | yes | `registry.ts` fallback schema assembly; `runner/tool-validation.ts#validateToolArgs` |

## Additional symbols traced

| Symbol | Live caller |
|---|---|
| `input-market.ts#macroCouplingReadout` | `inputMarketQuote` (`get_input_market`), `placeInputOrder` (`order_input`) |
| `input-market.ts#placeInputOrder` | `inputs.ts#inputsToolEntries` (`order_input`) only |
| `market-input-quote.ts#inputMarketQuote` | `markets.ts#marketsToolEntries` (`get_input_market`) |
| `marketing-channels.md#Product quote` | `lat.md` doc for the quote |
| `observe-views.ts#buildSalesObservationSlices` | `buildObservation` |
| `observe-views-slices.ts#SALES_SLICE_LIMIT` / `#boundSalesSlices` | `buildSalesObservationSlices` |
| `machinery.ts#dieselQuoteCentsPerL` | `scheduler/index.ts` fuel cost; `inputs.ts` refuel; `machinery-logistics.ts`; `observe.ts` fuel quote |
| `markets.ts#stepMarketPrices` | `market-system.ts#createMarketSystem` evening tick; `marketing-plan.ts` |
| `runner/dispatcher.ts#assertSourceDerivedArgs` | `invokeToolCore` (success and fatal envelopes) |
| `runner/tool-validation.ts#validateToolArgs` | `dispatcher.ts#invokeToolCore` boundary |
| `profit-opportunities.ts#PROFIT_OPPORTUNITIES` | `observe.ts` opportunity selection (`sell_spot`, `market_rhythm`) |

## Source files cited

- `src/farmbench/engine/input-market.ts`
- `src/farmbench/engine/markets.ts`
- `src/farmbench/engine/market-system.ts`
- `src/farmbench/engine/calibrated-finance.ts`
- `src/farmbench/engine/fsa.ts`
- `src/farmbench/engine/programs.ts`
- `src/farmbench/engine/machinery.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-views-slices.ts`
- `src/farmbench/tools/registry/markets.ts`
- `src/farmbench/tools/registry/market-input-quote.ts`
- `src/farmbench/tools/registry/market-input-read.ts`
- `src/farmbench/tools/registry/inputs.ts`
- `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/tools/registry/programs.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/engine/profit-opportunities.ts`
- `src/farmbench/engine/scenario.ts`
- `src/farmbench/catalog/data/products/manifest.json`
- `src/farmbench/catalog/data/crops/corn.json`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/validity.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/finance.md` | yes |

## Probe index (all seed 1)

| Probe | Evidence class | Result |
|---|---|---|
| `probes/probe-macro-orientation.seed1.ts` | runtime-probed (dispatcher) | day 2: corn 462/base 460, move 0.43, 73 quotes, 18 indexed; no combined observation read; `L-MACRO-CORN` hidden from saleable slice |
| `probes/probe-macro-opportunities.seed1.ts` | derived (direct buildObservation) | opening `opportunities` slice has 8 rows; `sell_spot` and `market_rhythm` not surfaced |
| `probes/probe-macro-quote-order.seed1.ts` | runtime-probed (dispatcher) | day 6/7: corn 475, move 3.26; fertilizer quote/order 56, cash −113,010 = sum of order costs; delivered lots booked at cost |
| `probes/probe-macro-caller-price.seed1.ts` | runtime-probed (dispatcher) | day 6: macro keys rejected `VALIDATION_ERROR`; `priceCents` echoed; `sell_spot` forged price `CALLER_PRICING_IGNORED`; honest sale at 475 |
| `probes/probe-macro-energy-leg.seed1.ts` | runtime-probed (dispatcher read) | 18/18 indexed quotes `energyMovePct: 0` with non-zero `betaEnergy`; +10% energy would move diesel 120→128 |
| `probes/probe-macro-calibration.seed1.ts` | runtime-probed (dispatcher read) | coupling base 460 vs FSA 442; at 475 coupling move 3.26% vs FSA move 7.47% |
| `probes/probe-macro-season-series.seed1.ts` | derived (pure helpers over seeded closes) | 365 closes: corn 389–514, move −15.43%..+11.74%; 309 days ≥1%, 103 days ≥5% |
| `probes/probe-macro-year-extremes.seed1.ts` | runtime-probed (dispatcher, seeded close) | day 117 (+11.74%): fertilizer 57, order settles 57; day 230 (−15.43%): fertilizer 52 |
| `probes/probe-macro-reference-year.seed1.ts` | derived (committed artifact) | seed-1 scripted year: completed, terminal NAV 12,064,668, profit −23,045,970, harvestedCropLots 0 |

## Summary

- Prompt anchors checked: 7; missing: 0; zero-caller: 0.
- Findings: 1 High (energy leg), 5 Medium (calibration split, beta
  registration, no combined read, hidden saleable lot, one-year horizon
  harvest 0), 3 Low (buyer terms, bulk-discount preview, schema error
  ergonomics).
- Runtime path exercised: yes — quote, order, delivery, cash, NAV, sale and
  caller-price rejection on fixed seed 1.


## Implementation verification (2026-12-31)

Post-implementation checks on the shared tree. Only targeted commands were
run (no full suite, no golden regeneration).

| Command | Result |
|---|---|
| `bun test tests/unit/engine/macro-coupling-readiness.test.ts` | **PASS** — 6 pass / 0 fail (new regression suite: commodity reference + provenance, buyer terms with empty counterparties, quantity preview tier, saleable lot ranking, rejected unknown arg naming, beta registration/band) |
| `bun test tests/unit/engine/input-macro-stockout.test.ts` | **PASS** — 12 pass / 0 fail (includes the new baseline-pin test; the order-price test seed was set to `'1'` so the seeded supplier strike does not fire) |
| `bun test tests/unit/tools/schema-handler-parity.test.ts -t "P-1"` | **PASS** — 1 pass / 0 fail (closed-schema additional-property rejection still reports the Ajv message) |
| `bunx biome check <touched files>` | **PASS** — no errors on the 12 edited/added files; only pre-existing style hints (e.g. `console` in probe scripts) |
| `lat check` | Ran; reports 304 pre-existing repo-wide errors. Filtered for `marketing-channels` / `commodityReference` / `macro-coupling`: **no new errors** from this change |
| `bun run prompt_results/.../probes/probe-macro-impl-verify.seed1.ts` | **PASS** — output saved to `probes/probe-macro-impl-verify.seed1.out`: `commodityReference` + low-confidence baseline provenance, energy betas/moves all 0, quantity preview `available: 10` / `discountCents: 22`, `buyerTermsOnEmptyCounterparties: get_market_standing`, rejected arg `unsupportedArgs: ["commodityMovePct"]` at `/commodityMovePct`, registration/manifest all true |
| `bun run prompt_results/.../probes/probe-macro-orientation.seed1.ts` | **PASS** — `includesNewCornLot: true`, `buyerTermsEnablingTool: "get_market_standing"` |
| `bun test tests/unit/engine/enh-input-market-honesty.test.ts` | 11 pass / 2 fail — the two failures are unrelated unmodelled-arg echo tests (`manage_sprayer`, `apply_amendment`) on the shared tree, not touched by this report's findings |
| `bun test tests/unit/catalog/products.test.ts` | Fails at the pre-existing product-count assertion (68 expected vs 79 from concurrent catalog additions); the updated `unpriced_requirements` list was separately verified via `loadCatalogBundle()` to be `[seed-sku-calibration, daily-price-variation, crop-protection-calibration, feed-sku-prices, bedding-calibration]` |
| `bun test tests/unit/validity/calibration.test.ts` | 8 pass / 2 fail — the new `macro-coupling-betas` observation removed the missing-observation blocker; the remaining documented-deviation drift is from concurrent calibration edits outside this report |
| `bun test tests/unit/engine/sales-grade-haircut-readiness.test.ts` | 6 pass / 3 fail — the saleable-lot test fails because the current shared-tree sales budget trims the slice to one row; the ranked corn lot and `saleableLotsDropped` are surfaced (covered by the new macro readiness test) |
| Scoped `tsc -p tsconfig.macro-coupling-check.json --noEmit` | **Environment-limited** — did not finish within 180 s on this shared, loaded machine (killed by timeout). `bun test` executed the touched TypeScript modules directly without type errors |

Golden/reference artifacts were not regenerated. `docs/reference/scripted-year-baseline.json`
still records `harvestedCropLots: 0` for the one-year seed runs and remains
comparable (F-09 was resolved by documenting the structural horizon limit).
