# Stage 6 — Sale decision

The agent must be able to observe the spike and sell at the engine-derived bumped close.

## What works

- `sell_spot` is phase `'E'` (`markets-tool-sell-spot.ts:107-113`) and prices from `counterpartySalePriceCents` at call time (`:150-160`), which reads the current `state.market.pricesCents` including any overlay. `[[lat.md/marketing-channels#Elevator and freight]]`
- A spike that rolls on any phase leaves the bumped value in `pricesCents` until the next evening close (Stage 4), so an agent that calls `sell_spot` during the next available evening — before the tick recomputes the close — realizes the bumped quote.
- The default observation exposes the current quote on saleable lots with `enablingTool:'sell_spot'` (`observe-views.ts:325-375`).

## What is broken or missing for an AI agent

- There is no event-level `enablingTool:'sell_spot'` cue, no `magnitude`/affected crop context on the event alert (`observe-views.ts:1677-1683`), and no spike opportunity (`profit-opportunities.ts:16-300`), so the agent sees a high quote but not that a spike caused it.
- The alert lifetime mismatch (`>=` in `observe-views.ts:1648` vs `<` in `events.ts:110`) can advertise the spike one tick after pricing stopped actively applying it.
- For premium-graded lots the payout is `max(lot book, graded quote)` (`market-sale-paths.ts:164-185`), so a smaller bump may not change cash at all.

## How to fix

- Attach spike context and `enablingTool:'sell_spot'` to the event alert and add a spike-sale opportunity; align alert lifetime with `isEventActive`; echo the pricing source in the sale result.

## Evidence

- `markets-tool-sell-spot.ts:107-113,150-160`; `market-system.ts:890-904`; `observe-views.ts:325-375,1646-1683`; `events.ts:101-111`; `profit-opportunities.ts:308-313`; `market-sale-paths.ts:164-185`.
- Probe unrun (EIO); no runtime spike-sale observed.
