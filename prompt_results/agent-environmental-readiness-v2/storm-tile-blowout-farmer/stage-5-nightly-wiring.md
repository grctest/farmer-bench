# Stage 5 — Nightly wiring

Is blowout evaluated each night in the agronomy loop, not just on demand?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | N/A (internal) | no tool needed |
| Reachable | Yes | `settleFieldWeatherAndSoil` is called from the agronomy tick |
| Executed | Yes | roll runs on every agronomy tick, including `night` |
| Effective | Yes | blowout applied and repair order queued (`agronomy-field-weather.ts:191-249`) |
| Observable | Yes | `TILE_BLOWOUT` notice (`agronomy-field-weather.ts:198-206`) |
| Settled/durable | Yes | field persisted (`agronomy.ts:1500`) |
| Repeatable/economical | Yes | one roll per field-day keyed by seed/year/day/field |

## Trace

- Scheduler/Night caller: the tile block is unconditional on phase; it runs whenever the agronomy
  system ticks (`agronomy-field-weather.ts:164-252`). Night is one of the four daily ticks
  (AGRONOMY_TICKS_PER_DAY), so a storm day is evaluated at Night as well.
- The seeded roll is `uniform(seed, 'weather', yearIndex*365+day, 'tile-blowout:{fieldId}', 0)`
  (`agronomy-field-weather.ts:183-189`), so it is deterministic and replayable.
- Repair-pending suppression prevents re-rolling while a repair is already queued
  (`agronomy-field-weather.ts:169-176`).

## What works

Blowout is not an on-demand-only helper: it is driven by the season loop and persisted. No live
caller is missing.

## What is broken or missing

None found for wiring. Note the roll is not phase-specific, so it may fire on the first tick of the
day rather than strictly at Night; the effect is the same and the notice is once per field-day.

## Source symbols

`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`. Evidence class: source-verified.
