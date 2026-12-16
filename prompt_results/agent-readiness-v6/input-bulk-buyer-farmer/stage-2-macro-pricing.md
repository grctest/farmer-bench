# Stage 2 — Macro pricing

Verdict: **partially functional**
Evidence: source-verified.

## Question
Do catalog base prices, commodity-index coupling, supplier tiers and shocks produce one honest quote shared by reads and mutations?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents`, `#commodityReferenceMovePct`, `#MACRO_COUPLING_BETAS`, `#macroCouplingReadout` |
| Read path | `src/farmbench/tools/registry/market-input-quote.ts:121` (`supplierQuotedUnitPriceCents`), `:164` (`bulkDiscountCents`), `:198` (`macroCouplingReadout`) |
| Mutation path | `src/farmbench/engine/input-market.ts#placeInputOrder` uses the same `macroAdjustedUnitPriceCents` and supply-shock multiplier before posting |
| Catalog | `src/farmbench/catalog/data/products/*.json` supplier policies carry `bulk_discounts` (e.g. `chemical_dealer`, `fuel_terminal` in `manifest.json:80-117`) |
| Persisted state | `state.market.pricesCents` and `state.market.priceProfiles` |
| Ledger/NAV | quote feeds the prepaid posting |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective **partial**: the commodity leg is applied from the corn reference deviation, but the energy leg is dead (`macroCouplingReadout` returns `energyMovePct: 0`, and `macroAdjustedUnitPriceCents` defaults it to 0 with no caller passing another value). Observable pass; Settled pass; Repeatable pass.

## Consequence
Diesel (0.6 energy beta) and fertilizer (0.25) quotes cannot respond to an energy-index move, so a "buy the energy dip" strategy is not representable. This is IB-2 (IB-04/F-03).
