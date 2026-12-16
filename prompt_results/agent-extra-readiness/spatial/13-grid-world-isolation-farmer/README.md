# Grid-world-isolation farmer — agent-readiness audit

Lens: run-scoped grid worlds keyed by seed and field keep concurrent sessions' rasters and
rollup caches isolated. Persona: an AI agent opening two sessions with the same seed and field,
mutating one and reading the other at a fixed seed (no live model provider).

**Verdict: READY-WITH-GAPS.** Each session owns a `GridWorld` with its own store and rollup
cache, and cache keys include grid identity, so rasters and memo entries do not collide. But
zone-commit raster deltas and the last-tick stats are process-global maps keyed only by field
and zone, so two concurrent sessions with the same field ids can drain each other's deltas.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Grid status reports the session world's cache stats. |
| 2 | World creation | [02-world-creation.md](02-world-creation.md) | `createSession` builds a fresh world. |
| 3 | Key isolation | [03-key-isolation.md](03-key-isolation.md) | `seed::fieldId` in a per-world store. |
| 4 | Raster independence | [04-raster-independence.md](04-raster-independence.md) | Typed arrays are per entry per world. |
| 5 | Cache independence | [05-cache-independence.md](05-cache-independence.md) | Key carries grid identity and version. |
| 6 | Dirty signalling | [06-dirty-signalling.md](06-dirty-signalling.md) | Bump is scoped to the cache... but notify bumps all. |
| 7 | Disposal | [07-disposal.md](07-disposal.md) | Dropping a world drops its store/cache refs. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Global delta map leaks across sessions. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
