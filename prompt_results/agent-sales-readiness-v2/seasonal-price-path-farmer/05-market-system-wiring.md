# Stage 5 — Market system wiring: is there a live nightly caller?

## What the docs promise

`lat.md/events-markets.md#Markets and prices`: closing happens only on the
evening phase and is idempotent within a day. `lat.md/simulation.md#Tick
ordering`: one choke point runs every phase tick in canonical order, and the
`markets` slot is part of the fixed set. `lat.md/design-decisions.md#Comparability
contracts`: the system set is asserted, never silently divergent.

## What the code does

- `src/farmbench/engine/market-system.ts#createMarketSystem` returns the tick
  system named `markets`. Inside `run`, `stepMarketPrices(market, seed,
  clock.day, clock.phase, clock.yearIndex)` runs at line 469, where
  `clock = context.completedClock` and `seed = systemSeed(context)`.
- `src/farmbench/engine/systems.ts#createStandardSystems` always pushes
  `createMarketSystem(options.grainHandling)` (line 196), and
  `standardSystemNames` includes `'markets'` (line 144).
- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` places `markets` before
  `supplyShocks`, `competitors` and `finance`.
- `src/farmbench/engine/facade.ts#endPhase` → `runTick(run.state, systems,
  {seed: run.seed}, ...)` runs it on every phase; `dispatcher.ts#createSession`
  assembles the same systems.
- The clock advances before systems run (`runTick` passes `completedClock`), so
  the evening close is written on the evening→night transition, exactly once
  per day, and `lastClose` makes a replay idempotent.

## Probe result

`probes/probe-market-path.ts`: `nonEveningReturnsSameState: true`; a second
evening step for the same day returns the same object (`idempotentSameDay:
true`). `probes/probe-spot-sale.ts` runs the real dispatcher for two phases and
observes day 1 evening with the market present.

## Night-side work in the same system

The same `createMarketSystem` run also does the Night-only work documented in
`lat.md/finance-night.md`: forward delivery, processing, flower cooler cost,
delivery-window misses, futures expiry/mark/maintenance, limit orders, option
marks and margin calls. Ordering is load-bearing: `stepMarketPrices` runs first
so the evening close prices all of it, and `finance` runs later so the
market-rhythm report step sees the settled close.

## Verdict

**Pass.** The system is in the canonical set, runs on every simulated day, steps
only on evening, and is idempotent. No missing caller, no dead wiring.

## Caveat (not a wiring defect)

Because `sell_spot` is Evening-only and the close is written at the end of
Evening, an agent selling in the evening acts on the previous close. Only
`place_limit_order` fills against the same day's close in the Night pass (a
forward delivery due that evening also settles there, but at its locked price).
See [06-timing-decision.md](06-timing-decision.md).
