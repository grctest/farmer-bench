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

