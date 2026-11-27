# Stage 2 — Seeded daily path

`stepMarketPrices` must produce a deterministic, mean-reverting path under a fixed seed across repeated runs. It does for every crop with a profile.

## What works

- `stepMarketPrices(state, seed, day, phase, yearIndex)` (`markets.ts:378-452`) returns the state unchanged unless `phase === 'evening'` (`:391`) and is idempotent for an already-recorded `(yearIndex, day)` close (`:392-394`).
- Determinism comes from `normal(seed, 'markets', day, rngPhaseCoordinate(...), ...)` for a common shock (`:397-405`) and a per-crop shock keyed by crop (`:427-435`); all draws are stream-addressed (`lat.md/simulation`, `core/rng.ts`).
- Mean reversion uses `DAILY_MEAN_REVERSION = 0.12` (`:288`) with a stationary-variance correction (`:406-409,436-444`), and the new price is bounded below by 1 (`:441-444`). `lastClose` is stamped at `:446-451`.
- `createMarketSystem` calls it on every tick (`market-system.ts:227-233`) with `systemSeed(context)`, so the close advances on the same 365-day clock the sale reads.

## What is broken or missing for an AI agent

- The path iterates `state.basePricesCents ?? state.pricesCents` (`markets.ts:414-415`). A flower crop absent from that map is never stepped, so there is no seeded path to observe at all (F-01).
- `seasonalMarketFactor` throws for a crop with no profile (`markets.ts:361-364`); `stepMarketPrices` guards with `if (profile === undefined) next[crop] = price` (`:416-420`), so an unprofiled flower price would be **frozen**, not mean-reverting, if it were injected into the map without a profile.
- The price-spike overlay (`market-system.ts:218-269`) multiplies every profiled crop by one bounded factor; there is no flower-specific spike magnitude.
- No tool exposes the path per day; an agent can only see a current lot quote (`observe-views.ts:631-655`).

## How to fix

1. Add the flower profile so the crop is present in `basePricesCents` and has a profile for `:424,440` seasonality.
2. Publish `pricesCents`/`lastClose` per crop through a `get_price_path` read tool with the fixed seed.
3. Add a flower-specific event spike magnitude instead of the generic `price_spike` multiplier at `market-system.ts:243-254`.

## Evidence

- `src/farmbench/engine/markets.ts:288,378-452`; `engine/market-system.ts:191,218-269`; `core/rng.ts#normal#rngPhaseCoordinate`; `lat.md/simulation#Determinism`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then run the same with `--seed 3` and compare closes. Fixed seeds 1 and 3. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-verified: deterministic for profiled crops only. [[lat.md/events-markets#Markets and prices]]
