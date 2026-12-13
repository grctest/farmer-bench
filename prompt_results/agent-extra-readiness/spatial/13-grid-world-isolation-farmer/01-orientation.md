# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see which world and rollup cache its session owns before it acts?

## What the source shows

- `get_grid_status` publishes `cache.scope`, `cache.version` and `cache.bumps` for the session's own rollup cache (`src/farmbench/tools/registry/grid.ts:99-104`), plus the live grid checksum (`liveChecksum`).
- The dispatcher status payload publishes `spatial: { checksum, scopes }` from `sessionSpatialTelemetry` (`src/farmbench/runner/dispatcher.ts:1466-1467`, `src/farmbench/runner/session-commit.ts:46-58`).
- There is no world id or seed key in the observation. `cache.scope` is the closest thing, and it is `world-<process counter>` (`src/farmbench/engine/spatial/parallel/rollup-cache.ts:63-70`), so it changes with session creation order and is not derived from the run or seed.

## Verdict

**Partial.** The agent can see a cache scope and a checksum for its session, but the scope is not a stable world identity, and nothing tells it which world a displayed statistic came from (see `08-evidence-and-settlement.md`).
