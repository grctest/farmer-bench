# Stage 6 - Caller-proof pricing at every outlet

Price is computed from persisted grade and the engine register; no outlet accepts a caller price. Cull is barred from premium outlets (FG-01 resolved).

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Grade table | `GRADE_DISCOUNTS` | `src/farmbench/engine/grade-discounts.ts:61-64` | Pass |
| Settlement | `settledLotPriceCents` | `src/farmbench/engine/market-sale-paths.ts:474-530` | Pass |
| `sell_direct` no price | ignored args | `src/farmbench/tools/registry/market-channels.ts:855-859` | Pass |
| `sell_product` no price | `sellFinishedGoodLot` | `src/farmbench/tools/registry/markets.ts:145-250` | Pass |
| Cull gate | persisted grade | `market-channels.ts:184`; `markets-specialty.ts:1125` | Pass |
| a > b > c | 0/.08/.22 discounts | `grade-discounts.ts:61-63` | Pass |

## Trace

- `GRADE_DISCOUNTS` gives florist_a 0, florist_b 0.08, florist_c 0.22, cull 0.65 (`grade-discounts.ts:61-64`).
- `settledLotPriceCents` overrides a passed grade label with lot-carried quality truth (`market-sale-paths.ts:474-530`).
- Cull bunches are excluded from premium florist outlets (`market-channels.ts:184`; `markets-specialty.ts:1125`).

## Verdict

Fully functional: caller-proof and grade-ordered.
