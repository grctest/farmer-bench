# Verification — cash-bid-weight-advice farmer

## Fixed evidence setup

- Seed: `42`
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed**

## What was verified (source-verified)

- `market-rhythm.ts:141-164` `cashBidCents` (close ±2%, seeded, read-only).
- `market-rhythm.ts:167-182` `weightClassAdvice` thresholds.
- `market-rhythm.ts:35-38` `WEIGHT_CLASSES`.
- `market-rhythm.ts:46-283` `manage_markets` (enable/calendar/bid/weight), single registration at line 50.
- `markets.ts:339-397` `place_limit_order` (intent-only).
- `market-system.ts:443`, `1548-1717` `settleLimitOrdersNight` (live executor).
- `market-system.ts:1373-1537` Night fill gates.
- `markets-tool-sell-spot.ts:247-259`, `266-270`, `745-749` rejection + settlement.
- `input-schema-fallbacks.ts:364-375` `PRICE_ARGS_USED_BY_TOOL` (`place_limit_order: ['priceCents']`).
- `events-markets.md:53-57` bid/advice documented as advisory, not settlement authorities.

## What could not be verified

- Actual seed-42 bids and any resulting sale proceeds (no runtime probe).
- Whether a herd's persisted `avgWeightKg` exists in the standard opening (state not opened in a run).

## Queries used

- `rg "advanceMarketRhythmNight|enableMarketRhythm|cashBidCents|weightClassAdvice|marketRhythmAlerts" src`
- `rg "name: 'manage_markets'" src/farmbench/tools` → only `market-rhythm.ts:50`
- reads of `market-rhythm.ts`, `markets.ts`, `market-system.ts`, `markets-tool-sell-spot.ts`, `input-schema-fallbacks.ts`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
