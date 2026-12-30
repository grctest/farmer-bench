# 5. Physics gating

Goal: confirm an explicit spatial override (for example `gridEnabled: false`)
does not silently change the hash while leaving zone/cell physics running.

## Result: FAIL — the flag changes the hash and does not gate physics

Evidence:

1. Opening a seed-1 run with
   `spatial: { cellM: 1, zonesEnabled: true, gridEnabled: false }` produced
   hash `cd7832fa…c7bd9` versus default `779448e9…b1517` (NAV equal at
   `22137700`). The opening field still carried a 1 m `gridRef`
   (`widthCells: 200`, `heightCells: 809`) and two zones.
2. 16 phases: `gridOff` hash `28e58ee8…40b7`, default
   `d15a5da6…12a58`; NAV both `22052029`.
3. Through the dispatcher, four `end_phase` calls then `get_grid_status`
   returned the **same live grid** for default and `gridEnabled:false`:
   `cellM: 1`, `checksum: 6764c273`, `liveChecksum: c0730ab2`,
   `moistureMm: 138.23046539212334`.
4. Source: `gridTickEnabled` (`src/farmbench/engine/spatial/grid-tick.ts:612`)
   is `state.fields.some(field => field.gridRef !== undefined && field.zones !== undefined)`.
   It never reads `state.runConfig.spatial`. `applyGridTickToState`
   (`grid-tick.ts:1588`) returns `state` only when that predicate is false.
   Every opening field has both a grid ref and zones
   (`scenario.ts:734`), so the grid always ticks.
5. `grep` across `src/` for `gridEnabled`/`zonesEnabled` finds only the
   declaration in `run-config.ts`, the `SpatialConfig` interface, and the
   invariant type check (`invariants-advanced-systems.ts:581-583`). No engine
   system consumes them.

So the override creates exactly the seam the prompt warned about, but in the
opposite direction: the hash drifts while the physics is unchanged.

## Other liveness gaps

- `cellM` is resolved and stored but discarded by `buildStartingState`
  (`scenario.ts:522`, `facade.ts:193-198`). A `cellM: 5` run still allocates a
  1 m grid: probe showed `gridRef.cellM = 1` for the `cellM:5` override.
- `zonesEnabled: false` still produces two zones on field `F-001`; zone
  systems (`advanceAllZones`) run from the zones array, not the flag.

## Fix

- Preferred (single realism mode): make `resolveSpatialConfig` return
  `SPATIAL_DEFAULTS` unconditionally (or reject disagreeing overrides), and
  remove `spatial` from `RunConfigSelection` and `CreateRunOptions`. That makes
  the hash float with no flags at all and matches the docs' "no toggle" claim.
- Alternative (if flags are wanted): consume `runConfig.spatial` in
  `gridTickEnabled` and in `buildStartingState`, so `gridEnabled:false` /
  `cellM:5` genuinely change physics; then add a test that asserts
  hash divergence accompanies observable physics divergence.
