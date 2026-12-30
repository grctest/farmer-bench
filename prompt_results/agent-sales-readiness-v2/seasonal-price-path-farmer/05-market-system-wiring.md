# 5. Market system wiring

**Question:** does `createMarketSystem` have a live nightly caller that steps prices every day of the season?

## Verdict

**Works.** `createMarketSystem` is part of the canonical standard system set, runs on every phase tick, steps prices on the evening completion, records `lastClose` and `closeHistory`, and is exercised by the live dispatcher session.

## Source trace

| Link | File / symbol |
|---|---|
| System factory | `src/farmbench/engine/market-system.ts#createMarketSystem` (line 453) |
| Step call | `market-system.ts:489` → `stepMarketPrices(market, seed, clock.day, clock.phase, clock.yearIndex)` |
| Close history | `market-system.ts:533` → `recordMarketClose` (`markets.ts:81`) when a new close is struck |
| Standard assembly | `src/farmbench/engine/systems.ts#createStandardSystems` (line 231) pushes `createMarketSystem(options.grainHandling)` at line 278 |
| Canonical order | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` — slot `markets` at index 9 |
| Session wiring | `src/farmbench/runner/dispatcher.ts:479` — `systems: createStandardSystems(systemOptions)` and `expectedSystems: standardSystemNames(systemOptions)` |
| Tick choke point | `src/farmbench/engine/facade.ts#endPhase` (line 300) → `runTick` (`tick.ts:85`), which passes the pre-advance clock as `completedClock` |

Because the `clock` is advanced before systems run, `createMarketSystem` sees `completedClock` = the phase that just closed; the evening close therefore lands at the evening→night transition. `stepMarketPrices` is a no-op on `morning`, `afternoon` and `night`.

## Fixed-seed probes (`--seed 1`)

**Live session probe** (`createRun({ seed: '1' })` + `createSession` + three `end_phase` calls = morning→afternoon→evening→night→day 2 morning):

```json
{
  "liveSession": {
    "phaseAfterThreeEnds": "morning",
    "day": 2,
    "lastCloseBefore": null,
    "lastCloseAfter": { "yearIndex": 0, "day": 1 },
    "closeHistoryLengthAfter": 1,
    "cornBefore": 460,
    "cornAfter": 462
  },
  "systemAssembly": { "marketsInStandardNames": true, "marketsInStandardSystems": true, "order": 9 }
}
```

**365-night probe** (`createMarketSystem().run` for days 1..365 at the evening `clockAtTick`):

```json
{
  "nightlyPath365": {
    "firstQuote": 462, "lastQuote": 457,
    "min": 389, "max": 514,
    "finalLastClose": { "yearIndex": 0, "day": 365 },
    "closeHistoryLength": 365,
    "day150": 450, "day225": 403
  }
}
```

The 365-close path matches the pure `stepMarketPrices` probe in [02-seeded-daily-path.md](02-seeded-daily-path.md) (min 389, max 514, day 150 = 450, day 225 = 403, day 365 = 457), so the live system is stepping the same deterministic path.

## Notes

- No stage-5 blocker.
- The one observable consequence of the `completedClock` design is that during evening of day D the quote is the day-(D-1) close; the current day's close is only visible after the night tick. See [06-timing-decision.md](06-timing-decision.md).

## Evidence class

`runtime-probed` (live session and 365-night probes, seed 1) + `source-verified` (assembly, ordering and session wiring).
