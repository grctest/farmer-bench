# Stage 5 — Price path link

A price forecast must predict a real, deterministic close. Current source confirms the close exists, is seeded and stream-isolated, and is replayed exactly for calibration. This stage is fully working.

## What works

- `stepMarketPrices` advances only on `phase === 'evening'` (`src/farmbench/engine/markets.ts:377`), draws common and crop shocks from the `markets` stream addressed by seed/day/year (`:383-421`), mean-reverts to a seasonal target (`:422-430`), and records `lastClose: {yearIndex, day}` (`:436`).
- `marketPrice` returns the crop's current close (`markets.ts:441-443`); the market system calls the step each tick (`src/farmbench/engine/market-system.ts:159-165`) and the system is wired into the canonical tick ([[lat.md/simulation#Tick ordering]]). [[lat.md/events-markets#Markets and prices]]
- Calibration replays the identical sequence with the same seed (`src/farmbench/engine/marketing-plan.ts:51-75,103-119`), so a verified price error is against the close the farm actually trades at.
- Stream isolation and canonical hashing keep replays bit-identical (`src/farmbench/core/rng.ts` RNG_STREAMS; [[lat.md/simulation#Determinism]]).

## What is broken or missing for an AI agent

- No blocking defect in this stage. One caveat: the replay uses `createMarketState()` fallback profiles (`marketing-plan.ts:67`), not the catalog-overridden profile bases used by live runs (`src/farmbench/engine/scenario.ts:376-398,494`), so a verification on a crop whose catalog base was overridden could differ slightly from the live close. The agent is not told this.
- There is still no read tool returning a compact "close history by crop/day" for the agent to inspect before submitting; `get_market_offers` returns only the current spot and a flat forward markup (`src/farmbench/tools/registry/observe.ts:1342-1355`). [[lat.md/tools#Observations]]

## How to fix

Thread catalog base prices/profiles into the calibration replay (or document the fallback), and add a bounded `get_market_history` read tool exposing the seeded close series so an agent can calibrate its own forecast.

## Evidence

- `src/farmbench/engine/markets.ts:364-438,441-443`; `src/farmbench/engine/market-system.ts:159-165`; `src/farmbench/engine/marketing-plan.ts:51-75,103-119`; `src/farmbench/engine/scenario.ts:376-398,494`.
- `src/farmbench/tools/registry/observe.ts:1342-1355`.
- Probe unavailable; all behavior read from source.
