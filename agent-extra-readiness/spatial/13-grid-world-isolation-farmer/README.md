# Grid-world-isolation farmer — readiness audit index

Scope: one narrow systems lens — **are run-scoped grid worlds and roll-up caches actually isolated and observable per session through the public tool surface across a fixed-seed 365-day season?** The audit adopts an agent persona, opens two `realism_v1` sessions with `--seed 1` on the same field, mutates one session's raster and warms its cache, then reads the peer through `get_grid_status` and the dispatcher telemetry. It checks world creation, `seed::fieldId` keying, raster/cache independence, dirty signalling, disposal, and season evidence. Broad farm profitability, shard parity, worker pools, archive bundles, and the farmer's home life are out of scope.

## Probe setup

All observed results below came from actual commands/probe runs with `export PATH="/workspace/.tools:$PATH"` and `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-spatial-13`. No live model provider was invoked. `bun` reports `1.4.4`. Probe scripts live at `/tmp/opencode/probe-spatial-13/{isolation-probe,stale-zone-commit-probe,season-probe}.ts`; outputs are the sibling `.out` files. No report value was hand-authored.

| Probe | Command | Observed (fixed seed `1`) |
|---|---|---|
| Env verify | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, `ticks:4`, notice "does not run farm mechanics" — clock-only, no worlds |
| Cache unit suite | `bun test tests/unit/parallel-rollup-cache.test.ts` | 6 pass / 0 fail, 25 expectations, 670 ms |
| Parallel bench | `bun scripts/bench/parallel-bench.ts` | determinism 0/1/2/4/8 identical (`a5888f60`); realism p95 0.353 ms ≤ 500; budgets true |
| Orientation + two sessions | `isolation-probe.ts` (two `createRun({seed:'1',rulesetId:'realism_v1',spatial:{cellM:1}})` → `createSession` → `get_grid_status`) | both `OK`; before first tick `liveGrid:null`; after tick `liveGridKeys=[cellM,checksum,moistureMm,zoneMoistureMm]`; no world id/cache version |
| World/cache identity | `isolation-probe.ts` | `distinctWorlds:true`, `distinctCaches:true`, `cacheIsGlobal:false`; key format `${seed}::${fieldId}` |
| Raster independence | `isolation-probe.ts` (mutate A moisture cell 0 by +999, read both) | A cell `1139.859`, B cell `140.859`; B digest `b3d52505` unchanged, B bytes/mean unchanged; **both tool checksums `72709aeb`** |
| Cache independence | `isolation-probe.ts` (two A reads, then one B read) | A hits 0→2, B stats unchanged by A's reads (`misses:1`, `entries:1` from B's own earlier read); `sharedCache:false` |
| Dirty signalling | `isolation-probe.ts` (`end_phase` on A only) | A bumps 1→2, A entries→0, reason `grid-tick:F-001`; B bumps 1→1; global bumps 0→0 |
| Zone-commit seam | `stale-zone-commit-probe.ts` (warm cache, mutate raster cell, `notifyZoneCommits(1)`) | session version 1→1, entries 1→1; global version 0→1; next read is a **hit** returning stale `Z-01` mean `139.350` while cell 0 is `640.859` |
| Telemetry payload | `isolation-probe.ts` / `season-probe.ts` (`sessionOperatorTelemetry`) | `A==B==global` true; `telemetryEqualsSessionCache:false`, `telemetryEqualsGlobalCache:true` |
| Disposal | `isolation-probe.ts` (clear A's world, tick B) | A store 0; B store 1→1, entry present, ticks 2, last stats phase `afternoon` |
| 365-day season | `season-probe.ts` (realism, `cellM:10`, `advance_one_day`×365) | 1460 ticks, `yearIndex:1`; checksum `a9778d2b`→`635059e7`, moisture 139.379→80.028; session cache bumps 1095, global bumps 0, telemetry 0; `statusMentionsCacheVersion:false`, `observationMentionsCache:false` |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can see about its world/cache before it acts.
2. [World creation](02-world-creation.md) — session setup, the factory, and live callers.
3. [Key isolation](03-key-isolation.md) — `seed::fieldId` store keys and equal-seed collisions.
4. [Raster independence](04-raster-independence.md) — mutating A's moisture and reading B.
5. [Cache independence](05-cache-independence.md) — warming a zone mean in A, computing in B.
6. [Dirty signalling](06-dirty-signalling.md) — tick/zone-commit version bumps and entry clearing.
7. [Disposal](07-disposal.md) — dropping one world and ticking the other.
8. [Evidence and settlement](08-evidence-and-settlement.md) — fixed-seed 365-day observable evidence.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — `sessionOperatorTelemetry` publishes `globalRollupCache` stats for every session, so the 1095 real session cache bumps never reach the manifest; two sessions report identical cache telemetry.
2. **High** — scheduler zone commits call `notifyZoneCommits`, which bumps only the global cache; the session cache is never invalidated and `get_grid_status` serves a stale zone mean after a commit.
3. **High** — `get_grid_status` reports an alloc/Night-close checksum that is not refreshed on M/A/E ticks, so two sessions with different rasters report byte-identical checksums and cross-world leakage is unobservable.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (no `plans/`, `deferred/`, `lat.md/tests/**`, or `lat.md/.cache/**`). Primary anchors: `lat.md/spatial-realism.md#Grid truth`, `lat.md/spatial-realism.md#Parallel determinism and caching`, `lat.md/architecture.md#Run lifecycle`, `lat.md/design-decisions.md#Resource discipline`, `lat.md/tools.md#Dispatcher sessions`, `lat.md/tool-catalog.md#Observation and memory`, `lat.md/runner-internals.md#Concurrency and commit helpers`, `lat.md/testing.md#Determinism and parallelism`, `lat.md/agent-readiness.md#Extra audit prompt families`.
