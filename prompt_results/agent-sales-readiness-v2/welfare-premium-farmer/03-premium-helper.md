# Stage 3 — Premium helper

**Question:** find live callers of `welfarePremiumMultiplier`; does a score above
65 raise cash?

## What the source shows

- `src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier(score)`:
  below `WELFARE_MINIMUM_STANDARD` it returns `0.9 + (score/50) * 0.1` (0.9 at 0, 1.0 at 50); at or above 50 it returns
  `1 + max(0, (score - 65)/(100 - 65)) * 0.08`, so exactly 1.0 at 65 and up to 1.08 at 100.
- Live callers:
  - `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` computes
    `welfareMultiplier = welfarePremiumMultiplier(welfareScore)` and folds it into
    `settlementStageMultiplier`;
  - `engine/livestock-processing.ts#processorDeliveryAcceptance` uses
    `welfarePremiumMultiplier - 1` in its `priceMultiplier`;
  - `#cullSettlement...`/delivery pricing helpers read the same curve
    (`livestock-processing.ts` line ~1140);
  - the herd welfare report exposes it as `premiumMultiplier`.

## Verdict

**Works.** Above 65 the premium rises to 8%; the same curve is used for processor pricing and product sale, so they cannot disagree.

## Evidence

Source-verified: `engine/livestock-welfare.ts#welfarePremiumMultiplier`,
`tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`,
`engine/livestock-processing.ts#processorDeliveryAcceptance`.
