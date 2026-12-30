# Blowout

## Scope

`applyTileBlowout`; does a blowout actually reduce drainage capacity?

## Evidence

- `source-verified`
- `runtime-probed` (seed 5, day 211: `probes/probe-nightly-storm.seed5.out`;
  `probes/probe-drainage-economics.seed5.ts`)

## What works

- `src/farmbench/engine/tile-drainage.ts#applyTileBlowout` (line 687):
  - sets `tileBlowout: true`, clears `outletBlocked`;
  - `tileCondition = max(0, condition * 0.6)`;
  - `waterwayCondition = max(0.2, waterwayCondition * 0.7)`;
  - returns `repairCostCents = tileBlowoutRepairCostCents()` (8% of install cost).
- `effectiveDrainageCoefficientMmPerDay` (line 266) multiplies design × condition ×
  blowout (0.15) × outlet × control × asset service factor. So a blown tile is throttled
  to ~9% of design.
- The nightly path persists a `tileBlowoutDetail` block
  (`drainageCoefficientBeforeMmPerDay`, `...AfterMmPerDay`, `wetSpotFraction`,
  `repairCostCents`, `yearIndex`, `day`) and a `TILE_BLOWOUT` notice
  (`src/farmbench/engine/agronomy-field-weather.ts:205-240`).
- On the next read, `get_drainage_status` exposes `tileBlowout: true`,
  `enablingTool: repair_tile`; `get_observation` also emits the high-severity
  `drainage:blowout:<fieldId>` alert (`src/farmbench/engine/observe-alerts.ts:1475`).
- The blowout is sticky state on the field (persisted `tileBlowout`, condition,
  waterway condition) — not a notice-only effect.

## Runtime (seed 5, F-001)

Day 211 (`precipMm 44.7`, `windMs 11.9`), after the night Agronomy tick:

| Field | Before | After blowout |
|---|---|---|
| `tileBlowout` | false | **true** |
| `tileConditionPct` | 100 | **60** |
| `effectiveDrainageMmPerDay` | 12 | **1.08** (1.0799999999999998) |
| `waterwayConditionPct` | 100 | **70** |
| `enablingTool` | manage_water_ops | **repair_tile** |

`tileBlowoutDetail` (read from the probe):
`{ cause: 'storm', drainageCoefficientBeforeMmPerDay: 12,
drainageCoefficientAfterMmPerDay: 1.1, wetSpotFraction: 0.12,
repairCostCents: 304000, yearIndex: 0, day: 211 }`.
Notice: `NOTICE-TILE-BLOWOUT-F-001-0-211` with message
"Storm blew out tile on F-001; call repair_tile to restore drainage".

## What is broken or missing

1. **The documented repair work order is never queued.** `lat.md/weather.md:39` states
   "a blowout ... queues a `repair_tile` work order built with
   `[[src/farmbench/engine/physics.ts#planOperation]]` and
   `[[src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder]]`". The blowout block
   in `settleFieldWeatherAndSoil` pushes only a notice (no `createWorkOrder` call); a grep
   for `kind: 'repair_tile'` finds only the type definition and the completion/validation
   consumers. The `repairOrders` array is only used for burst-pipe repairs. The effect kind
   is dead code.
   - Consequence: the agent must act on the notice/alert and call `repair_tile`
     directly (which does work). There is no scheduled work order and no `enablingTool`
     chain for it.
   - The unit test that expects the queued order,
     `tests/unit/engine/c2-wiring.test.ts` C2-01, currently **fails** at its first
     assertion because its fixed day 92 no longer has storm probability
     (`expect(roll).toBeLessThan(probability)` → `0.205 < 0`).
2. **`repairPending` check is effectively dead** (`agronomy-field-weather.ts:176-181`):
   it looks for a pending `repair_tile` work order, but since none is ever created the
   only guard against a second roll is the season cooldown (`lastBlowoutYearIndex`).
3. **`lastBlowoutYearIndex` cooldown is a once-per-season cap**; combined with the rare
   storm gate this means a single field can blow out at most once a year and often never
   (see [02-storm-signal.md](02-storm-signal.md)).

## How to fix

- Either implement the documented queue: in `settleFieldWeatherAndSoil`
  (`src/farmbench/engine/agronomy-field-weather.ts`, blowout block) build the order with
  `planOperation` + `createWorkOrder` and push it to `repairOrders`, or remove that claim
  from `lat.md/weather.md:39` and the dead `applyTileRepairCompletion` dispatch branches
  (`src/farmbench/engine/crop-completion.ts:1762`,
  `src/farmbench/engine/crop-interventions.ts:178`,
  `src/farmbench/engine/crop-operations.ts:1667`).
- Fix the C2-01 test (`tests/unit/engine/c2-wiring.test.ts:69-120`) to use a genuinely
  qualifying storm night (or to assert the zero-probability gate), and add an assertion
  that a blowout sets `effectiveDrainageCoefficientMmPerDay` below 1.2.
- Expose `tileBlowoutDetail` from `get_drainage_status` so the agent sees the before/after
  capacity and repair quote without reading the raw field.
