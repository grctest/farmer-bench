# Stage 5 - Sale gate and price authority

Every outlet enforces the finished-good gate and ignores caller prices, but `sell_product` and `sell_direct` settle the same butter lot at different prices: product pays the 9,500 ¢/kg register, direct is capped at book value.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Price register | 9,500 ¢/kg for `processed_butter` | `value-added-processing.ts:80`, `:206-214` | source-verified |
| Gate | spoilage + traceability + withdrawal | `value-added-processing.ts:434-469` | source-verified |
| Gate parity | sell_direct, sell_product, specialty, market system, community all call the gate | `market-channels.ts:809-827`; `markets.ts:203-214`; `markets-specialty.ts:966-984`; `market-system.ts:1475-1487`; `community.ts:437-451` | source-verified |
| Caller price ignored | price-like args echoed | `market-channels.ts:857-865`; `markets.ts:130-138`, `:868-873` | source-verified |
| Product settlement | `sellSpotLot` at register, anti-mint cap 2× | `markets.ts:215-231`; `engine/markets.ts:942-950` | source-verified |
| Direct settlement | `min(bookPerKg, gradeAdjustedMarket)`, then channel/standing terms | `market-channels.ts:1100-1137`; `market-sale-paths.ts:633-700` | source-verified |
| First-lot selection | `sell_product` picks first matching lot | `markets.ts:170-175` | source-verified |

## Trace

- Outlets: `sell_direct` (`market-channels.ts:412`), `sell_product` (`markets.ts:838`), specialty and contract settlement.
- Availability: `sell_product` enabled by value-added inventory (`tools/registry.ts:734-770`).
- Settlement: `sellSpotLot` posts cash + `crop_sales` (`markets.ts:965-997`).
- Observation: `priceCentsPerKg`, `revenueCents`, `ignoredArgs`.

## Key finding: outlet price disparity (F-BUTTER-01, High)

Per kg raw milk consumed (r = raw milk ¢/kg, illustrative r = 92.6):

- processing cost = 9 × 25/60 + 260 = 263.75 ¢/kg
- book per finished kg = (263.75 + r) / 0.045 ≈ 7,919 ¢
- `sell_direct` payable ≈ 7,919 ¢/kg (register 9,500 not binding)
- `sell_product` payable = 9,500 ¢/kg

At 180 kg/day input (8.1 kg output): product gross ≈ 76,950 ¢/day; direct gross ≈ 64,143 ¢/day. Source-derived arithmetic, not a runtime probe.

## Stage verdict

Partially functional: gate parity correct, price authority not shared.
