# Stage 2 - Premium

Do `directPremiumPct` and `directSalePriceCents` set an engine-derived price the sale settles from?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Helpers | `src/farmbench/engine/direct-channels.ts:92-112` | source-verified |
| Sale caller | `src/farmbench/tools/registry/market-channels.ts:1095-1099` | source-verified |
| Standing source | `getBuyerStanding(state, channelId)` (`market-channels.ts:894-895`) | source-verified |
| Caller price rejected | `IGNORED_SALE_PRICE_ARGS` (`market-channels.ts:857-865`), echoed (`:1253`) | source-verified |
| Grade from state | `directSaleEffectiveGrade` (`market-channels.ts:126-150`) | source-verified |
| Livestock sub-path | headline only, not standing-scaled (`:935-938`, F38-03) | source-verified |

## Trace

- `directPremiumPct(headline, standing)` clamps standing to 0..100 and scales the headline by `standing/100`.
- `directSalePriceCents` rejects a non-positive or non-integer base, then rounds `base * (1 + premium/100)`.
- `sell_direct` passes the catalog headline and the persisted buyer standing; it then runs the result through `settledLotPriceCents` with the lot's quality inputs, so the caller's `priceCentsPerUnit` never reaches settlement.
- For livestock products the branch posts `baseRevenue * (1 + headline/100)` without standing scaling.

## Result

Functional for crop lots. Partial for livestock products (F38-03).
