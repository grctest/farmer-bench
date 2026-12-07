# Stage 3 — Blowout

Does `applyTileBlowout` actually reduce drainage capacity?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | blowout state read by `get_drainage_status` (`infrastructure.ts:920`) |
| Reachable | Yes | rolled inside the live agronomy tick (`agronomy-field-weather.ts:190-191`) |
| Executed | Yes | `applyTileBlowout(drainage)` on a successful roll |
| Effective | Yes | `tileBlowout: true`, condition ×0.6, waterway ×0.7 (`src/farmbench/engine/tile-drainage.ts:579-585`) |
| Observable | Yes | `TILE_BLOWOUT` notice (`agronomy-field-weather.ts:193-206`) and alert |
| Settled/durable | Yes | returned drainage persisted into field (`src/farmbench/engine/agronomy.ts:1498-1500`) |
| Repeatable/economical | Yes | seeded roll per field-day (`agronomy-field-weather.ts:183-189`) |

## Trace

- Engine mutation: `applyTileBlowout` sets `tileBlowout: true`, clears `outletBlocked`, multiplies
  `tileCondition` by 0.6 and `waterwayCondition` by 0.7 (floored at 0.2) (`tile-drainage.ts:572-588`).
- Capacity consequence: `effectiveDrainageCoefficientMmPerDay` applies a 0.15 blowout factor
  (`tile-drainage.ts:191`), so design capacity drops to 15% × condition.
- Scheduler/Night caller: the roll runs on every agronomy tick, including Night
  (`agronomy-field-weather.ts:164-252`).
- Persisted state: `...(drainage === field.drainage ? {} : { drainage })` writes the blown field
  (`agronomy.ts:1500`).
- Ledger/NAV: none at blowout; the repair bill is computed and attached to the queued work order
  (`agronomy-field-weather.ts:244-248`).

## What works

A blowout is a real state change: drainage capacity falls to ~15%, trafficability gain falls
proportionally (`tile-drainage.ts:368-380`, `414-427`), and a repair work order carrying the engine
cost is queued. The agent is told via notice and alert.

## What is broken or missing

The blowout degrades `waterwayCondition`, but no code path restores it (see Stage 4 / finding F-49-H1).

## Source symbols

`src/farmbench/engine/tile-drainage.ts#applyTileBlowout`,
`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`. Evidence class: source-verified.
