# Stage 5 — Market system wiring

**Question:** does `createMarketSystem` have a live nightly caller that steps
prices every day of the season?

## What the source shows

- `src/farmbench/engine/market-system.ts#createMarketSystem` returns the tick
  system named `markets`. In its `run` it reads `context.completedClock`, calls
  `stepMarketPrices(market, seed, clock.day, clock.phase, clock.yearIndex)`,
  applies price-spike and report overlays, records the close, advances wet
  holding clocks and settles deliveries/contracts later in the same pass.
- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` includes `markets`, and
  `src/farmbench/engine/systems.ts#createStandardSystems` assembles it through
  `catalogSystemOptions`; `src/farmbench/engine/tick.ts#assertSameSystemSet`
  rejects a missing or extra system.
- The seed is resolved by `src/farmbench/engine/system-seed.ts#systemSeed` from
  the tick context (`context.seed ?? 'farmbench'`), and `facade.ts#createRun`
  publishes the run weather seed, so a fixed seed gives one fixed path.
- Only the evening phase mutates prices (`stepMarketPrices` early-returns), so
  four phases per day still produce exactly one close.

## Verdict

**Works.** One live caller chain: `runTick` → `markets.run` → `stepMarketPrices`
on every simulated day. No gap at this stage.

## Evidence

Source-verified: `market-system.ts#createMarketSystem`, `tick.ts#CANONICAL_SYSTEM_ORDER`,
`systems.ts#createStandardSystems`, `system-seed.ts#systemSeed`.
