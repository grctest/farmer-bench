# Process-global maps

Module-level mutable state that is not keyed by session or world is the isolation risk.
This table is current source, with runtime probes where they were cheap.

| Map | Key | Lifetime / mutability | Isolation verdict |
|---|---|---|---|
| `pendingZoneCommitDeltas` (`src/farmbench/engine/spatial/grid-tick.ts`, 414) | `fieldId::zoneId` | process-global, merged and drained by the next tick | **leaks across worlds** (F1, runtime-probed) |
| `pendingZoneCommitDeltasBySeed` (419) | seed string | process-global, never pruned except by `resetGridTickStore` | unused writer; would leak by seed (F1 note) |
| `pendingZoneCommitDeltasByWorld` (415) | `GridWorld` object (`WeakMap`) | per world | safe, but no caller scopes into it today |
| `gridStore` (`grid-tick.ts`, 360) | `${seed}::${fieldId}` | process-global mutable raster entries | **shared for direct callers** (F2, runtime-probed) |
| `lastStats` (`grid-tick.ts`, 322) | none | overwritten by every tick | cosmetic cross-session telemetry (F4) |
| `liveCaches` (`rollup-cache.ts`, 37) | none | array of `WeakRef`s, appended on every cache | weak (no object retention) but the array itself is unbounded (F5) |
| `lensSeedProfitability` (`src/farmbench/runner/scenario-library.ts`, 853) | seed | process lifetime, stores promises | **stale across catalogs/configs** (F3) |
| `CANONICAL_STRING_CACHE` (`src/farmbench/core/canonical.ts`, 17) | object identity (`WeakMap`) | memo only | safe under the immutable-state contract; verifiable with `FARMBENCH_VERIFY_CACHE=1` |
| RNG `prefixCache`/`uniformCache` (`src/farmbench/core/rng.ts`, 129, 177) | full draw coordinate | bounded (1,024), oldest-first | safe, content-keyed |
| `WET_STATE_CACHE` (`src/farmbench/engine/weather.ts`, 286) | `${seed}:${regime}` | bounded 64 | safe, pure inputs |
| `OBSERVATION_CACHE` (`src/farmbench/engine/observe.ts`, 782) | state identity -> option key | `WeakMap`, bounded 16 | safe, per state object |
| `SYSTEM_SET_CACHE` (`src/farmbench/engine/facade.ts`, 42) | catalog hash + assembly digest | bounded 16 | safe for the live `endPhase` path (no grid world is passed there) |
| `StatementCache` (`src/farmbench/persistence/statement-cache.ts`, 41) | `Database` (`WeakMap`) | per connection | safe |
| Catalog bundle cache (`src/farmbench/catalog/loader.ts`) | content fingerprint | process-wide, frozen | safe, content-addressed |

## The leak in detail (F1)

`src/farmbench/engine/crop-zone-commit.ts#queueZoneRasterDeltas` calls
`queueZoneCommitDelta(delta)` with **no scope** (1590, 1599), so every zone commit lands
in the unscoped map. `src/farmbench/engine/spatial/grid-tick.ts#drainZoneCommitDeltas`
(470-491) always includes that unscoped map, whatever world is ticking (called at 1697
and 1818). Two sessions both use run-local ids such as `F-001`/`Z-01`, so session A's
queued N/P/K/pH/organic-matter/spray delta is applied to session B's raster if B ticks
the same field first.

Runtime probe on two worlds of the same opening run: after queueing one unscoped
`+50 kg/ha` N delta for `F-001`/`Z-01`, world C's zone mean rose by 50.0000000166 and
world D's did not - the first world to tick consumed the other's commit. A
`resetGridTickStore(worldE)` then cleared the queue so neither E nor F saw a later
delta; that reset is a test helper with no production caller, but it shows the global
side effect.

## The default store (F2)

Sessions pass their `GridWorld`, so the `gridStore` fallback is not used there. A
direct `createRun`/`endPhase` caller passes no world (`src/farmbench/engine/agronomy.ts`,
2261-2265 forwards `gridWorld` only when supplied), so `resolveStore(undefined)`
returns the process-global map keyed only by seed and field id. Runtime probe: two
no-world ticks returned the same `GridFieldEntry` object, and a raster mutation through
one handle was visible through the other. Two concurrent runs on the same seed share
mutable rasters.

## Verdict

NOT fully isolated: F1 is a real cross-session state leak; F2 affects direct callers;
F3 is harness-only. The memoized caches in the lower half of the table are isolated or
content-keyed.
