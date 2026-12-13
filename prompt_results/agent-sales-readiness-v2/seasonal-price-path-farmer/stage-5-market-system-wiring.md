# Stage 5 - Market system wiring

Question: does `createMarketSystem` have a live nightly caller that steps prices every day of the season?

## Verdict

Fully functional. The market system is part of the canonical system set and steps the price path on every evening close, with the stepped close persisted into farm state.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| System factory | `market-system.ts#createMarketSystem` (438+) | source-verified | Pass |
| Steps prices | `market-system.ts:472-478` calls `stepMarketPrices(market, seed, clock.day, clock.phase, clock.yearIndex)` | source-verified | Pass |
| Phase source | `context.completedClock` (444) - the phase that just closed | source-verified | Pass |
| Writes stepped market | `market-system.ts:519-526` (`market: marketWithHistory`) into the returned state | source-verified | Pass |
| Registered in standard systems | `engine/systems.ts#createStandardSystems`; `tick.ts#CANONICAL_SYSTEM_ORDER` includes `markets` | source-verified | Pass |
| Runs every day | One evening phase per day; `stepMarketPrices` acts only then, 365 closes per year | source-verified | Pass |
| Idempotent per day | `lastClose` guard in `stepMarketPrices` | source-verified | Pass |
| History bounded | `recordMarketClose` keeps `MARKET_CLOSE_HISTORY_LIMIT` records (markets.ts:79-96) | source-verified | Pass |

## Trace

On each phase tick `runTick` advances the clock and passes the completed clock to every system. The markets system reads `completedClock`, resolves the run seed through `systemSeed`, steps the price path (which is a no-op unless the completed phase was evening), applies the event spike overlay to a copy that keeps `basePricesCents` unshocked, appends a bounded close-history row on a new close, and returns the state with the updated market. Because the system sits in the frozen canonical order, the path advances exactly once per simulated day for the whole season.

## Findings

None at this stage.
