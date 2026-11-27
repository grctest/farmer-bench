# Stage 6 — Decay-to-price


**Verdict: Pass (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Grade discount table is canonical | source-verified | grade-discounts.ts:21 `GRADE_DISCOUNTS` (a=0,b=0.08,c=0.22,cull=0.65) |
| Every sale outlet uses `settledLotPriceCents` | source-verified | markets.ts:763, market-channels.ts:933, markets-tool-sell-spot.ts:522, markets-specialty.ts:1299, logistics.ts:1627 |
| Decayed grade reaches price | source-verified | crop-quality.ts:782 (valueFactor from `flower.grade`) |

## Trace

`settledLotPriceCents` (market-sale-paths.ts:128-141) uses the canonical `GRADE_DISCOUNTS`; all listed sale tools consume it, so a warm-held lot that decayed to cull earns visibly less and cannot be sold as florist_a by caller label. This satisfies the decay-to-price gate for flower lots, independently of a cooler asset.
