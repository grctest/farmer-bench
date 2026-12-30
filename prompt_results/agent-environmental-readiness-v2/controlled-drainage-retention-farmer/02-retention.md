# Stage 2 — Retention

**Question:** does `controlledDrainageRetention` grow with days blocked and bound
the retained share from state?

- Evidence class: `source-verified` + `runtime-probed` (seed 1,
  `probes/probe-retention.seed1.ts` → `probes/probe-retention.seed1.out`).
- Status: **grows with days since the outlet mode was set and is bounded, but
  not with days blocked, and it is zeroed in wet conditions.**

## What works

`controlledDrainageRetention` (`src/farmbench/engine/water-operations.ts:825`)
returns `0` unless `drainage.outletControl === 'controlled'`; otherwise
`min(0.6, 0.35 + min(age, 30) / 100)` where `age = currentDay - outletSetDay`.
Measured on seed 1:

| day since set | retention |
|---|---|
| 1 | 0.35 |
| 2 | 0.36 |
| 10 | 0.44 |
| 20 | 0.54 |
| 26 | 0.60 |
| 60 / 200 / 365 | 0.60 |

Across days 0–800 the function is bounded to `[0.35, 0.60]`. The pure
`state`-derived derivation works: the day `outletSetDay` is persisted by
`setDrainageOutlet` and the readout `drainageRetention.fraction` matches the
curve (day 26 → 0.6).

## What is broken or missing

1. **It does not grow with "days blocked".** `block` sets only `outletBlocked`
   through `setDrainageBlocked` (`src/farmbench/engine/water-operations.ts:788`)
   and does not touch `outletControl` or `outletSetDay`. A field blocked with no
   mode has `retentionPct: 0` for the whole season (probe `blockedOnly`), while a
   field in `controlled` mode with `outletBlocked: true` still returns the
   controlled-retention curve (0.6 at day 26). Blocking is a separate flat 0.25
   coefficient derate with no age curve (`src/farmbench/engine/tile-drainage.ts:273`).
2. **The wetness override defeats retention exactly when it is wet.** The
   live tick passes `{waterMm: soil.waterMm + precip, fieldCapacityMm}` to the
   function; at `waterMm >= fieldCapacityMm` it returns `0` (probe:
   `wetnessOverride.atCapacity = 0`, `aboveCapacity = 0`). During dry spells it
   stays at 0.6, but dry spells are not when retention is needed.
3. **The grown retention never leaves the readout.** Every caller of
   `effectiveDrainageCoefficientMmPerDay` omits `currentDay`, so
   `outletControlFactor` computes the curve at age 0 (0.35) forever. Probe day
   60 shows `retentionPct: 60` next to `effectiveDrainageMmPerDay: 7.8`
   (which implies 35% retention, not 60%). A day-aware 60% value would be 4.8.
4. **Bound is an arbitrary constant.** `0.6` is a magic cap inside
   `controlledDrainageRetention`; the function's doc says "hold a bounded share"
   but does not publish the constant or the 0.35 floor anywhere an agent can
   read (`lat.md` only says "grows"). The agent cannot plan against a known
   bound.

## How to fix

- Decide one model: either make `outletBlocked` participate in
  `controlledDrainageRetention` (e.g. blocked time grows a throttle up to a
  state-derived cap) or document that `blocked` is an emergency 0.25 derate and
  `controlled` is the only retention mode. In either case expose the bound as a
  published constant (e.g. `CONTROLLED_RETENTION_MAX = 0.6`,
  `CONTROLLED_RETENTION_FLOOR = 0.35`).
- Remove the `waterMm >= fieldCapacityMm → 0` override so a wet period retains
  water as the doc promises ("holds water in dry periods and releases in wet
  ones" implies a release threshold, not an instant zero at field capacity), or
  make it a gradual release keyed on a distinct drain trigger rather than
  `fieldCapacity`.
- Thread `state.clock.day` into `effectiveDrainageCoefficientMmPerDay` so the
  coefficient uses the same age curve as the readout (finding 3).

## References

- `lat.md/land-water.md#Drainage`
- `lat.md/weather.md#Per-field weather and soil settlement`
- `src/farmbench/engine/water-operations.ts#controlledDrainageRetention`
- `src/farmbench/engine/water-operations.ts#setDrainageOutlet`
- `src/farmbench/engine/water-operations.ts#setDrainageBlocked`
- `src/farmbench/engine/tile-drainage.ts#outletControlFactor`
- `src/farmbench/engine/observe-views.ts#drainageRetentionReadout`
