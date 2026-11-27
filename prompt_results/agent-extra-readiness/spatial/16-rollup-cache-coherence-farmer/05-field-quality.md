# 5. Field quality — does the changed mean reach the acres-weighted rollup?

`lat.md/spatial-internals.md#Cell kernels` says Night close computes per-cell `q_day = prod Q_c^s_c` and `qDayRollup` aggregates it into zone and acres-weighted field means. This stage traces whether a cell change ever reaches that rollup in a real seeded season.

## What works

- The implementation is present and correct as a pure function: `qDayForCell` (`spatial-nutrients-spray-health.ts:1113-1139`) computes the geometric quality blend with sensitivities summing to 1; `qDayRollup` (`:1147-1171`) averages cells per zone (empty zones default to 1) and weights zone means by acres via `fieldRollup`.
- `closeNightChunks` (`grid-tick.ts:541-664`) calls `closeDayCell` per dirty cell and then `qDayRollup({ cellsByZone, zoneAcres })` at line 652, returning `byZone` and `field`.
- The LOD/geometry path that maps zones to cell strips (`zoneStripsForField`) is live and cached on the grid entry.

## What is broken or missing

- **The Night-close gate skips zone-planted fields.** `isCroppedField(field)` (`grid-tick.ts:370-373`) checks only `field.cropStand !== undefined && stage !== 'failed'`. In `realism_v1`, planting on a zoned field writes `zone.cropStand`, leaving `field.cropStand` undefined. `applyGridTickToState` then takes the fallow `else` branch (`:751-767`): `entry.dirty.clearAll()`, `qDayByZone: {}`, `fieldQDay: 1`, `dirtyClosed: 0`. `closeNightChunks` — and therefore `qDayRollup` with real cells — never runs.
- **Published helper not used by the gate.** `fieldRollupCropId(zones)` (`crop-zones.ts:959-972`) already derives a field crop from zone stands/crop IDs, but its only live callers are `isHeterogeneousField` and a unit test; `isCroppedField` does not use it.
- **Rollup output is diagnostic-only.** `closeNightChunks`'s result is pushed into the module-local `lastStats` array and exposed through `lastGridTickStats()`, whose only references outside its own module are unit tests. No observation, tool, state field, or scoring path reads it.
- **Acres weighting is therefore never exercised on real data in the season.** Even where `qDayRollup` is called in unit probes with synthetic cells (e.g., `.spatial01-probe-thresholds.ts`), no seeded season produces non-empty `cellsByZone`.

## Probe evidence

`/tmp/opencode/probe-spatial-16/season-probe.ts` (seed 1, 1460 phases, zone corn planted):

```
NIGHT_Q_COUNT 365 nonzeroClosed 0
NIGHT_Q_DISTINCT_FIELD [1]
NIGHT_Q_SAMPLE [{"fieldQDay":1,"byZone":{},"closed":0}, ...]
```

`/tmp/opencode/probe-spatial-16/plant-path-probe.ts`:

```
zone  plant OK field.cropStand null zone.stand null
zone  nights 10 closedSum 0 byZoneNights 0 fieldQDayDistinct [1]
zone  END field.cropStand null zone.stand emergence zoneQuality 1
field nights 10 closedSum 0 byZoneNights 0 fieldQDayDistinct [1]
```

`/tmp/opencode/probe-spatial-16/phase-detail-probe.ts`: `dirtyBefore 2` at every phase, `dirtyClosed 0` at every night.

## How to fix

1. Change `isCroppedField` to consult zone stands: `field.cropStand !== undefined || fieldRollupCropId(field.zones ?? []) !== null` (import from `crop-zones.ts`), so a zoned, cropped field enters `closeNightChunks`.
2. Persist the rollup: write `qDayByZone`/`fieldQDay` into a bounded state field (e.g., `field.cropQuality.fieldQDay` and per-zone `qDay`) and have `buildObservation`, `get_field_status`, and `get_grid_status` surface them.
3. Feed the value into `zone.cropStand.cumulativeQuality` or a dedicated quality ledger so it can reach valuation (stage 6); add a regression probe asserting a forced low-quality cell produces `fieldQDay < 1` and a non-empty `byZone` at Night.

See findings F1, F2, and F8 in [findings-and-fixes.md](findings-and-fixes.md).

## Anchors

`lat.md/spatial-internals.md#Cell kernels`, `lat.md/spatial-internals.md#Cell nutrient and spray health`, `lat.md/spatial-realism.md#Field zones`, `lat.md/architecture.md#Rulesets and comparability`, `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup`, `#qDayForCell`, `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks`, `#isCroppedField`, `src/farmbench/engine/crop-zones.ts#fieldRollupCropId`.
