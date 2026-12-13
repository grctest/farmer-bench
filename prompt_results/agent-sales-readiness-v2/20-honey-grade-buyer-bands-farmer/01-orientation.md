# Stage 1 - Orientation: honey grade, buyer standing, capacity bands and sale terms

## What the loop needs

Before committing a honey lot the agent should see: the honey grade (worst case, not one hive), the buyer band and premium, the channel capacity in lb, and the expected price multiplier.

## Source trace

- `src/farmbench/engine/observe-views.ts:1264-1303` (`credentials`): `honeySaleBlocked`, `honeyGrade {grade, moisturePct, priceMultiplier}` from `honeyGradeFromHiveState` on the **lead hive only** (`leadHive = state.apiary[0]`, lines 1270-1282), and `honeyBuyerPremiumPct` from `buyerStandingPremiumPct(leadHive?.buyerStanding?.band)`.
- `slices.buyerStanding` (1305-1343) publishes counterparty score/band/priceMultiplier/termsMultiplier with `enablingTool: 'get_market_standing'`.
- `manage_bees action=standing` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1630-1689`) publishes the full standing, a `standingAdjustedQuoteCents` and per-colony persisted standing.
- `getHousingGuide`/apiary status tools publish the rest.

## What works

Grade, band and the band premium are visible; buyer standing has a readout with the adjusted quote.

## What is broken or missing

- Capacity bands (preferred 2,000 lb / reliable 500 / watch 100) are enforced only in the sale handler (`registry-livestock-sales.ts:1126-1131`); nothing in observation or `manage_bees` reports them (F-20-02).
- The displayed honey grade is the lead hive's, not the worst across hives that settlement uses (F-20-05).

## Fix

Publish `channelCapacityLb` and the worst-case grade in the apiary slice, using `buyerChannelGate` for the preview.
