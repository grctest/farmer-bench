# Stage 6 — Live wiring

A documented helper is only real if the running season calls it. The macro chain has live callers on the order, refuel and read paths, and the nightly market close is wired into the canonical tick. This stage is the healthiest part of the lens.

## What works

- `order_input → placeInputOrder → commodityReferenceMovePct → macroAdjustedUnitPriceCents` is live: the tool group is registered (`src/farmbench/tools/registry.ts:174`, `src/farmbench/tools/registry/inputs.ts`), and the engine helper is reached at `src/farmbench/engine/input-market.ts:648-656`.
- `get_input_market` is registered and reachable (`src/farmbench/tools/registry/markets.ts:1211-1259`, `src/farmbench/tools/registry.ts:147`); regression tests assert it is state-grounded (`tests/unit/w1-input-market.test.ts:35-50`, `tests/unit/w4-inputs.test.ts:176,233`).
- The refuel path calls the same helper (`src/farmbench/engine/machinery.ts:850-854`), so macro cost reaches machinery operation, not just the input order book.
- Night settlement is wired: `stepMarketPrices` runs in `createMarketSystem` (`src/farmbench/engine/market-system.ts:159`) and the system is composed by `createStandardSystems` ([[lat.md/simulation#Tick ordering]]). The clock is 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts:20`, `src/farmbench/core/calendar.ts:30`). [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- There is no macro-specific driver, scenario or lifecycle lens. A retry-verified scan finds no `macro_coupling` scenario in `scripts/reference-year.ts` or `docs/reference/scripted-year-baseline.json:47-336`; the committed mechanic scenarios cover grain sale, limit order, futures/options, grade/moisture, specialty, certification, livestock, machinery, land, energy, custom hire and forage — but no input-cost pass-through.
- The adjusted cost is emitted only inside the mutating `order_input` result and the read tool; `buildObservation` (`src/farmbench/engine/observe.ts:1179`) and notices carry no macro attribution, so an agent cannot verify after a `sleep` that the quoted pass-through was the one charged. [[lat.md/tools#Observations]]

## How to fix

Add a `macro_coupling` fixed-seed mechanic scenario that reads `get_input_market`, orders an indexed input before and after a seeded close move, and publishes the exact cash delta plus `unitPriceCents` in `docs/reference/scripted-year-baseline.json`; add a lifecycle lens with a paired no-move control. [[lat.md/validity-evidence#Baselines]]

## Evidence

- `src/farmbench/tools/registry.ts:147,174` (registration); `src/farmbench/engine/input-market.ts:648-656` (live call); `src/farmbench/engine/machinery.ts:850-854`; `src/farmbench/tools/registry/markets.ts:1211-1259`.
- `src/farmbench/engine/market-system.ts:159`; `src/farmbench/engine/clock.ts:20`; `src/farmbench/core/calendar.ts:30`.
- `docs/reference/scripted-year-baseline.json:47-336` (scenario list, no macro entry).
- Probe unavailable (EIO on all bun binaries); wiring is source- and test-verified, not runtime-reproduced here.
