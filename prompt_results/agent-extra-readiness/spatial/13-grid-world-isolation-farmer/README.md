# 13 — Grid-world isolation farmer (agentic-readiness audit)

Lens: **run-scoped grid worlds keyed by seed and field keep concurrent sessions' rasters and rollup caches isolated** for a 365-day, fixed-seed (`--seed 1`) AI farmer.

Audit mode: **source-only** (per `_rerun/RULES.md`). The prompt suggests two-session smoke runs, `bun test` and the parallel bench; the batch rules forbid runtime probes and test/check chains, so none were run. Runtime behavior is **not re-probed**; findings cite file/symbol pairs and live-caller chains.

## Verdict

**Mostly ready, with observability leaks.** The core isolation holds by construction:

- each dispatcher session calls `createGridWorld()` and passes it into the standard systems (`src/farmbench/runner/dispatcher.ts:410-441`);
- stores are per-world `Map`s keyed `${seed}::${fieldId}` (`src/farmbench/engine/spatial/grid-tick.ts:324-352`);
- rollup caches are per-world objects with unique scopes, and keys include the cache scope plus the `FieldGrid` object identity (`src/farmbench/engine/spatial/parallel/rollup-cache.ts:120-175`);
- rollback deep-clones the grid store (`src/farmbench/runner/session-snapshot.ts:38-63`).

What leaks is **telemetry and invalidation**, not state values:

- `get_grid_status` reads the module-global `lastStats`, so one session can display another session's tick stats;
- any zone commit in any session invalidates every live world's rollup cache through `notifyZoneCommits`;
- the dispatcher status payload lists every live cache scope, and `cache.scope` names are process-order dependent.

Severity counts: **2 medium, 3 low** (see `findings-and-fixes.md`).

## Documents

| Stage | Document |
|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) |
| 2. World creation | [02-world-creation.md](02-world-creation.md) |
| 3. Key isolation | [03-key-isolation.md](03-key-isolation.md) |
| 4. Raster independence | [04-raster-independence.md](04-raster-independence.md) |
| 5. Cache independence | [05-cache-independence.md](05-cache-independence.md) |
| 6. Dirty signalling | [06-dirty-signalling.md](06-dirty-signalling.md) |
| 7. Disposal | [07-disposal.md](07-disposal.md) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification notes | [verification.md](verification.md) |

## Design context used

- `lat.md/spatial-realism.md#Grid truth`
- `lat.md/spatial-realism.md#Parallel determinism and caching`
- `lat.md/architecture.md#Run lifecycle`
- `README.md`
