# Verification - neighbour coffee

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`: `neighbour_coffee` row (0.55 accuracy, 0.08 bias, 0c, 1-day lag, 0.25 owner-hours, sellsRecommendation false).
- Rumour machinery in the same module: `rumourTruthRate` (149), `RUMOUR_RELIABILITY` (167), `rumourReliability` (178), rumour item/price-claim shapes (187+).
- Advice is exposed through `src/farmbench/tools/registry/info-advice.ts`.

## Not verified

- The exact persistence and expiry of a rumour.
- Any economic outcome (no probe).
