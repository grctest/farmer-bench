# 05 · Market system wiring — live nightly caller every day of the season

**Verdict: PASS** `[source-verified]`

## Live caller chain

1. `createSession` builds the session systems:
   `systems: createStandardSystems(systemOptions)` with
   `expectedSystems: standardSystemNames(systemOptions)`
   (`runner/dispatcher.ts:488-489`); agents, crops, events, grainHandling and
   competitors are threaded from the catalog bundle (`dispatcher.ts:457-478`).
2. `createStandardSystems` unconditionally pushes `createMarketSystem(options.grainHandling)`
   between labor and finance (`engine/systems.ts:189-197`), and
   `standardSystemNames` always lists `'markets'` (`systems.ts:147`). The tick
   asserts the assembled set matches (`systems.ts:128-132` contract comment).
3. Every tick the market system runs `stepMarketPrices` at the completed clock
   (`engine/market-system.ts:339-345`); the actual close writes only at the
   evening tick (stage 02), so over 365 days × 4 phases there are exactly 365
   closes/year, idempotent per day.
4. Night-only work rides the same system at `clock.phase === 'night'`
   (`market-system.ts:428-436`): processing receivables, delivery-window misses,
   futures expiry/marks/margin, **limit-order settlement**, option marks/calls.
   Forward-contract settlement runs every market tick but filters to the delivery
   slot phase (`engine/marketing-contracts.ts:1031-1038`).

## Non-session paths

`createStandardSystems` is also the facade's system factory, so raw engine runs
that call `runTick` with standard systems step prices identically; only the
market-rhythm stamp differs off-session (see audit 02). The seasonal step itself
has no opt-in seam: absent `state.market`, `createMarketSystem` creates one from
code-literal bases (`market-system.ts:329`) — degraded provenance, not a dead path.

## Dead-code check for this stage

`createMarketSystem` has exactly one production assembler caller
(`systems.ts:196`) plus public-barrel exports (`public/engine-markets.ts:48`).
No duplicate market tick exists; futures/options marks live inside the same
system (single writer per phase).
