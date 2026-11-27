# Findings and fixes — run-scoped grid-world isolation

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain (including the caller) and/or a fixed-seed `--seed 1` dispatcher/script probe with the observed result. Probe outputs are summarized in [README.md](README.md) and stored under `/tmp/opencode/probe-spatial-13/`.

## Severity summary

| Severity | Count | Finding ids |
|---|---|---|
| Critical | 0 | — |
| High | 3 | F1, F2, F3 |
| Medium | 3 | F4, F5, F6 |
| Low | 4 | F7, F8, F9, F10 |

Engine-level isolation itself is sound (distinct worlds/caches, `seed::fieldId` keys, byte-identical peer rasters, owner-only tick bumps). All High findings are in the **observable/evidence** layer, which is exactly the lens this audit was asked to verify.

---

## F1 — High: session telemetry publishes the global cache, so per-session cache version/bumps are invisible

**File/symbol:** `src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry:524-552` — line 551 returns `rollupCache: rollupCacheStats(globalRollupCache)` even though the function receives `session: ToolSession` holding `session.gridWorld.rollupCache` (line 244).

**Live-caller chain:** `src/farmbench/season/attempt.ts:581` (`operatorTelemetry: sessionOperatorTelemetry(session)`) → `sessionOperatorTelemetry` → `rollupCacheStats(globalRollupCache)`; type consumed by `src/farmbench/season/orchestration.ts#AttemptManifest:110`. The real cache is produced by `createSession:382,405,410` → `systems.ts:163-167` → `agronomy.ts:1273-1277` → `grid-tick.ts#applyGridTickToState:529-532`.

**`--seed 1` probes:** `isolation-probe.ts` → `telemetry.A`, `telemetry.B`, `telemetry.global` all `{version:0,hits:0,misses:0,bumps:0}`, `AequalsB:true`, `AequalsGlobal:true`, while `A_sessionCache` already had `bumps:1`. `season-probe.ts` → season cache `bumps:1095`, `telemetryEqualsSessionCache:false`, `telemetryEqualsGlobalCache:true`, telemetry `bumps:0` at all three checkpoints.

**Impact:** the manifest records zero cache activity for every session; two concurrent identical-seed sessions are indistinguishable in published evidence. `lat.md/spatial-realism.md#Parallel determinism and caching` and `lat.md/runner-internals.md#Results and provenance` promise provenance that does not exist.

**Fix:** change line 551 to `rollupCache: rollupCacheStats(session.gridWorld.rollupCache)`; add a `grid` block with `worldId`, store keys, checksum, and `rollupCacheStats` to `SessionOperatorTelemetry` (interface at 505–517); regenerate `api-manifest.json` if the shape is public.

---

## F2 — High: zone commits invalidate only the global cache; the session cache serves stale zone means

**File/symbol:** `src/farmbench/engine/spatial/parallel/rollup-cache.ts#notifyZoneCommits:168-172` calls `markRollupDirty(globalRollupCache, 'zone-commits:'+n)`; `src/farmbench/engine/scheduler/index.ts#runScheduler:484` calls `notifyZoneCommits(committedZones)` after `applyZoneDECommit:472`. The live reader is `src/farmbench/tools/registry/observability.ts#liveGridSummary:433` → `cachedZoneMean(context.rollupCache, ...)` with `context.rollupCache = session.gridWorld.rollupCache` (`dispatcher.ts:1317`).

**Live-caller chain:** `dispatcher.ts#invokeToolCore:1308-1318` → handler `get_grid_status` (`observability.ts#getGridStatus:450`) → `liveGridSummary:412-447` → `cachedZoneMean:112-129`; scheduler side: `createSession:405` → `systems.ts#createSchedulerSystem:153-161` → `runScheduler:484` → `notifyZoneCommits` → **global** cache. The two paths never meet.

**`--seed 1` probe:** `stale-zone-commit-probe.ts` warmed A at `version:1, entries:1`; after mutating cell 0 to `640.859` and calling `notifyZoneCommits(1)`, session version stayed `1` and `entries` stayed `1`, global version went `0→1`, and the next `get_grid_status` was a hit (`hits 0→1`) returning stale `Z-01` zone mean `139.350`.

**Impact:** the "dirty signalling" stage of the operational loop fails for run-scoped worlds: a zone commit does not bump the owner's cache or clear its entries. The grid tick's `markRollupDirty(world.cache)` at 529 masks this on dirty ticks but not on clean ones.

**Fix:** thread `gridWorld` into `createSchedulerSystem` (`systems.ts:153-161`, from `dispatcher.ts#createSession:405`) and change `scheduler/index.ts:484` to `markRollupDirty(world.rollupCache, 'zone-commits:'+committedZones)` (or extend `notifyZoneCommits(n, cache)`); delete the global-only signature; add a regression test asserting the session version bumps and entries clear after a zone commit.

---

## F3 — High: `get_grid_status` checksum is stale on M/A/E ticks, so two divergent rasters report the same checksum

