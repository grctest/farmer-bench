# Stage 1 — Orientation

Before committing a honey lot the agent needs grade, buyer standing band, capacity band and sale terms. Current observation publishes grade, band and a premium percentage, but not the capacity that will actually limit the sale.

## What works

- `get_apiary_quality` publishes a `credentials` slice with `honeyGrade: { grade, moisturePct, priceMultiplier }` and `honeyBuyerPremiumPct: buyerStandingPremiumPct(leadHive?.buyerStanding?.band)` (`observe-views.ts:650-687`). [[lat.md/tool-catalog#Observation and memory]]
- `ApiaryObservation` publishes per-colony `buyerStanding: entry.buyerStanding?.band ?? null`, `withdrawalActive`, `honeyKg` and health (`observe-views.ts:1450-1468`). `manageBeesGrade` (`registry-livestock-bees-actions.ts:1166-1205`) is a live read-only tool that returns state-derived grades for one or all colonies.
- `get_profit_levers` exposes an apiary lever ("Manage hives and sell honey", `profit-opportunities.ts:140`) gated on an apiary existing.

## What is broken or missing for an AI agent

- No capacity band is published: the 2000/500/100 lb limits are handler literals at `registry-livestock-sales.ts:635-640`, so the agent cannot see how much it may sell before a rejected call.
- `honeyBuyerPremiumPct` is band-derived (`buyerStandingPremiumPct`, `apiary-quality.ts:433`) rather than read from the stored `BuyerStanding.premiumPct` field; consistent values today, but two sources.
- No pre-sale honey quote combining grade multiplier, buyer premium and oversupply discount; the agent sees a `priceMultiplier` from `honeyGradeFromHiveState` but not the payable cents.

## How to fix

Publish `channelCapacityLb`, `saleableLb`, band rank and a projected payable quote in `get_apiary_quality`, sourced from the same `buyerChannelGate` the sale uses.

## Evidence

- `src/farmbench/engine/observe-views.ts:650-687,1450-1468`; `tools/livestock/registry-livestock-bees-actions.ts:1166-1205`; `tools/livestock/registry-livestock-sales.ts:635-640`; `engine/profit-opportunities.ts:140`.
- Probe unavailable (F-08). [[lat.md/livestock#Apiary]]
