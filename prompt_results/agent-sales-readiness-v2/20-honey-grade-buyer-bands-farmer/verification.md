# Verification

## Fixed evidence setup

- Seed 42 (brief); prompt persona suggests `--seed 1`.
- Current ruleset, standard diversified farm, 365 days.
- No harness, `bun test` or lat CLI was run. Runtime behaviour is **not re-probed**.

## Verified in source

- `honeyGrade` (`apiary-quality.ts:128-180`) and `honeyGradeFromHiveState` (691-710).
- Sale quality multiplier (`registry-livestock-sales.ts:197-215, 555-583, 1102-1109`).
- `buyerStanding` (`apiary-quality.ts:497-549`) and `BUYER_BAND_PREMIUM_PCT` (463-470).
- `buyerChannelGate` (`apiary-quality.ts:963-993`) and sale band/cap enforcement
  (`registry-livestock-sales.ts:970-1034`).
- Observation of honey grade/premium (`observe-views.ts:1185-1224`) and standing (1245-1246).
- Caller price/quality rejection (`registry-livestock-sales.ts:411-447`).

## Could not verify

- Exact seeded honey revenue across bands (no run).
- Whether the 0.5 suspended multiplier is intentional stock-dump pricing.

## Queries

- `grep honeyGrade|buyerStanding|buyerChannelGate|premiumPct|honeyQualityMultiplier`
- `grep DEFAULT_BUYER_CHANNEL_LB`
- Reads of `apiary-quality.ts`, `registry-livestock-sales.ts`, `observe-views.ts`,
  `market-channels.ts`, `scoring.ts`.
