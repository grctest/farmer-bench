# Stage 1 — Orientation

Before grading or selling, the agent needs each flower lot's stored grade, the published haircuts, buyer standing and sale terms. The generic views publish grade and standing; florist grades and flower lots do not exist.

## What works

- `buildObservation` (`observe.ts:2280`) publishes `sales.saleableLots` with `grade`, `gradeDiscountRate`, `spotQuoteCentsPerUnit`, `spotQuoteSource`, `buyerStandingMultiplier`, `traceable` and `enablingTool` (`observe-views.ts:584-664`; the rate comes from `canonicalGradeDiscountRate` at `:605-606`).
- `get_market_standing` (`market-channels.ts:266-285`) publishes `counterpartyStanding` and `directSales`; `get_apiary_quality` publishes a honey grade and buyer premium (`lat.md/enterprise-economics#Apiary quality`), the nearest working analogue.
- `get_market_channels` (`quotes.ts:261-309`) publishes the channel headline premium and standing-derived `effectivePremiumPct` (`:301`).
- `buildSalesObservationSlices` uses `spotQuoteForLot` (`markets.ts:598-660`) as the authoritative pre-sale quote, so an existing graded lot shows the engine price, not a caller mark.

## What is broken or missing for an AI agent

- No flower lot can be created: `catalog/data/crops/` has no `sunflower_flowers` record and `applyCropWorkOrderCompletion` grades catalog crops only (`crop-completion.ts:1964-2010`).
- No florist grade is published: `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) has no `florist_*` key, so a `gradeDiscountRate` readout for any of the four grades is the 5% default (`:64`, `market-sale-paths.ts:58-60`).
- No standing preview for a flower buyer: `getBuyerStanding` (`buyer-standing.ts:80-125`) resolves ids from `markets.json:4-115`, none of which is a florist.
- `buildObservation` publishes one elevator standing multiplier (`observe-views.ts:593-595`), not a per-channel standing that would scale a bunch premium.

## How to fix

1. Add a `sunflower_flowers` crop record and a cut/harvest path that stamps `florist_a/b/c/cull` on the lot (`crop-completion.ts:1991-2005`).
2. Add the four grades to `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) so `canonicalGradeDiscountRate` publishes real haircuts.
3. Add a florist channel and publish its standing and per-bunch quote in `get_market_channels` (`quotes.ts:299-307`).

## Evidence

- `src/farmbench/engine/observe.ts:2280`; `engine/observe-views.ts:584-664`; `tools/registry/market-channels.ts:266-285`; `tools/registry/quotes.ts:261-309`; `engine/grade-discounts.ts:19-64`; `engine/market-sale-paths.ts:58-60`; `engine/crop-completion.ts:1964-2010`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then read `buildObservation().sales.saleableLots` and `invokeTool('get_market_channels', { cropId: 'sunflower_flowers' })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: no flower lots and no channel rows. [[lat.md/tool-catalog#Observation and memory]]
