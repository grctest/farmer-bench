# Stage 3 - Pricing and settlement math

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Settlement helper | `contractSettlementCents(quantity, price, discount)` | `engine/specialty-contracts.ts:207-221` | source-verified |
| Discount clamp | `clampSpecialtyDiscountCents` bounded to published max | `specialty-contracts.ts:192-204` | source-verified |
| Fallback factor | `CONTRACT_FALLBACK_FACTOR = 0.8` | `engine/timing-curves.ts:1111` | source-verified |
| Fallback use | no-contract harvest/sale factor | `timing-curves.ts:1137`; `engine/crop-completion-harvest.ts:742`; `engine/market-sale-paths.ts:343` | source-verified |
| Delivery pricing | HTA floats, basis adds spread, min-price takes max(floor, spot), reputation multiplier | `marketing-contracts.ts:1081-1102` | source-verified |
| Shortfall default | `forwardDefaultOutcome` (penalty/loss), not the 0.8 factor | `marketing-contracts.ts:1334-1368` | source-verified |
| Integer cents | settlement checked `Number.isSafeInteger` | `marketing-contracts.ts:1413-1418` | source-verified |
| Re-export | prompt cites `market-sale-paths.ts#contractSettlementCents` | `market-sale-paths.ts:338` | source-verified |

## Trace

Delivery revenue is computed from delivered lots and the persisted contract price, adjusted by pricing variant and persisted buyer standing. Discounts are clamped. Default is priced by `forwardDefaultOutcome` using contracted vs spot price and a published penalty share; the 0.8 factor is the no-contract sale/harvest fallback, not the default price. The prompt's attribution of default pricing to `CONTRACT_FALLBACK_FACTOR` is therefore stale (Low documentation finding).

## Stage verdict

**Fully functional** for pricing. One caller-controlled seam exists at signing (stage 2 finding): when spot is zero the caller's `basePriceCentsPerUnit` becomes the price (`marketing-contracts.ts:528-529`).
