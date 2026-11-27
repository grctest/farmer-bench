# 1 — Orientation (seed 1)

The agent cannot see which world or rollup cache its session owns; checksum/cache telemetry is operator-only.

- `[PROBE]` `bun run farmbench smoke --seed 1` → 4 phases, day 2 / morning / tick 4, `stateHash e4f7b0d0…`; smoke allocates no grid.
- `[SOURCE]` `src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry:540-570` returns `{seed, rollupCache: {version,entries,hits,misses,bumps,lastBumpReason}, spatial:{checksum, scopes}}`. It is used in `dispatcher.ts:1512` via `withObservationRounds` and in `season/attempt.ts:646` (`operatorTelemetry`).
- `[SOURCE]` `src/farmbench/tools/tool-codes.ts#withObservationRounds:114-129` spreads `data` and adds only `{rounds:{used,left,max,phase}}` — the spatial fields from telemetry are **not** passed to the agent's `get_observation` result. `get_grid_status` (`tools/registry/grid.ts:143-180`) adds `liveGrid.checksum` when a live world is attached but no cache scope/version/bumps.
- `[SOURCE]` `src/farmbench/runner/session-commit.ts#sessionSpatialTelemetry:49-59` is the producer of these stats; it is reachable only through the operator/season paths above.

**Works:** operator telemetry has everything needed to detect cross-world leakage. **Broken for an agent:** it cannot observe its own world/checksum/cache identity before acting. **Fix:** include `{gridChecksum, rollupCache:{version,bumps,scope}}` in `get_observation` data (and `get_grid_status`) for grid-enabled sessions.
