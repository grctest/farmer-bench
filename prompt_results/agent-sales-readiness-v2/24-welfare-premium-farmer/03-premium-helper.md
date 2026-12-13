# Stage 3 - Premium helper

Question: find live callers of `welfarePremiumMultiplier`; does a score above 65 raise cash?

## Evidence chain

- Authority: `src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier` (`livestock-welfare.ts:77-93`): below 50 returns `0.9 + score/50*0.1` (0.9..1.0); at/above 50 returns `1 + max(0, (score-65)/35) * 0.08` (1.0 at 65, up to 1.08 at 100).
- Live settlement callers:
  - product sale: `src/farmbench/tools/livestock/registry-livestock-sales.ts:1084-1085` computes the multiplier from the sold herds' head-weighted score (or the processing-time score for meat-chicken) and multiplies `settlementStageMultiplier` at `:1236-1241` into `baseRevenueCents` (`:1247-1250`).
  - processor delivery (depth outlet): `src/farmbench/engine/livestock-processing.ts:1136-1141` includes it in `processorTransportSettlement.payoutMultiplier`, consumed at `registry-livestock-depth.ts:770-800`.
  - processor delivery (cull outlet): `tools/registry/markets.ts:1778-1805` uses the same transport settlement for the scheduled payout.
  - acceptance pricing: `processorDeliveryAcceptance` (`livestock-processing.ts:1012-1016`) reports it inside `priceMultiplier`.
- Read-only callers: `observe-alerts.ts:3651`, `registry-livestock-depth.ts:410/894`, `registry-livestock.ts:2795`, `registry-livestock-depth.ts:787` (ratio), `markets.ts:1972` (`publishedWelfareMultiplier`).

## What works

The helper is not advisory: it is multiplied into livestock-product revenue and processor payouts, and the same curve is used for reporting and acceptance. A score above 65 raises cash; below 50 cuts it.

## What is broken or missing

- **The published maximum cannot be reached.** The component maxima sum to 98 (25+20+20+10+10+10+3), so `premiumShare` peaks at (98-65)/35 = 0.943 and the paid premium peaks at ~7.5%, never the published 8% (`WELFARE_MAX_PREMIUM`, `livestock-welfare.ts:30`).
- **Exactly 65 pays nothing.** `welfareBand(65)` is `good` (`livestock-welfare.ts:70-71`) while `welfarePremiumMultiplier(65)` is 1.0. The band label suggests a premium at the boundary that the curve does not pay.
- Product sale welfare is the current herd score at sale, not the score when the product was produced (except meat-chicken, which carries `processingQuality.welfareScore`, `registry-livestock-sales.ts:1056-1064`). Milk and eggs produced under poor welfare can be sold after care improves the score, and vice versa.
- `markets.ts:1971-1972` reports both `welfareMultiplier` (acceptance, includes weight penalty) and `publishedWelfareMultiplier` (pure curve) under similar names.

## Agent impact

The agent's expected premium is slightly optimistic (8% published, 7.5% max) and can be gamed at the margin by timing care before sale.

## Fix

- Normalize the component maxima to 100 (or scale `premiumShare` by the achievable maximum) so the published 8% is reachable.
- Move the band boundary to `> 65` or start the premium at 65.
- Freeze welfare on the lot at production (`welfareScoreAtProduction`) and use it at sale for all products, as meat-chicken already does.
- Rename the acceptance figure to `welfareWeightAdjustedMultiplier`.
