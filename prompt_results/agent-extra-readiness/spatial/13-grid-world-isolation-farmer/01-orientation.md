# Stage 1 — Orientation

**Question (prompt §3.1):** under `--seed 1`, does the agent see which world and rollup cache its
session owns *before it acts*?

## Intended design (committed-doc)

- `lat.md/spatial-realism.md#Parallel determinism and caching`: caches carry a `world-N` scope and
  are tracked in a `WeakRef` registry; a version bump clears entries but never engine state.
- `lat.md/tool-plumbing.md#Grid observability tool` / `#Live grid summary` / `#get_grid_status entry`:
  `get_grid_status` is the read-only tool that surfaces live geometry, checksum and cache values;
  `liveGridSummary` returns `null` when `gridWorld`, `seed` or `rollupCache` is absent.
- `lat.md/runner-internals.md#Concurrency and commit helpers`: `sessionSpatialTelemetry` adds a
  live checksum and roll-up cache stats.

## What works (source-verified)

1. **Tool context is wired.** `src/farmbench/runner/dispatcher.ts#invokeToolCore` builds the handler
   context with `gridWorld: session.gridWorld` and `rollupCache: session.gridWorld.rollupCache`
   (`dispatcher.ts:1546-1547`). Both the dispatcher and direct/scripted paths go through this core
   (`runner/scripted.ts#invokeDirectTool` → `invokeToolCore`), so `get_grid_status` receives the
   session-owned world and cache.
2. **`get_grid_status` surfaces identity once a raster exists.** `tools/registry/grid.ts#liveGridSummary`
   resolves `gridEntryFor(seed, field.id, world)`, reads `entry.checksum` and
   `gridLiveChecksum(world)`, and returns a `cache` block with `scope`, `version` and `bumps`
   (`grid.ts:99-126`). These are per-session values.
3. **Operator view is correct.** `src/_elysia/app/src/sessions/observation.ts#spatialView` publishes
   `worldScope: cache.scope`, `cacheVersion`, `cacheEntries`, `cacheBumps` and `lastBumpReason`
   (`observation.ts:5168-5174`), and reads that world's own `world.lastStats` (`observation.ts:5066`).
   The dashboard exposes live checksum + cache version to a human operator.

## What is broken or missing for an AI agent (source-verified)

- **Blind before first tick.** `liveGridSummary` returns `null` when `gridEntryFor(seed, fieldId,
  world)` is `undefined` (`grid.ts:62-63`), so a fresh session that has not yet ticked a gridded
  field gets `liveGrid: null` from `get_grid_status`: no `cache.scope`, no checksum, no version. The
  operator view does the same (`spatialView` returns `undefined` when `byField.size === 0`,
  `observation.ts:5161`). The agent therefore **cannot see which world/cache it owns before it
  acts** — the exact stage-1 requirement.
- **Agent-facing status payload drops spatial telemetry.**
  `dispatcher.ts:invokeToolCore` calls `sessionOperatorTelemetry(session)` for `get_observation`
  (`dispatcher.ts:1644-1650`), but `tools/tool-codes.ts#withObservationRounds` accepts only
  `roundsUsed`/`roundsLeft`/`phaseLocks` and attaches only `rounds` and `phaseLocks`
  (`tool-codes.ts:111-132`). The `spatial.checksum`, `rollupCache.version`/`bumps` and `scopes`
  computed in `runner/session-commit.ts#sessionSpatialTelemetry` (`session-commit.ts:42-52`, exposed
  via `dispatcher.ts#sessionOperatorTelemetry:611-663`) are discarded at the agent boundary. They
  reach attempt manifests (`season/attempt.ts:697`) and operators, **not** the tool result an agent
  reads. This leaves the prompt's required "status payload emitted by dispatcher.ts" observability
  unmet on the agent surface.
- **Named probe is a dead end.** `bun run farmbench smoke --seed 1` resolves to
  `cli/commands/smoke.ts#runSmokeCommand`, which only advances a clock four phases and prints a
  JSON hash; its own notice says it "does not run farm mechanics and is not a scored benchmark run"
  (`smoke.ts:74-75`). It creates **no** `createSession`, no `GridWorld`, no tool calls. The
  prompt's "open two sessions under smoke --seed 1" scenario is not reachable through that command.
  (Runtime probe skipped per operator constraint; this is static evidence.)

## How to fix

- Emit an orientation record on session creation that does not depend on a live raster entry: have
  `get_grid_status` always include a `world` block `{ scope: context.rollupCache.scope, seed,
  checksum: gridLiveChecksum(world), rollupCache: rollupCacheStats(context.rollupCache) }` outside
  `liveGridSummary` (or make `liveGridSummary` build that block even when `entry === undefined`).
- Extend `tools/tool-codes.ts#withObservationRounds` to accept `SessionOperatorTelemetry` (or add a
  sibling `withSpatialTelemetry`) and attach `spatial` + `rollupCache` to the `get_observation`
  payload at `dispatcher.ts:1644-1650`, so the agent sees checksum and cache version/bumps without
  needing a second tool.
- If the intent is for the smoke command to be an isolation probe, it must build two
  `createSession`/`createGridWorld` instances; otherwise document that `smoke` is clock-only and
  point the probe at a dispatcher-level script.

**Findings:** F2, F3, F6, F8 in [findings-and-fixes.md](findings-and-fixes.md).
