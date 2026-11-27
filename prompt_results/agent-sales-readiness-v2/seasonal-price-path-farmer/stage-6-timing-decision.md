# Stage 6 — Timing decision

The agent must be able to observe a pulse and place a sale whose realized price is the engine quote, with the quote mattering to proceeds.

## What works

- `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:103-673`) is phase `'E'` (`:110`), derives `price` from `[src/farmbench/engine/market-system.ts#counterpartySalePriceCents]` (`:150-160`; `market-system.ts:890-904` reading `state.market.pricesCents`), and settles the explicitly graded lot by id via `sellSpotLot` (`:476-496`).
- `settledLotPriceCents` applies grade, reputation and delivery penalties (`market-sale-paths.ts:101-194`) and calls cannot inject a price.

## What is broken or missing for an AI agent

- The graded quote is a **floor**, not the realized price: for a lot with an explicit non-discount grade such as `US No. 1`, `premiumSignalled` is true (`market-sale-paths.ts:164-178`) and payout is `max(lot settled value, grade-adjusted quote)`. Harvest lots carry `valueCentsPerUnit = crop.base_price.amount_cents * settledValueFactor` (`crop-completion.ts:1129-1131`), so a higher seasonal close only raises proceeds when it exceeds that book value. Timing is therefore conditional and invisible in the sale result (which echoes `priceCentsPerUnit` and `effectivePriceCentsPerUnit` but not which candidate won: `markets-tool-sell-spot.ts:615-661`). `[[lat.md/marketing-channels#Elevator and freight]]`
- The timing-shaped `place_limit_order` tool description still says "fills are NOT simulated ... never moves cash or inventory" (`registry/markets.ts:237-238`) even though `settleLimitOrdersNight` now fills resting orders at the engine close (`market-system.ts:922-1019`, called at `:254`). An agent reading the contract will not expect a fill.

## How to fix

- Make the graded engine quote authoritative for spot grain, or echo `settledPricing.source`, `settledValueCentsPerUnit` and `gradeAdjustedMarketPriceCents` in `sell_spot` data so timing can be reasoned about; add a seeded same-lot test showing a higher quote raises cash.
- Update the `place_limit_order` description to state that Night fills at engine quote are now simulated and how to bind `productId`/`lotId`.

## Evidence

- `markets-tool-sell-spot.ts:150-160,398-438,476-496,615-661`; `market-system.ts:890-904,922-1019`; `market-sale-paths.ts:101-194`; `crop-completion.ts:1129-1131`; `registry/markets.ts:237-271`.
- Baseline `pulse_grain_sale` mechanic posts +50,000c cash on seed 1 (`docs/reference/scripted-year-baseline.json:47-74`) but does not compare pulse vs immediate.
