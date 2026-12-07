# Stage 5 - Sale gate and price authority

Every outlet enforces the same finished-good gate, and caller-supplied prices are ignored. But the two sale outlets do **not** settle the same lot at the same price: `sell_product` pays the 8,500 ¢/kg register, while `sell_direct` caps the payable price at the lot's book value.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Price register | `finishedGoodPriceCentsPerKg('processed_cheese') = 8500` | `value-added-processing.ts:206-214`, `:67` | source-verified |
| Gate | `finishedGoodSaleGate` checks spoilage, traceability and withdrawal from persisted lot/batch state | `value-added-processing.ts:434-469` | source-verified |
| Gate at sell_direct | enforced before settlement | `src/farmbench/tools/registry/market-channels.ts:809-827` | source-verified |
| Gate at sell_product | enforced inside `sellFinishedGoodLot` | `src/farmbench/tools/registry/markets.ts:145-251`, `:203-214` | source-verified |
| Gate at specialty/other outlets | enforced | `markets-specialty.ts:966-984`; `market-system.ts:1475-1487`; `community.ts:437-451` | source-verified |
| Caller price ignored (direct) | price-like args collected as `ignoredArgs` | `market-channels.ts:857-865` | source-verified |
| Caller price ignored (product) | `FINISHED_GOOD_PRICE_ARGS` echoed, never used | `markets.ts:130-138`, `:868-873` | source-verified |
| Product sale price | `sellSpotLot(..., priceCentsPerKg, ..., authoritative=register)` pays register | `markets.ts:215-231`; `src/farmbench/engine/markets.ts:942-950` | source-verified |
| Direct sale price | `channelPrice = f(register, channel premium, standing)`, then `payable = min(bookValuePerKg, gradeAdjustedMarket)` | `market-channels.ts:1054-1137`; `src/farmbench/engine/market-sale-paths.ts:633-700` | source-verified |
| Lot selection (product) | first lot with matching product and quantity > 0 | `markets.ts:170-175` | source-verified |
| Lien guard | resolved lot id, `SALE_REQUIRES_LIEN_RELEASE` | `market-channels.ts:742-758`; `markets.ts:176-179` | source-verified |

## Trace

- Outlets: `sell_direct` (`market-channels.ts:412`) and `sell_product` (`markets.ts:838`); also specialty settlement and contract delivery paths.
- Availability: `sell_product` is livestock-only but enabled when value-added inventory exists (`registry.ts:734-770`).
- Engine mutation: `sellSpotLot` consumes the lot and posts cash + crop_sales (`markets.ts:851-1048`).
- Settlement price sources differ (see below).
- Observation: sale data echoes `priceCentsPerKg`, `revenueCents`, `ignoredArgs`.
- Ledger/NAV: cash debit, `crop_sales` credit (`markets.ts:965-997`); inventory reduces by consumed value.
- Invariants: anti-mint cap `2×authoritative` (`markets.ts:942-949`) - both prices are far below it.

## Key finding: outlet price disparity (F-CHEESE-01, High)

`settledLotPriceCents` receives `valueCents: lot.valueCents` and `quantity: lot.quantity` from `market-channels.ts:1100-1115`. With no explicit per-unit value, it derives `bookPerKg = valueCents/quantity` and then pays `min(bookPerKg, marketPrice)` (`market-sale-paths.ts:640-700`). For a finished good, `bookPerKg` is the cost basis (raw value + labour + energy) divided by the small yielded output mass, which is normally **below** 8,500. The register therefore acts only as an upper cap on the direct channel.

Source-derived arithmetic per kg of raw milk consumed (r = raw milk ¢/kg, illustrative r = 92.6 from the 42 ¢/lb catalog quote):

- processing cost = 18 min × 25/60 + 420 = 427.5 ¢/kg consumed
- book per finished kg = (427.5 + r) / 0.11 ≈ 4,728 ¢ at r = 92.6
- `sell_direct` payable ≈ 4,728 ¢/kg (register 8,500 is not binding)
- `sell_product` payable = 8,500 ¢/kg

At 120 kg/day input (13.2 kg output): `sell_product` gross ≈ 112,200 ¢/day; `sell_direct` gross ≈ 62,412 ¢/day. This is source-derived arithmetic, not a runtime probe; the raw-lot value is set by the milking path and is used only to show the direction of the gap.

The design doc states the intent plainly: "`sell_direct` and `sell_product` accept `processed_*` lots, price them from that register" (`lat.md/crop-operations.md:98`). The direct channel does not do this.

## Stage verdict

Partially functional. Gate parity is correct; price authority is not shared across outlets.
