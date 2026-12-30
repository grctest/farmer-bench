# Findings and fixes

Severity-ranked findings for the macro-coupling farmer lens, re-derived on
2026-12-28 from the current tree and fixed-seed (`--seed 1`) probes.

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | **High** | **Energy leg of the beta table is dead.** `MACRO_COUPLING_BETAS` defines non-zero energy betas (fertilizer 0.25, chemical 0.15, diesel 0.60, feed 0.05) but every live caller of `macroAdjustedUnitPriceCents` passes only the commodity move, `macroAdjustedUnitPriceCents` defaults `energyMovePct = 0`, and `macroCouplingReadout` hard-codes `energyMovePct: 0`. Diesel (the most energy-exposed input) moves only ±1c/L over a full seeded year. | Either wire an energy reference into `get_input_market`, `placeInputOrder` and `dieselQuoteCentsPerL` and publish the real `energyMovePct` from `macroCouplingReadout`, or zero the energy betas and drop the promise from the readout. Touches `src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents`, `#macroCouplingReadout`, `#placeInputOrder`; `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`; `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`. |
| F-02 | **Medium** | **Calibration authority split.** The coupling baseline is `state.market.priceProfiles['corn'].basePriceCents` (catalog estimate, 460, `confidence: low`), not `FSA_CALIBRATED_REFERENCE_CENTS.corn` (442). At corn 475 the coupled move is +3.26% vs +7.47% under the FSA reference. `FSA_CALIBRATED_REFERENCE_CENTS` is only read by `engine/fsa.ts` and the ARC/PLC programs. | Document the coupling baseline explicitly (and publish it on `get_input_market`), or pass a calibrated input-index baseline into `commodityReferenceMovePct` at the two call sites (`input-market.ts#placeInputOrder`, `market-input-quote.ts#inputMarketQuote`). Extend the calibrated table if it is to cover non-FSA crops. |
| F-03 | **Medium** | **Beta table is unregistered provisional data.** `MACRO_COUPLING_BETAS` is commented "provisional … pending external review" but has no `PROVISIONAL_REGISTER` row, no calibration band, and the product manifest still lists `input-index-coefficients` as an open requirement. Calibration/provenance reports cannot see the four numbers. | Add a `provisional('macro-coupling-betas', …, owner, tolerance, …)` row in `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` and a matching band in `src/farmbench/validity/calibration.ts#CALIBRATION_BANDS`; update `catalog/data/products/manifest.json#unpriced_requirements` when closed. |
| F-04 | **Medium** | **No combined commodity + input readout.** `get_observation` carries neither the commodity price board nor input quotes; `get_input_market` publishes the derived `commodityMovePct` but not the corn price or profile base it was computed from. The agent must call `get_market_prices` and `get_input_market` and reconcile them itself; `observationHasInputQuotes` and `observationHasCommodityBoard` are both false in the seed-1 probe. | Add `commodityReference: {crop:'corn', priceCents, basePriceCents, movePct}` to `inputMarketQuote` (or a macro block to `buildObservation`). `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`; `src/farmbench/engine/observe.ts#buildObservation`. |
| F-05 | **Medium** | **Sales slice can hide the just-harvested lot.** `buildSalesObservationSlices` sorts all positive-quantity inventory by id and slices to `SALES_SLICE_LIMIT` (4) before seller/quality filtering; the 900-char `boundSalesSlices` budget then trims to one row. On seed 1 a 1,000 bu corn lot `L-MACRO-CORN` was absent from `get_observation.sales.saleableLots`; only opening lot `L-001` appeared. | Filter to sellable lots first, then rank by value/freshness; when trimmed, publish `saleableLotsDropped` and `enablingTool: 'get_inventory'`. `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`; `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices`. |
| F-06 | **Low** | **`buyerTerms` missing on a fresh run.** The observation emits `sales.buyerTerms` only when the counterparty list is populated; on day 2 the seed-1 probe returned `buyerTermsEnablingTool: null`, so there is no elevator standing/premium read at the start. | Emit the elevator standing band/multiplier whenever `state.reputation` exists, independent of counterparty rows. `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (buyerTerms block). |
| F-07 | **Low** | **Bulk discount is quoted at max availability, ordered at filled quantity.** `get_input_market` computes `discountCents` for the largest available tier, while `placeInputOrder` computes it on the fulfilled quantity (900 of 1,000 lb on seed 1). The agent sees a tier it may not reach; this is documented but not actionable from the quote. | Accept an optional `quantity` preview on `get_input_market` and price that tier, or return the full tier table (already returned) with a `tierForRequestedQuantity` helper. `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`. |
| F-08 | **Low** | **Generic schema error for rejected macro keys.** `get_input_market` with a caller `commodityMovePct` returns `VALIDATION_ERROR` with only Ajv's `must NOT have additional properties` and no offending key; the caller must guess which arg was refused. | Route rejected keys through the existing `unsupportedArgs` list in `src/farmbench/runner/tool-validation.ts#validateToolArgs` with `path` per key. |
| F-09 | **Medium** | **The committed one-year horizon yields zero harvested crop lots.** `docs/reference/scripted-year-baseline.json` seed 1 records `harvestedCropLots: 0` at `days: 365`, so the full-year fixed-seed driver cannot close the macro-coupled input→sale loop; the sale half is only reachable in a second year or a custom driver. | Allow the scripted reference driver to harvest before the year closes (early-corn planting on the committed calendar) or document the 365-day horizon limit for this persona. `src/farmbench/runner/scripted.ts#runScriptedFarmYears` / `scripts/reference-year-common.ts#computeReferenceAttempts`. |

## Evidence classes per finding

- F-01 — `source-verified` (all three live call sites pass three args;
  `macroCouplingReadout` returns 0) + `runtime-probed`
  (`probes/probe-macro-energy-leg.seed1.out`).
- F-02 — `source-verified` (no coupling caller of the FSA table) +
  `runtime-probed` (`probes/probe-macro-calibration.seed1.out`).
- F-03 — `source-verified` (register/band absence; manifest requirement).
- F-04 — `source-verified` + `runtime-probed`
  (`probes/probe-macro-orientation.seed1.out`).
- F-05 — `source-verified` + `runtime-probed`
  (`probes/probe-macro-orientation.seed1.out`).
- F-06 — `runtime-probed` (`probes/probe-macro-orientation.seed1.out`).
- F-07 — `source-verified` + `runtime-probed`
  (`probes/probe-macro-quote-order.seed1.out`).
- F-08 — `runtime-probed` (`probes/probe-macro-caller-price.seed1.out`).
- F-09 — `source-verified` + `derived`
  (`probes/probe-macro-reference-year.seed1.out`,
  `docs/reference/scripted-year-baseline.json`).

Every finding is anchored to a `src/...ts#symbol` with its live-caller chain
or to a fixed-seed `--seed 1` dispatcher probe in `probes/`.

## Regression tests

- F-01: add a test that `get_input_market` exposes a non-zero `energyMovePct`
  once an energy reference exists (or that `energyMovePct` is `null` with
  `energyLegWired: false` when betas are zero).
- F-02: pin `commodityReferenceMovePct` to the chosen baseline in
  `tests/unit/engine/input-macro-stockout.test.ts`.
- F-05: construct a state with 5 positive lots including a fresh corn lot and
  assert the corn lot is surfaced in `sales.saleableLots`.
- F-07: order quantity 1,000 lb with 900 fulfilled and assert the quote
  `discountCents` is documented against the fulfilled quantity.

