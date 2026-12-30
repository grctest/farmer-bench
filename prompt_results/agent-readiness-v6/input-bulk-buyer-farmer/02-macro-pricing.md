# 2. Macro pricing

**Verdict: Partially functional.** Catalog bases, supply-shock multipliers, supplier standing, seeded supplier price shocks, and the commodity leg are applied identically on the read and order paths. The energy leg is dead (IB-F04) and the diesel order quote omits the published delivery fee (IB-F11).

## Scope

Verify catalog base prices, commodity-index coupling, supplier tiers, and shocks produce one honest quote shared by reads and mutations.

## Evidence matrix

| Gate | Requirement | Public surface / schema | Registration / handler | Engine / state | Result | Evidence |
|---|---|---|---|---|---|---|
| Exposed | Catalog bases | `get_input_market.products[]` emits `basePriceCents` + `basePriceProvenance` | `market-input-quote.ts#inputMarketQuote` | reads `catalog.products` (`fertilizer-n` 55, `fertilizer-p2o5` 60, `fertilizer-k2o` 55, `herbicide-broadleaf` 1850 c/L, `herbicide-grass` 2200 c/L, `diesel` 120 c/L) | **Pass** | `source-verified`: `catalog/data/products/*.json` |
| Reachable | Shock state read | `get_input_market.activeShocks`, `shockIds`, `rationingPct` | same | `activeSupplyShocks`, `supplyShockPriceMultiplier` | **Pass** | `source-verified` |
| Executed | One price composition | `unitPriceCents` = `base × shockMultiplier → macroAdjustedUnitPriceCents(commodity) → supplierStandingPriceMultiplier → seeded supplier price shock` | `placeInputOrder` and `inputMarketQuote` share the helpers | `supplyShockPriceMultiplier`, `macroAdjustedUnitPriceCents`, `supplierQuotedUnitPriceCents`, `reputationServiceFeeMultiplier` | **Pass except energy** | `source-verified`: same order of operations |
| Effective | Commodity coupling | corn deviation from `priceProfiles.corn.basePriceCents` → `commodityMovePct` | both read and order | `commodityReferenceMovePct`; betas fertilizer 0.35/0.25, chemical 0.2/0.15, diesel 0.1/0.6, feed 0.45/0.05 | **Pass (commodity leg)** | `source-verified`: `input-market.ts#macroAdjustedUnitPriceCents` |
| Effective | Energy coupling | `betaEnergy`, `energyMovePct` | both read and order pass no energy move | `macroAdjustedUnitPriceCents(..., energyMovePct = 0)`; `macroCouplingReadout` returns `0` | **Fail (IB-F04)** | `source-verified`: 3 live call sites all omit the 4th argument |
| Effective | Supplier bulk tiers | `bulkDiscounts`, `discountCents` | `bulkDiscountCents` on `fulfillable` (order) / `available` (quote) | `coop_standard` & `chemical_dealer`: 10/25/50 → 4/7/10%; `fuel_terminal`: 500/1000 L → 2/5% | **Pass with caveat** | `source-verified`: `catalog/data/products/manifest.json`; quote/order thresholds differ (IB-F07) |
| Effective | Supply-shock quote | `priceMultiplier`, `priceShockApplied`, `shockIds` | quote and order from the same `activeSupplyShocks` snapshot | `supplyShockPriceMultiplier` floors at 1 and stacks multiplicatively | **Pass** | `source-verified` |
| Effective | Seeded supplier shock / strike | `priceShockApplied`, `strikeExpected` | both use `uniform(seed,'markets',day,key)` | `SUPPLIER_PRICE_SHOCK_PROBABILITY = 0.2`, `_PCT = 25`; `SUPPLIER_STRIKE_PROBABILITY = 0.15` | **Pass** | `source-verified`: same RNG keys in both paths |
| Effective | Standing multiplier | `supplierStandingPriceMultiplier` | both call `reputationServiceFeeMultiplier(supplierScore)` | score from `state.reputation.counterparties` (default 50 → 1.0) | **Pass** | `source-verified` |
| Observable | Quote honesty | unit price, multiplier, commodity move, betas, provenance | `inputMarketQuote` | reads the same state as the order path | **Pass except energy** | `source-verified` |
| Settled | Order posts the quoted price | `placeInputOrder` computes `costCents = unitPriceCents × fulfillable − discountCents` | `postLedgerEntry(prepaid_expenses debit / cash credit)` | `diesel` order ignores the 15 c/L yard delivery adjustment (IB-F11) | **Pass for non-fuel; fail for fuel parity** | `source-verified` |

## End-to-end trace

| Step | Public tool/action | Registration & availability | Handler | Engine mutation | Night/scheduler | Persisted state | Observation/alert | Ledger/NAV | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Quote derivation | `get_input_market` | `markets`, phase `*` | `markets.ts` order 74 | none | none | reads `state.market.pricesCents`, `priceProfiles` | per-product quote | none | `market-input-quote.ts#inputMarketQuote` | source-verified |
| Commodity move | (internal) | — | same | `commodityReferenceMovePct(corn, profileBase)` | — | `state.market.priceProfiles['corn'].basePriceCents` | `commodityMovePct` | — | `input-market.ts#commodityReferenceMovePct` | source-verified |
| Macro adjust | (internal) | — | same | `macroAdjustedUnitPriceCents(shockQuoted, priceIndex, commodityMove)` | — | none | `betaCommodity`, `betaEnergy`, `energyMovePct` | — | `input-market.ts#macroAdjustedUnitPriceCents`, `#macroCouplingReadout` | source-verified |
| Shock multiply | (internal) | — | same | `supplyShockPriceMultiplier(active, category, productId)` | supplyShocks tick rolls records | `state.supplyShocks.records` | `priceMultiplier`, `shockIds` | — | `supply-shocks.ts#supplyShockPriceMultiplier` | source-verified |
| Standing | (internal) | — | same | `reputationServiceFeeMultiplier(score)` | order settlement credits +1/+2 | `state.reputation.counterparties` | `supplierStandingPriceMultiplier` | — | `reputation.ts#reputationServiceFeeMultiplier` | source-verified |
| Order settlement | `order_input` | `inputs`, phase `M/A/E` | `inputs.ts` order 51 | `placeInputOrder` | market tick delivers | `scheduled` + `prepaid_expenses` | `INPUT_ETA_REVISED` on shortfill | debit prepaid / credit cash | `input-market.ts#placeInputOrder`; `ledger.ts#postLedgerEntry` | source-verified |

## Arithmetic notes (source-derived)

- Fertilizer quote: `55 c/lb × shockMultiplier × (1 + (0.35·commodity + 0.25·energy)/100) × standingMultiplier`. With energy effectively 0, a +10% corn move raises fertilizer-n by 3.5% (to ≈56.9 c/lb) before shocks.
- Diesel quote: `120 × (1 + (0.1·commodity + 0.6·energy)/100)`; with energy 0, a +10% corn move raises diesel by 1% to 121 c/L.

## Findings in this stage

- **IB-F04 (Medium)** — dead energy beta.
- **IB-F11 (Low)** — the diesel input quote omits the published 15 c/L yard delivery and 20 c/L pump adjustments (`fuel.json#quote_adjustments`), while `refuel` and `get_observation.fuel` use the constants.

## What was not verified

- No fixed-seed dispatcher probe was run. Whether `--seed 1` actually strikes or price-shocks `fuel_terminal` on a given day is not claimed.
