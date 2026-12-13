# 16 — Rollup-cache-coherence farmer (agentic-readiness audit)

Lens: **zone rollup means are invalidated on every dirty tick so cell changes reach field quality and NAV** for a 365-day, fixed-seed (`--seed 1`) AI farmer.

Audit mode: **source-only** (per `_rerun/RULES.md`). The prompt suggests smoke runs, a cache test and the parallel bench; the batch rules forbid runtime probes and test/check chains, so none were run. Runtime behavior is **not re-probed**; findings cite file/symbol pairs and live-caller chains.

## Verdict

**Partial.** The cache mechanics are coherent for the one reader that exists:

- each world owns a cache created empty at version 0 with a unique scope (`src/farmbench/engine/spatial/parallel/rollup-cache.ts:57-70`);
- keys include the cache scope, grid object identity, geometry, strip set and version (`rollup-cache.ts:138-175`);
- `markRollupDirty` bumps the passed cache and clears entries (`rollup-cache.ts:92-99`), called at tick end on the world cache (`src/farmbench/engine/spatial/grid-tick.ts:1349-1355`) and by `notifyZoneCommits` (`rollup-cache.ts:223-231`).

What fails the lens:

- **NAV:** field quality (`state.gridQuality`) reaches only whole-field settlement; zoned settlement never reads it, so a cell-quality change cannot move NAV on the shipped zoned path.
- **Night writes are not invalidating:** the Night close rewrites `qDay` without setting `rasterChanged`, so the cache is not bumped after a quality close.
- **The memo is barely consulted:** `cachedZoneMean`'s only live reader is `get_grid_status` for zone moisture; `cachedFieldRollup` has no caller, and no settlement path reads the cache.
- **Cross-world broadcast:** a zone commit in one session bumps every live world's cache version.

Severity counts: **1 high, 3 medium, 2 low** (see `findings-and-fixes.md`).

## Documents

| Stage | Document |
|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) |
| 2. Warm the cache | [02-warm-the-cache.md](02-warm-the-cache.md) |
| 3. Dirty tick | [03-dirty-tick.md](03-dirty-tick.md) |
| 4. Re-read | [04-re-read.md](04-re-read.md) |
| 5. Field quality | [05-field-quality.md](05-field-quality.md) |
| 6. NAV | [06-nav.md](06-nav.md) |
| 7. Live callers | [07-live-callers.md](07-live-callers.md) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification notes | [verification.md](verification.md) |

## Design context used

- `lat.md/engine-support.md#Zones and spatial readers`
- `lat.md/spatial-internals.md#Cell kernels`
- `lat.md/spatial-realism.md#Parallel determinism and caching`
- `README.md`
