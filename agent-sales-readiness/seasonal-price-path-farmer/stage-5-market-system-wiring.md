# Stage 5 — Market system wiring

The seasonal path is only useful if something steps it on every simulated day of the season. That wiring is present: `createMarketSystem` is a canonical `TickSystem` named `markets`, assembled into every standard run and executed on each phase tick; the system closes prices once per evening. This stage passes in source, with the caveat that no runtime probe could confirm a full 365-day replay in this environment.

## What works

- `createMarketSystem(grainHandling?, options?)` returns a `TickSystem` with `name: 'markets'` whose `run` calls `stepMarketPrices(market, seed, clock.day, clock.phase, clock.yearIndex)` on every tick (`src/farmbench/engine/market-system.ts#createMarketSystem:102-141`). Because `stepMarketPrices` ignores non-evening phases and dedups on `lastClose`, this yields exactly one close per day.
- The system is in the canonical order after `labor` and before `finance` (`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-36`, `markets` at `:29`) and in `standardSystemNames` (`src/farmbench/engine/systems.ts#standardSystemNames:119-138`, `markets` at `:132`); `createStandardSystems` actually instantiates it (`src/farmbench/engine/systems.ts:140-176`, `createMarketSystem(...)` at `:176`). [[lat.md/simulation#Simulation core#Tick ordering]]
- The dispatcher assembles those systems for every session (`src/farmbench/runner/dispatcher.ts:414`), and the driver ends each day with three `end_phase` calls, the third closing evening→night (`src/farmbench/runner/phase-controller.ts#advanceDriverDay:106-114`; `src/farmbench/engine/clock.ts#advancePhase:100-131`). `runTick` advances the clock and passes the *completed* (pre-advance) clock to systems (`src/farmbench/engine/tick.ts#runTick:70-97`), so the evening close is produced on the evening→night tick.
- Idempotency and event interaction are handled: `newClose` detects a fresh close, and an active `price_spike` event multiplies that close's prices by 1.15 exactly once (`src/farmbench/engine/market-system.ts:142-157`). [[lat.md/events-markets#Markets and risks#Markets and prices]]
- The system also performs real nightly settlement in the same pass — forward contracts, delivery-miss standing, futures maintenance, storage shrink and receivables collection (`src/farmbench/engine/market-system.ts:184-328,540`). [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]]

## What is broken or missing for an AI agent

- **No live runtime confirmation here.** The fixed-seed probe fails with `EIO reading .../src/farmbench/cli.ts` before any tick runs (see [F-09](findings-and-fixes.md)); the wiring claim is source-verified only. The committed `docs/reference/scripted-year-baseline.json` shows a completed 365-day year with one harvested lot, which is consistent with the system running, but does not expose the daily price path.
- **Price steps are invisible to the agent in real time.** `stepMarketPrices` writes `lastClose` and `pricesCents` into state (`markets.ts:317-321`) but emits no notice; `buildObservation` has no close alert (`src/farmbench/engine/observe.ts:936-973`). The agent must poll `get_market_prices` each evening to observe the pulse.
- **Catalog-backed shocks are gated off in standard runs.** `createMarketSystem` accepts `supplyShocks`/`products` options (`market-system.ts:90-105`), but `catalogSystemOptions` returns `{}` unless `rulesetId === 'realism_v1'` (`src/farmbench/engine/systems.ts:66-84`), so supply-shock price multipliers do not perturb the standard seasonal path. This preserves comparability but means the persona's standard-rule path is driven only by the hard-coded constants in [stage 4](stage-4-price-profile-state.md).

## How to fix

- Add a low-cost `MARKET_CLOSE` notice (day, quote, factor) on each new close in `createMarketSystem` (`market-system.ts:142-157`), or include `lastClose` in `Observation` so the agent can detect pulses without a dedicated poll.
- Restore runtime reproducibility in the audit environment (fix the EIO fault on `src/**`) and add a fixed-seed test that steps 1460 ticks and asserts exactly 365 distinct `lastClose` values with matching seed-replay hashes.
- If supply-shock pricing is intended to be part of the seasonal edge, wire `catalogSystemOptions` for the relevant opt-in ruleset and document that standard runs stay frozen; otherwise leave as-is but state it explicitly in [[lat.md/events-markets#Markets and risks#Supply shocks and competitors]].

## Evidence

`src/farmbench/engine/market-system.ts#createMarketSystem:102-157,184-328,540`; `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-36,#runTick:70-97`; `src/farmbench/engine/systems.ts#standardSystemNames:119-138,#createStandardSystems:140-176,#catalogSystemOptions:66-84`; `src/farmbench/runner/dispatcher.ts:414`; `src/farmbench/runner/phase-controller.ts#advanceDriverDay:106-114`; `src/farmbench/engine/clock.ts#advancePhase:100-131`; `src/farmbench/engine/markets.ts#stepMarketPrices:253-322`; `docs/reference/scripted-year-baseline.json`. Runtime seeded probe unavailable (environment EIO), see folder README.