**File/symbol:** `src/farmbench/tools/registry/observability.ts#liveGridSummary:442-447` returns `checksum: entry.checksum`; `entry.checksum` is refreshed only at Night close (`src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState:736`) and in `refreshChecksum:360-368`, with an explicit early comment at 805–808 that M/A/E ticks deliberately skip the full-raster hash.

**Live-caller chain:** `dispatcher.ts#invokeToolCore:1308-1318` → `getGridStatus:450` → `liveGridSummary:412-447` → `gridEntryFor:352` → `entry.checksum`; the mutation path is `applyGridTickToState:673-828` → `updateDirtyChunks:385-533` → `refreshChecksum` (not called).

**`--seed 1` probe:** `isolation-probe.ts` field `rasterIndependence`: after `eA.field.layers.moistureMm[0] += 999`, A's cell was `1139.859`, B's `140.859`, B's full digest `b3d52505` unchanged, but `A_checksumFromTool === B_checksumFromTool === '72709aeb'` (`toolChecksumsEqual:true`).

**Impact:** the prompt's requirement that "cross-world leakage is observable in a seeded run" is unmet — the only agent-visible truth fingerprint does not change when a raster changes. Two sessions with different rasters look identical.

**Fix:** either refresh `entry.checksum` at the end of `updateDirtyChunks` (`grid-tick.ts:529-533`), or compute a read-time digest in `liveGridSummary` via `hashCells(entry.field.grid, LAYER_NAMES.map(...))` and return it as `liveChecksum` alongside the archived `checksum`. Update `lat.md/spatial-realism.md#Grid truth` to state which one an agent should trust.

---

## F4 — Medium: orientation exposes no world/seed identity or cache counters, and no live grid before the first tick

**File/symbol:** `src/farmbench/tools/registry/observability.ts#liveGridSummary:412-447` returns only `cellM`, `checksum`, `moistureMm`, `zoneMoistureMm`; `#getGridStatus:450-537` returns `grids/total/nextCursor`. `src/farmbench/engine/spatial/grid-tick.ts#gridEntryFor:352-358` returns `undefined` until `ensureFieldGrid:286` allocates on a tick.

**Live-caller chain:** `ToolInvocationContext` carries `gridWorld` and `rollupCache` (`src/farmbench/tools/registry-types.ts:29-39`) but neither is read for identity; `dispatcher.ts:1316-1317` supplies both.

**`--seed 1` probes:** `isolation-probe.ts` → `liveGridBeforeTick:null`, `GS_B_checksumBefore:null`, `mentionsWorldId:false`, `mentionsCacheVersion:false`, `liveGridKeys:[cellM,checksum,moistureMm,zoneMoistureMm]` after tick; `season-probe.ts` → `statusMentionsCacheVersion:false`, `observationMentionsCache:false`.

**Impact:** an agent cannot state which world/cache it owns before acting (stage 1) or confirm a peer's cache version at any point.

**Fix:** add `worldId`, `seed`, `fieldId`, `storeKey` (`1::F-001`), `cacheVersion`, `bumps`, `hits`, `misses`, `lastBumpReason` to `liveGrid`; emit a `status:'not_allocated'` row instead of bare `null` pre-tick; add a stable `worldId` to `GridWorld` (`grid-tick.ts:178-182`).

---

## F5 — Medium: stage 4's raster mutation is not reachable through the public tool surface

**File/symbol:** the only grid-truth tool is `src/farmbench/tools/registry/observability.ts#getGridStatus:453` (`name:'get_grid_status'`); `src/farmbench/tools/registry/operations.ts:688` `report_grid_outage` is a power-grid tool. Scanning registered tool names found no raster-mutation tool.

**Live-caller chain:** `observabilityToolEntries:1421-1425` → `getGridStatus` (read-only); no dispatcher route writes `GridFieldEntry.field.layers`. The mutation in `isolation-probe.ts` therefore used the internal `gridEntryFor(seed,fieldId,world).field.layers.moistureMm[0]` path.

**`--seed 1` probe:** `isolation-probe.ts` needed direct world access to produce `A_mutatedMoisture0:1139.859`; no `invokeTool` call could have done it.

**Impact:** the agent can observe rasters but cannot perform the persona's stage-4 action; raster isolation is verifiable only by engine-level tests/probes, not end-to-end through tools.

**Fix:** add a realism-gated, non-scoring tool `set_grid_cell` in `observability.ts#observabilityToolEntries` that writes `context.gridWorld` entry layer bytes and calls `markRollupDirty(context.rollupCache, 'agent-set-cell')`; or document that rasters are engine-only and provide a read-only equivalence probe tool instead.

---

## F6 — Medium: a documented grid-truth helper has no live production caller

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta:1000-1035` and `#decodeFieldDelta:1038-1069` are exported but have no `src/` caller; `lat.md/spatial-realism.md#Grid truth` (line 17) names `encodeFieldDelta` as the chunk-delta encoder for replay. Grep over `src/` found only its definition; tests/probes are the only callers of sibling helpers.

