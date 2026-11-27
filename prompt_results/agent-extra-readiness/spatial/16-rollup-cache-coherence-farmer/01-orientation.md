# Stage 1 — Orientation (seed 1)

**Verdict: FAIL for the stated lens.** Zone means, cache version and field quality are not in the agent's observation; only a cached moisture mean and a stale checksum are reachable via `get_grid_status`.

**Doc intent.** `lat.md/engine-support.md#Zones and spatial readers` says zone readers and field quality consume rollup means; `lat.md/spatial-realism.md#Parallel determinism and caching` says cache hits are memo-only and invalidation never changes math; the prompt asks whether the agent sees zone means, cache version and field quality before acting.

**Source-verified.** `get_field_status` (`src/farmbench/tools/registry/observability.ts:432-…`) returns scalar `field.soil` values and zone crop rows (`:480-528`) but no grid zone mean, cache version or `qDay`. `get_grid_status` (`tools/registry/grid.ts:78-184`) returns `liveGrid.zoneMoistureMm` via `cachedZoneMean` (`:60`) and `checksum: entry.checksum` (`:65`). Cache telemetry is computed in `sessionSpatialTelemetry` (`runner/session-commit.ts:45-58`) and emitted in `sessionOperatorTelemetry` (`dispatcher.ts:538-572`), but the agent-facing `get_observation` enrichment (`dispatcher.ts:1510-1516` → `tools/tool-codes.ts:114-128`) forwards only `rounds`. `input-schema-fallbacks.json` accepts `get_field_status`, `get_grid_status`, `get_observation`.

**Runtime-probed.** Cache telemetry exists (`version:0`, `bumps:0` at init) but no tool projection was found by source trace; no `bun run farmbench smoke --seed 1` probe (bun absent).

**Agent impact.** A stale memoized mean cannot be detected or attributed by the agent, which is precisely the risk this audit targets.

**Fix.** Project `rollupCache.version/bumps/entries` and `state.gridQuality` into `get_field_status` (F-16-01).
