# Process-global maps

## The shared maps (source-verified)

| Map | Key | Mutability / lifetime | Isolation verdict |
|---|---|---|---|
| `gridStore` (`spatial/grid-tick.ts:350`) | `seed::fieldId` | module-global `Map<string, GridFieldEntry>` with mutable typed-array rasters | **shared** for callers without a `GridWorld`; two same-seed runs share entries |
| `pendingZoneCommitDeltas` (`grid-tick.ts:401`) | `fieldId::zoneId` | module-global; queued by `queueZoneCommitDelta`, drained by any field tick | **leaks across sessions** - field ids like `F-001` are run-local and collide |
| `lastStats` (`grid-tick.ts`) | none | module-global diagnostics overwritten by each tick | cosmetic |
| `lensSeedProfitability` (`runner/scenario-library.ts:854`) | seed | module-global `Map<string, Promise<boolean>>` for the process lifetime | **leaks** across sessions with different catalogs/configs |
| `SYSTEM_SET_CACHE` (`engine/facade.ts:42`) | catalog hash + assembly digest | bounded 16 entries | safe - content-keyed, immutable systems |
| RNG `prefixCache`/`uniformCache` (`core/rng.ts`) | full draw coordinate | bounded, memo-only | safe - identical coordinate returns identical bytes |
| `StatementCache` (`persistence/statement-cache.ts`) | `Database` object (WeakMap) | per connection | safe |
| Catalog bundle cache (`catalog/loader.ts`) | content fingerprint | process-wide, immutable frozen bundle | safe - content-addressed |

## The two real leaks

1. **Pending zone deltas.** A zone commit in session A queues nutrient/spray deltas under `F-001::Z-01`; if session B ticks field `F-001` before A drains them, B applies A's deltas to its own grid. `resetGridTickStore` clears the map globally, so one session's reset also discards another's queued work. The code comment acknowledges "Process-scoped like the default store".
2. **Default grid store.** Sessions are isolated because they pass their own `GridWorld`; direct `createRun`/`endPhase` callers are not. Two concurrent direct runs with the same seed and field id share the same mutable raster entry.

The lens-seed cache is a lesser leak: it only affects the reference/lens harness, and its value is a boolean derived from a full scripted year on that seed.

## Verdict

NOT fully isolated. Fixes: move `pendingZoneCommitDeltas` onto `GridWorld` (or key it by world scope), and either require a world for `applyGridTickToState` or key the default store by a per-run identity rather than seed alone.
