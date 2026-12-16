# Stage 1 — Orientation

**Question:** can the agent see available advice sources and their published
accuracy before any sale?

## What the source shows

- `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` registers
  `get_advice`; its description publishes the source list, the lag, the price
  cap (`ADVICE_SALE_PRICE_CAP_BPS`), the topics, and the rule that a paid read
  stages a signal delivered after the published lag.
- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` carries
  `accuracy`, `bias`, `costCents`, `lagDays`, `ownerHours` and
  `sellsRecommendation` per source.
- `src/farmbench/engine/observe.ts#buildObservation` discloses each advice
  source's published cost, lag, accuracy and bias plus pending request dates
  (`lat.md/tools.md`).
- `get_market_prices` gives the current close for comparison.

## Verdict

**Works.** Source quality and price are visible before spending cash.
No gap.

## Evidence

Source-verified: `tools/registry/info-advice.ts#infoAdviceToolEntries`,
`engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`.
