# Stage 2 — Event rolling

The agent assumes a seeded `price_spike` can actually be rolled in a default `--seed 1` season. The mechanic is more alive than the prompt's suspected seam: `price_spike` is in the shipped events catalog and `createEventSystem` is threaded into both the facade and dispatcher system sets, rolling catalogued events on every phase tick. What could not be verified is whether seed 1 specifically produces a spike, and only evening-phase rolls can move price (F-01).

## What works

- `price_spike` is a catalogued event with `annual_probability: 0.2`, `duration_ticks: 1`, `severity: 'low'`, `affected_systems: ['markets']` (`src/farmbench/catalog/data/events/events.json`). `KNOWN_EVENT_SYSTEMS` includes `markets` (`src/farmbench/catalog/events.ts:32-44`), so catalog validation accepts it.
- `createEventSystem(catalog)` (`src/farmbench/engine/events.ts:84-247`) rolls every catalog event with `uniform(seed, 'events', clock.day, rngPhaseCoordinate(yearIndex, phase, 'event', definition.id), 0) < tickProbability` (`:108-126`) and appends a real `EventState` to `state.events` (`:128-145`). Stream-addressed draws make the path seed-reproducible in principle. [[lat.md/simulation#Determinism]]
- The system is live in production: `events: run.catalog.events` is passed at `src/farmbench/engine/facade.ts:249` and `src/farmbench/runner/dispatcher.ts:395`, and `createStandardSystems` pushes `createEventSystem(options.events)` (`src/farmbench/engine/systems.ts:140-172`). `standardSystemNames` includes `events` when the catalog is present, and `runTick` asserts the exact set (`src/farmbench/engine/tick.ts:18,71-97`).
- Events produce real side effects in `createEventSystem` (fire repair ledger debits, `breakdown` machine condition zeroing, structure damage, grid-outage notice) and a notice with code `EVENT_PRICE_SPIKE` (notice id `NOTICE-EV-...-price_spike`) for every triggered event including `price_spike` (`events.ts:197-215`). [[lat.md/events-markets#Events]]

## What is broken or missing for an AI agent

- **Only evening rolls matter (F-01).** The tick probability is derived per phase tick (`:99`), so a spike can roll on morning/afternoon/night. The bump downstream requires `newClose`, which only happens when `stepMarketPrices` is called with `phase === 'evening'` (`src/farmbench/engine/markets.ts:253-262`). A non-evening roll yields a notice and an `EventState` but no price change — roughly three of four rolls are inert for the persona.
- **The alternate roll helper is dead (F-09).** `rollEvents` (`src/farmbench/engine/events.ts:59-81`) carries a separate hard-coded `EVENT_CATALOG` that also lists `price_spike` (`:55`), but its only references outside `events.ts` are public-barrel re-exports (`src/farmbench/public/engine-misc.ts:59`, `src/farmbench/public/engine.ts:775`); no production caller uses it. Two competing "event catalogs" exist.
- Seed-1 outcome unverifiable (F-10): whether `--seed 1` actually rolls a `price_spike` in the 1460-tick year could not be reproduced because `bun` fails with `EIO reading ...facade.ts`/`core/rng.ts` in this environment. The 0.2 annual probability is an expectation, not a seed-1 observation.

## How to fix

1. Make the spike effective regardless of roll phase: either roll market events only on the evening tick, or let `createMarketSystem` apply the bump whenever `price_spike` is active and drop the `newClose` gate for the event term.
2. Route `rollEvents`/`EVENT_CATALOG` through `createEventSystem` or delete them so there is one live event source.
3. Add a seeded test/driver asserting that a fixed seed produces an observable `price_spike` and a measurable bumped close, and publish the result as an artifact (`docs/reference/...`) so the strategy has reproducibility evidence.

## Evidence

Source-verified: `catalog/data/events/events.json`; `catalog/events.ts:32-44`; `engine/events.ts:55,59-81,84-247`; `engine/facade.ts:249`; `runner/dispatcher.ts:395`; `engine/systems.ts:140-172`; `engine/tick.ts:18,71-97`; `engine/markets.ts:253-262`; `public/engine-misc.ts:59`; `public/engine.ts:775`. Runtime seeded probe unavailable (environment EIO), see folder README and F-10.
