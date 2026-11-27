# 8 — Evidence and settlement

Isolation was runtime-proven at world level; full-season two-session settlement evidence is not available through the public surface.

- `[PROBE]` Evidence collected: distinct scopes (`world-2`/`world-5`), same-key distinct entries, checksum changed only in mutated world, cache version/bump/reason scoped to the mutated world, `parallel-rollup-cache.test.ts` 6/6 (25 expects), `parallel-bench.ts` determinism across 0/1/2/4 workers (`hash a5888f60`).
- `[PROBE]` Not run: two full 365-day `--seed 1` seasons interleaved through `get_grid_status`/`end_phase` to compare final `stateHash` and per-session checksums. The public runner creates one session per run; the two-world probe used the engine factory directly, so isolation of *worlds* is runtime-proven while isolation of *concurrent agent sessions* is source-verified.
- `[SOURCE]` `lat.md/spatial-realism.md#Grid truth:19` promises each run an owned world keyed by `seed::fieldId` with its own rollup cache; `#Parallel determinism and caching:29` promises version bumps clear entries but never math. Both hold in source and probe.
- `[SOURCE]` `lat.md/design-decisions.md#Resource discipline:73` says caches are memo-only and world-scoped; the `"world-N"` scope and `WeakRef` registry confirm it.

**Works:** worlds, rasters, keys and caches are genuinely isolated; the suspected shared-memo leak is absent. **Broken for an agent:** it cannot observe its own identity (stage 1) and no public path exercises two concurrent seasons (stage 2 `gridSnapshots` seam). **Fix:** expose telemetry in `get_observation`/`get_grid_status`, wire the resume path, and add a two-session integration probe that emits both `stateHash`es and checksums.
