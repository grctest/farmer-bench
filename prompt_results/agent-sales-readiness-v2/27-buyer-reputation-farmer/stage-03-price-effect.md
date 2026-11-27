# Stage 3: Price effect

**Auditor question.** Trace reputationPriceMultiplier and counterpartySalePriceCents; does reputation change cash?

## Design claim

A trusted buyer should pay more than a low-standing buyer, from engine state only.

## Source-verified evidence

`engine/reputation.ts#reputationPriceMultiplier:106-109` is `0.95 + score/1000` (neutral 50 → 1). `engine/buyer-standing.ts#getBuyerStanding:81-125` blends reputation, delivery standing and regulator compliance into `priceMultiplier`; `engine/market-system.ts#counterpartySalePriceCents:1040-1057` multiplies the state market price by that multiplier. Live caller: `tools/registry/markets-tool-sell-spot.ts:206-217`; also `market-sale-paths.ts:230-244` applies the multiplier after the grade floor, `marketing-contracts.ts:1040` for forward settlement, and `elevator.ts:1193` for terms.

## Runtime / artifact evidence

Pure-helper probe: score 15/50/85 → price 0.965/1/1.035; terms 0.93/1/1.07. Runtime-probed pure helpers.

## Verdict

**WORKS — reputation reaches realized cash through multiple sale paths.**

## Fix

None.

