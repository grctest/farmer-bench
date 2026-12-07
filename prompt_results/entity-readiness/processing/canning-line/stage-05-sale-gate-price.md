# Stage 5 - Sale gate and price authority

Every outlet enforces the finished-good gate and ignores caller prices, but `sell_product` pays the 1,200 ¢/kg register while `sell_direct` is capped at book value; the processing tool redirects canning output to `sell_direct`.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Price register | 1,200 ¢/kg for `processed_canning` | `value-added-processing.ts:103`, `:206-214` | source-verified |
| Gate | spoilage + traceability + withdrawal | `value-added-processing.ts:434-469` | source-verified |
| Gate parity | all outlets call the gate | `market-channels.ts:809-827`; `markets.ts:203-214`; `markets-specialty.ts:966-984`; `market-system.ts:1475-1487`; `community.ts:437-451` | source-verified |
| Caller price ignored | price args echoed | `market-channels.ts:857-865`; `markets.ts:130-138`, `:868-873` | source-verified |
| Product settlement | `sellSpotLot` at register, 2× anti-mint cap | `markets.ts:215-231`; `engine/markets.ts:942-950` | source-verified |
| Direct settlement | `min(bookPerKg, register)`, then channel/standing | `market-channels.ts:1100-1137`; `market-sale-paths.ts:633-700` | source-verified |
| Redirect | canning/freezing output hints `sell_direct` | `tools/registry/value-added-processing.ts:129-132` | source-verified |
| First-lot selection | `sell_product` picks first matching lot | `markets.ts:170-175` | source-verified |

## Trace

- Outlets: `sell_direct` (`market-channels.ts:412`), `sell_product` (`markets.ts:838`).
- Availability: `sell_product` enabled by value-added inventory (`tools/registry.ts:734-770`).
- Settlement: `sellSpotLot` posts cash + `crop_sales` (`markets.ts:965-997`).

## Key findings

**F-CANNING-01 (High) - outlet price disparity.** Per kg raw produce consumed (r = raw ¢/kg, illustrative r = 20):
- processing cost = 14 × 25/60 + 310 = 315.83 ¢/kg
- book per finished kg = (315.83 + r)/0.9 ≈ 373 ¢
- `sell_direct` payable ≈ 373 ¢/kg vs `sell_product` 1,200 ¢/kg

At 240 kg/day (216 kg output): product gross ≈ 259,200 ¢/day; direct gross ≈ 80,590 ¢/day.

**F-CANNING-03 (Medium) - redirect steers to the lower outlet.** `tools/registry/value-added-processing.ts:129-132` returns `redirect: ['sell_direct']` for canning, yet direct is the outlet that caps at book. The hint points away from the register price.

## Stage verdict

Partially functional.
