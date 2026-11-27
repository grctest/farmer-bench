# 7 — Disposal

A world is disposed by dropping its reference; the other world keeps ticking without shared state.

- `[SOURCE]` `src/farmbench/engine/spatial/grid-tick.ts#GridWorld:240-259` documents "Worlds are disposed by dropping the reference (plus `resetGridTickStore` for the shared default)"; `#resetGridTickStore:275-278` clears only the resolved store (`world?.store ?? gridStore`) and `lastStats`. There is no cross-world registry that resurrects a dropped world's entries.
- `[SOURCE]` `rollup-cache.ts#liveCaches:49` holds `WeakRef`s; `liveRollupCaches:70-77` dereferences and skips collected caches, so dropping a world removes it from `notifyZoneCommits`' invalidation set without leaking strong references. `[PROBE]` Two worlds with distinct scopes and independent checksums/versions were maintained simultaneously; after the probe both went out of scope and no shared state remained (by construction, not directly probed via GC).
- `[SOURCE]` `src/farmbench/persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay:171` demonstrates the intended lifecycle: create a fresh world, populate from persisted records, return it; the caller owns its lifetime. `createSession:391` does the same for a live session.
- `[PROBE]` No disposal-specific runtime probe (e.g. forcing GC and asserting another world still ticks) was run — this stage is source-verified. `bun test tests/unit/parallel-rollup-cache.test.ts` (6/6) covers cache stat/isolation helpers.

**Works:** no strong-reference leak or cross-world clearing path. **Broken for an agent:** no "dispose_world" or per-session lifecycle tool, and the agent cannot confirm another session survived. **Fix:** document the drop-reference lifecycle in `lat.md/architecture.md#Run lifecycle`, expose world ids/scopes in telemetry, and add a two-session test that drops one and ticks the other.
