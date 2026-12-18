# Stage 4 — Raster independence

**Question (prompt §3.4):** mutate session A's moisture; does session B's raster and checksum stay
byte-identical?

## Intended design (committed-doc)

- `lat.md/spatial-realism.md#Grid truth`: rasters hold per-cell layers in a run-scoped world;
  `gridLiveChecksum` hashes live bytes so a dropped zone write shows immediately.
- `lat.md/spatial-internals.md#Cell addressing and hashing`: canonical cell addresses; hash is
  FNV-1a over little-endian Float32 bits.

## What works (source-verified)

- Each `GridFieldEntry` owns fresh typed arrays: `allocFieldGrid` allocates the SoA layer buffers,
  and `ensureFieldGrid` constructs a new `entry` with its own `dirty`, accumulators and `checksum`
  before `store.set(key, entry)` (`grid-tick.ts:768-800`). No typed array is shared across worlds.
- `gridLiveChecksum(world)` hashes the world's own store (`resolveStore(world)` → `world.store`) and
  live layer bytes (`grid-tick.ts:295-319`, `resolveStore` at :363-367). A direct mutation of A's
  raster changes A's checksum only; B's world store is a different `Map`.
- `runner/scripted.ts#invokeDirectTool` / `dispatcher.ts#invokeToolCore` pass the session world into
  the tick, so the kernel writes land in that world (`agronomy.ts:2261-2265` →
  `applyGridTickToState` → `ensureFieldGrid({ ..., world })` at `grid-tick.ts:1603-1613`).

## What is broken (the central finding)

**Zone-commit deltas are queued into a process-global map in production.**

- `engine/crop-zone-commit.ts#queueZoneRasterDeltas` computes per-zone N/P/K/pH/OM and spray
  deltas and calls `queueZoneCommitDelta(delta)` **with no scope argument** at `crop-zone-commit.ts:1590,
  1599`. It is reached from `writeZonePlots` (`crop-zone-commit.ts:1634`) via both
  `applyZoneCompletion` (`crop-zone-commit.ts:200`) and `applyZoneDECommit` (`:754`), which the
  scheduler calls at `scheduler/index.ts:1167` and `:2661`. The `seed` parameter of
  `applyZoneDECommit` is used for weather/spillover, **not** to scope the delta queue.
- `grid-tick.ts#queueZoneCommitDelta` therefore writes to the module-global
  `pendingZoneCommitDeltas` keyed `` `${delta.fieldId}::${delta.zoneId}` `` (`grid-tick.ts:414, 444-467`).
  A world/seed-scoped alternative exists (`pendingZoneCommitDeltasByWorld` WeakMap and
  `pendingZoneCommitDeltasBySeed` Map, `grid-tick.ts:415-422`, `pendingDeltaMap` :424-441) but **no
  live caller passes a `scope`**.
- `grid-tick.ts#drainZoneCommitDeltas(fieldId, world?, seed?)` always includes the global map in its
  `maps` array (`grid-tick.ts:475`) and drains it alongside the world/seed maps. `applyGridTickToState`
  calls it on both the Night path (`:1697`) and M/A/E path (`:1818`) with `(field.id, options.world,
  seed)`. Consequently **the next tick in any world drains deltas queued by any other session**:
  with two `--seed 1` sessions on `F-001`, a zone commit in A lands in the global map, and B's next
  tick applies A's N/P/K/pH/OM/spray delta to B's raster (`applyZoneCommitDeltas`,
  `grid-tick.ts:511-595`) and then bumps B's cache (`:1853-1857`). B's `gridLiveChecksum` changes for
  a reason outside B.
- `resetGridTickStore(world?)` clears the global queue only when called (`grid-tick.ts:373-380`), and
  it has no live caller in `src/`; a session dropped with pending deltas leaves them for the next
  session (see Stage 7).
- `session-snapshot.ts#restoreSessionMutable` clears `session.gridWorld.store` and
  `rollupCache.entries` (`session-snapshot.ts:141-147`) but does not clear pending deltas, so a
  rolled-back batch can still leak queued writes into another world.

## How to fix

- Thread the owning world (or seed) into `queueZoneRasterDeltas(delta, scope)` from both scheduler
  call sites and from `applyZoneCompletion`/`applyZoneDECommit` (add a `world`/`scope` param), so
  production populates `pendingZoneCommitDeltasByWorld` instead of the global map.
- In `drainZoneCommitDeltas`, drain only the owning scope when a world/seed is supplied; reserve the
  global map for genuinely world-less legacy callers.
- Clear the owning world's pending map in `resetGridTickStore(world)` (already partially present at
  `grid-tick.ts:377`) and in `restoreSessionMutable`.
- Add a regression case with **the same seed and field id** for two sessions; the existing test uses
  different seeds (see Stage 8).

**Finding:** F1 (High).
