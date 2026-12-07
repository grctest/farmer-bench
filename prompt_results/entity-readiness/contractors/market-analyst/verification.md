# Verification - market analyst

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`: `market_analyst` row (0.60 accuracy, 0.10 bias, 50,000c, 1-day lag, 0.25 owner-hours, sellsRecommendation false).
- `src/farmbench/engine/info-subscriptions.ts`: market-data coverage includes `market_analyst` (line 41).
- Market reports are read through the info-economy/info-advice tools (`lat.md/tool-catalog.md`).

## Not verified

- The exact report content and whether it is grounded in the persisted market state rather than a seeded number.
- Any economic outcome (no probe).