**Live-caller chain that should exist:** `src/farmbench/runner/session-commit.ts:25-31` (`snapshotSessionGrid` over `session.gridWorld.store`) → would call `encodeFieldDelta(seed, fieldId, layer, world)`, but does not. `dispatcher.ts#createSession:383-385` restores whole `GridSnapshot` records instead.

**`--seed 1` probe:** `season-probe.ts` at tick 1460 produced a persisted `checksum:'635059e7'` via full snapshots; no per-chunk delta was emitted by any public path.

**Impact:** the replay/delta half of "grid truth" is asserted in docs but not exercised in a season, so a seeded run cannot prove raster changes round-trip as deltas.

**Fix:** wire `encodeFieldDelta`/`decodeFieldDelta` into `snapshotSessionGrid` (`session-commit.ts:25-31`) and the restore path (`dispatcher.ts:383-385`), or remove the helpers and amend `lat.md/spatial-realism.md#Grid truth`.

---

## F7 — Low: cache key omits world/seed, so a shared cache would collide equal worlds

**File/symbol:** `src/farmbench/engine/spatial/parallel/rollup-cache.ts#zoneKeyFor:96-104` returns `` `${fieldId}|${zoneId}|${layer}|v${version}` `` — no seed or world id. `globalRollupCache:161` is that shared cache, and `grid-tick.ts#applyGridTickToState:529-532` falls back to it when `options.world` is undefined.

**Live-caller chain:** `cachedZoneMean:112-129` → `zoneKeyFor`; live session reader `observability.ts:433` uses `context.rollupCache` (session's), so no current leak; latent leak only via the `globalRollupCache` fallback for direct engine callers.

**`--seed 1` probe:** `isolation-probe.ts` → `distinctCaches:true`, `sharedCache:false` for dispatcher sessions, confirming the collision is latent rather than live.

**Fix:** prefix the key with `seed` and a `worldId`, e.g. `` `${seed}|${worldId}|${fieldId}|${zoneId}|${layer}|v${version}` ``, and pass those from `cachedZoneMean` callers (or store them on `RollupCache`).

---

## F8 — Low: two published memo helpers have no live caller

**File/symbol:** `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedFieldRollup:136-153` and `#rollupCacheVersion:60-62` are exported; grep over `src/` found only their definitions, with calls only in `tests/unit/parallel-rollup-cache.test.ts:88-103,68-70`.

**Live-caller chain:** none in production. The live zone reader uses `cachedZoneMean` (`observability.ts:433`); `rollupCacheStats` is used by telemetry (F1's wrong cache) and tests.

**`--seed 1` probe:** `season-probe.ts` session cache stats were obtained only by calling `rollupCacheStats` directly from the probe; no production path surfaced them.

**Fix:** use `cachedFieldRollup` in a live `get_zone_status`/`get_field_status` zone-mean path and let F1's telemetry use `rollupCacheVersion`, or delete both exports and update `lat.md/spatial-realism.md#Parallel determinism and caching`.

---

## F9 — Low: stale source comments describe the global-cache path that the code no longer uses

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts:40-41` ("dirty-chunk writes bump the global roll-up cache via `markRollupDirty`") and `src/farmbench/engine/spatial/parallel/rollup-cache.ts:15-18` (scheduler/global hookup only).

**Live-caller chain:** the actual line `grid-tick.ts:529-532` passes `input.world?.rollupCache ?? globalRollupCache`; `scheduler/index.ts:484` passes the global via `notifyZoneCommits`. The comments describe neither split accurately.

**`--seed 1` probe:** `isolation-probe.ts` `dirtySignalling` shows `lastBumpReason:'grid-tick:F-001'` on the **session** cache with global bumps 0; `stale-zone-commit-probe.ts` shows the inverse for zone commits.

**Fix:** rewrite both comments to document the two paths and point at F2's intended single owner-scoped hook.

---

## F10 — Low: the prompt's `smoke --seed 1` probe cannot exercise worlds or caches

**File/symbol:** `src/farmbench/cli/commands/smoke.ts#runSmokeCommand` / `lat.md/cli-commands.md#Catalog and smoke` (line 11): "smoke checks CLI plumbing without scoring." It advances only the phase clock.

**Live-caller chain:** `cli.ts#runCli` → `runSmokeCommand` → four phase advances; it never calls `createRun`/`createSession`, so no `GridWorld` or `RollupCache` exists.

**`--seed 1` probe:** `bun run farmbench smoke --seed 1` → `phasesAdvanced:4`, `finalClock.ticks:4`, notice "This smoke test does not run farm mechanics and is not a scored benchmark run."

**Impact:** following section 2 of the prompt literally yields no isolation evidence; the audit had to build its own dispatcher probes.

**Fix:** add a `bun run farmbench smoke --seed 1 --realism-grid` mode that creates two sessions, warms one cache, and prints both checksums/cache versions; keep the default clock-only smoke unchanged for compatibility.
