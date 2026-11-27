# Stage 2: Macro pricing — input-bulk-buyer-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Catalog base prices, commodity-index coupling, supplier tiers and shocks producing one honest quote shared by reads and mutations.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Price authority | `macroAdjustedUnitPriceCents(base, priceIndex, commodityMove, energyMovePct=0)` | source-verified |
| Betas | `MACRO_COUPLING_BETAS` has commodity and energy coefficients per index | source-verified |
| Order quote | `placeInputOrder` passes a computed `commodityMove` but no energy move | source-verified |
| Diesel quote | `dieselQuoteCentsPerL` likewise passes commodity only | source-verified |
| Supplier tiers | `supplierOrderFill` and `bulkDiscountCents` derive discount from catalog policy | source-verified |
| Shock quote | `supplyShockPriceMultiplier` is consulted only where the shock seam exists | source-verified |
| Caller price | No handler accepts a unit price; caller stock keys are ignored | source-verified |
| Ledger / NAV | Quote settles once on the order | source-verified |

## Positive path

A catalog-priced input quote responds to the published commodity beta and supplier tier identically in read and mutation.

## Negative / guard path

**IB-04:** the energy beta is dead — no production caller supplies `energyMovePct`, so an energy move never changes a quote. **IB-01:** in standard no shock multiplier is ever applied.

## Exact source citations

- src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents#MACRO_COUPLING_BETAS#placeInputOrder#bulkDiscountCents
- src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL
- src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

- **IB-04 (Medium):** dead energy coupling.
- **IB-01 (High):** shocks absent in standard.
