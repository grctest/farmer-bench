# Stage 2 — Macro pricing (catalog base, index coupling, supplier tiers, shocks → one honest quote)

**Stage verdict: Partially functional.** Reads and mutations share one state-derived quote path (catalog base → shock multiplier → macro adjustment → standing multiplier → bulk tier → rationing), and caller-supplied stock/price labels are ignored or echoed. The **commodity** leg is live; the **energy** leg is published as a beta but always fed a 0 move (F-03, Medium). Shock multipliers are floored at 1 by design, so shocks can raise but never discount a quote.

## Gate assessment

| Gate | Status | Evidence (class) |
|---|---|---|
| Exposed | Pass — `get_input_market` publishes `basePriceCents`, `basePriceProvenance`, `unitPriceCents`, `priceMultiplier`, `commodityMovePct`, `betaCommodity`, `betaEnergy`, `energyMovePct`, `bulkDiscounts`, `discountCents`, `priceShockApplied`, `strikeExpected`. | source-verified `market-input-quote.ts:180-222`; `lat.md/marketing-channels.md:93-95` |
| Reachable | Pass — read is `'*'`; mutations require catalog product + supplier IDs that the read discloses. | source-verified |
| Executed | Pass — `inputMarketQuote` and `placeInputOrder` call the same `macroAdjustedUnitPriceCents`, `supplyShockPriceMultiplier`, seeded draws, `bulkDiscountCents`. | source-verified `market-input-quote.ts:83-95`, `input-market.ts:752-815` |
| Effective | **Partial** — commodity coupling changes quotes; energy betas (diesel 0.6, fertilizer 0.25, chemical 0.15) are inert because `energyMovePct` is hard-coded 0. | source-verified `input-market.ts:57-82,118-141` (F-03) |
| Observable/recoverable | Pass — `ignoredArgs` for forged stock/price; `macroCouplingReadout` discloses betas and `energyMovePct: 0`. | source-verified `input-market.ts:682-683,1003-1007`; `market-input-quote.ts:193-197` |
| Settled/durable | Pass — order cost computed once and prepaid; quote inputs are persisted market/shock state, not caller labels. | source-verified `input-market.ts:813-849,921-933` |
| Repeatable/economical | Pass for commodity leg; not economical for energy leg (no signal to time). | source-verified + economic arithmetic (no runtime) |

## Complete trace

- **Public tool / exact schema:** `get_input_market` (stage 1) is the read; `order_input` (stage 4) is the mutation. Neither accepts a caller price: `READ_ONLY_IGNORED_ARG_KEYS` (`input-schema-fallbacks.ts:764-780`) covers `priceCents`/`price_cents`/`marketValueCents`/`costCents` and `validateToolArgs` echoes them (`tool-validation.ts:77-116,102-105`).
- **Catalog base prices:** diesel 120 c/L (`catalog/data/products/fuel.json:9`), fertilizer products indexed `fertilizer` (`fertilizer.json:10,22,35`), chemicals indexed `chemical` (`crop_protection.json:10,20,30,40,50`). Fallback base in engine `DIESEL_PRICE_CENTS_PER_L = 120` (`fuel-pricing.ts:22`); `dieselQuoteCentsPerL` uses catalog base when published (`machinery.ts:1424-1431`).
- **Commodity-index coupling:** `commodityReferenceMovePct(marketPriceCents, profileBaseCents)` uses the corn reference deviation (`input-market.ts:98-111`); both `inputMarketQuote` (`market-input-quote.ts:91-95`) and `placeInputOrder` (`input-market.ts:763-775`) call `macroAdjustedUnitPriceCents(shockQuotedCents, product.price_index, commodityMove)` with no 4th argument.
- **Energy coupling (defect):** `MACRO_COUPLING_BETAS` publishes commodity+energy betas (`input-market.ts:57-64`); `macroAdjustedUnitPriceCents` defaults `energyMovePct = 0` (`:122`) and `macroCouplingReadout` returns `energyMovePct: 0` for all indexed products (`:68-82`). The design doc confirms this is deliberate pending an energy ticker (`lat.md/marketing-channels.md:93`). **F-03.**
- **Supplier tiers:** catalog `manifest.json` tiers — coop_standard and chemical_dealer 400/700/1000 bps at 10/25/50 units (`:61-73,84-97`), fuel_terminal 200/500 bps at 500/1000 units (`:117-126`); selected highest-qualifying by `.reverse().find` (`market-input-quote.ts:158-169`, `input-market.ts:670-672,804-812`). IB-03 resolved (committed-artifact catalog).
- **Shocks:** `supplyShockPriceMultiplier` stacks active records and floors at 1 (`supply-shocks.ts:113-124`); read path at `market-input-quote.ts:83-90`, mutation path at `input-market.ts:728-759`. `dieselQuoteCentsPerL` applies the same fuel-category multiplier (`machinery.ts:1432-1441`). Shocks are enabled in standard via `systems.ts#catalogSystemOptions:91,101-108` (IB-01 resolved).
- **One honest quote:** read `unitPriceCents` and order `unitPriceCents` are derived from the same helpers with the same seed draws (`uniform(seed,'markets',day,'supplier_strike:...' / 'supplier_price_shock:...')` — `market-input-quote.ts:96-129`, `input-market.ts:707-727,780-797`); supplier standing from `getInputSupplierReputationScore`/`reputationServiceFeeMultiplier` is applied to both (`:76-81,130-133`; `:686-690,798-803`).
- **Caller stock override is ignored, not honored:** `options.supplierStockUnits` is pushed to `ignoredArgs` (`input-market.ts:682-683,1021`), and the authoritative stock is persisted `state.extendedSystems.inputMarket.stock` capped by `INPUT_STOCK_CAPS` (`:676-681`). This closes the "caller stock override" concern.
- **Registration/availability, invariants, ledger, NAV, observation, idempotency:** as stage 1; NAV counts inventory at basis and prepaid expenses (`scoring.ts#collectRawSums:765-814,1922`).

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| One shared macro/shock quote feeds reads and orders | `market-input-quote.ts:83-95` vs `input-market.ts:752-803`; both call `macroAdjustedUnitPriceCents` | source-verified |
| Commodity betas are live (corn deviation) | `input-market.ts:98-111,129-136`; `markets.ts:2041-2047` | source-verified |
| Energy betas never receive a move | `input-market.ts:80` (`energyMovePct: 0`), `:122` (default 0); no caller passes a 4th arg (`market-input-quote.ts:91-95`, `input-market.ts:771-775`, `machinery.ts:1450-1454`) | source-verified (F-03) |
| Supplier bulk tiers exist for chemical and fuel (IB-03 resolved) | `catalog/data/products/manifest.json:84-97,117-126` | committed-artifact |
| Caller stock/price labels cannot forge availability or price | `input-market.ts:682-683,1021`; `tool-validation.ts:77-116` | source-verified |
| Shocks enabled in standard (IB-01 resolved) | `systems.ts#catalogSystemOptions:91,101-108` | source-verified |
| No runtime probe of a fixed-seed quote | operator prohibition | not re-probed |

## Findings raised here

- **F-03 (Medium)** — energy leg inert. Fix/regressions in `findings-and-fixes.md`.
- **F-04 (Medium)** — the macro-dipped diesel quote is then floored at 120 c/L on delivery (detail in stage 3).
