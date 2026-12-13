# Stage: tick order, divergence guard, grid snapshots and replay

Docs: `lat.md/simulation.md` (Tick ordering), `lat.md/spatial-realism.md`
(Grid snapshots), `lat.md/spatial-internals.md` (Grid IO), `lat.md/persistence.md`.

## Canonical order and divergence

- `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:33-50`) lists sixteen
  slots: clock, climate, events, scheduler, agronomy, livestock, apiary,
  aquaculture, machinery, labor, markets, supplyShocks, competitors, finance,
  scoring, observation.
- `runTick` (`tick.ts:87-120`) asserts the expected set when supplied, validates
  order, advances the clock *first*, passes the pre-advance clock as
  `completedClock`, then runs systems and checks invariants.
- `validateSystemOrder` (`tick.ts:144-163`) rejects unknown, duplicate and
  out-of-order systems; `clock` cannot be registered as a runnable system.
- `assertSameSystemSet` (`tick.ts:127-141`) compares names exactly (no subsets,
  no extras). It compares by name only, so a differently configured system in
  the same slot still passes - an intentional, documented trade-off
  (`lat.md/simulation.md:23`), not a silent physics change.

## Grid snapshots and replay

- `persistGridSnapshots` (`src/farmbench/persistence/grid-snapshots.ts:40-69`)
  stores `grid-chunk-delta-v1` records with a canonical JSON hash per row.
- `readLatestGridSnapshots` (`:86-114`) re-derives each row hash and throws
  `INVALID_PERSISTED_DATA` on mismatch.
- `restoreGridSnapshotsForReplay` (`:228-267`) restores the base rasters, overlays
  each layer delta through `decodeFieldDelta`
  (`src/farmbench/engine/spatial/grid-tick.ts:1664-1695`), then verifies
  `checksumV2` (`grid-snapshots.ts:163-202`). A truncated or tampered record cannot
  load silently.
- `restoreGrid` rejects non-version-1 snapshots, validates array lengths and
  throws `RangeError` on a legacy or v2 checksum mismatch
  (`lat.md/spatial-internals.md:75`).
- Dirty bits ride along in the record so a resumed run keeps the same
  pending-chunk discipline, and restore reuses existing LOD warning flags and the
  last-night-closed marker (`lat.md/spatial-realism.md:43`).

## Observation / NAV comparability

- `zoneCropValues` (`src/farmbench/engine/realism/zone-nav.ts:20-73`) sums zone
  stands and returns `null` without them, so NAV has a single branch and no
  double count against the field stand.
- `zoneBriefingAlerts`, `criticalWakeAlerts` and `quietDayHint`
  (`src/farmbench/engine/realism/zone-observation.ts:40-136`) are pure readers;
  `quietDayHint` is year-aware for scheduled items
  (`(dueYear - year) * 365 + dueDay - day`, `:125-129`).
- `get_zone_detail` pages cells at 25 and rejects larger limits
  (`src/farmbench/tools/registry/observability.ts:1226-1250`); `get_grid_status`
  is the read-only snapshot/layer/dirty-chunk seam
  (`src/farmbench/persistence/grid-snapshots.ts:133-161`,
  `src/farmbench/tools/registry/grid.ts:133-150`), with no mutation path.

## Storage observation

The stored base record keeps every layer in full, and the delta repeats the
dirty chunks on top (`persistGridSnapshots`, `grid-snapshots.ts:52-56`). Restore
overlays identical values, so this is correct but redundant, and the comment on
`encodeRecordFieldDelta` ("base rasters retained only for clean chunks",
`grid-tick.ts:1631-1635`) does not match the stored shape. See RVF-06.
