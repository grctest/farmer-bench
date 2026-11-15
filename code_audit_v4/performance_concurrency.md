# Performance, Concurrency, and Resource Efficiency

This document focuses on runtime cost and scaling behavior: allocations, hot-path scans, caches, persistence costs, provider concurrency, and benchmark resource use. Correctness issues that only happen to be triggered by these paths are cross-referenced to [benchmark_improvements.md](./benchmark_improvements.md) and [error_handling.md](./error_handling.md).

Severity legend: **High** can exhaust memory or dominate a normal benchmark; **Medium** is measurable but bounded; **Low** is local.

---

## PF-01 — Batch rollback clones the entire grid world every provider round

**Severity: High (realism_v1)**

### Evidence

Every provider round that contains tool calls goes through `invokeBatch` (`providers/session.ts:1087-1090`). `invokeBatch` captures a mutable session snapshot before executing any call:

```ts
// runner/dispatcher.ts:1435-1453
const snapshot = snapshotSessionMutable(session);
...
const result = await invokeToolInternal(session, call.name, call.args, call.callId, false);
...
if (!result.ok) {
  restoreSessionMutable(session, snapshot);
  ...
}
```

`snapshotSessionMutable` deep-clones the entire run-scoped grid world:

```ts
// runner/session-snapshot.ts:34-60
gridStore: structuredClone(session.gridWorld.store),
checkpoint: session.persistence === undefined
  ? null
  : session.persistence.store.checkpointRun(session.persistence.runId),
```

A realism field at 1 m resolution stores a `GridFieldEntry` with a `FieldGrid` containing 18+ SoA `Float32Array` layers plus accumulators (`engine/spatial/grid-tick.ts:95-130`, `engine/spatial/layers.ts:82-93`). A 1,000 m × 1,000 m field is one million cells; `Float32Array` layers alone are roughly 18 × 4 MB = 72 MB, before quality channels and accumulators. `structuredClone` copies every typed array.

### Two problems, not one

1. **Cost:** the clone is proportional to raster size and runs on every batch, even batches that only read state or call non-grid tools.
2. **Correctness:** `structuredClone` does not preserve class prototypes. `DirtyChunks` is a class with methods (`engine/spatial/grid.ts:193-261`). After a rollback, the restored `entry.dirty` is a plain object; the next grid tick calls `mark`, `clear`, `isDirty`, etc. and throws a `TypeError` that the dispatcher classifies as a harness error. A failed batch can poison a realism run.

This second point is also recorded as EH-02 in [error_handling.md](./error_handling.md).

### Before / after

**Before**

```ts
gridStore: structuredClone(session.gridWorld.store),
```

**After — use the grid module's own snapshot/restore path**

```ts
// engine/spatial/grid-tick.ts already provides:
// snapshotFieldGrid(seed, fieldId, world) -> GridTickSnapshot
// restoreFieldGrid(snapshot, seed, world) -> GridFieldEntry

function snapshotGridWorld(session: ToolSession): GridWorldSnapshot {
  const records: GridTickSnapshot[] = [];
  for (const [key, entry] of session.gridWorld.store) {
    records.push(snapshotFieldGrid(entry.seed, entry.field.grid.fieldId, session.gridWorld));
  }
  return { records };
}

function restoreGridWorld(session: ToolSession, snapshot: GridWorldSnapshot): void {
  session.gridWorld.store.clear();
  for (const record of snapshot.records) {
    restoreFieldGrid(record, record.seed, session.gridWorld);
  }
}
```

Additional reductions:

- Skip the grid snapshot entirely when the batch cannot mutate grid state. A conservative first version can snapshot only when the batch includes `end_phase`/`end_day` (the grid tick path) or a tool declared `touchesGrid: true` in the registry. Do not guess from names alone; add an explicit tool capability flag.
- Store a delta (dirty chunks) rather than a full raster clone: `computeDirtyChunks`/`encodeDelta` already exist in `engine/spatial/parallel/snapshot-delta.ts`.
- Keep the checkpoint DB query but cache `checkpointRun` only once per batch. It is already once; the expensive part is the clone.

### Acceptance tests

- A failed batch in a realism run followed by `end_phase` must not throw a `DirtyChunks` method error.
- A batch of 12 read-only tool calls must allocate less than a configurable threshold and must not clone grid rasters.
- A retried batch must produce the same final hash as the original successful path.

---

## PF-02 — Observation construction recomputes NAV and scans unbounded history

**Severity: High**

### Evidence

`buildObservation` is called for the prompt on every round (`providers/session.ts:342-352`) and by `get_observation` reads. It computes NAV by calling `terminalNavCents`:

```ts
// engine/observe.ts:466-469
navCents: terminalNavCents(
  state,
  isBankrupt(state) ? 'bankrupt' : 'completed',
),
```

`terminalNavCents` routes through `assessNavAcrossStates`/`scoreFarmRun`, which computes both holding and forced bases at opening and terminal (`engine/state/nav.ts:63-69`; `engine/scoring.ts:325-345`). For a same-state call the `shared` shortcut avoids duplicate terminal folds, but it still computes both bases and all asset buckets.

Other history-wide scans in the same function:

- `postings = state.ledger.postings.filter(...)` with `clockAtTick` per posting (`engine/observe.ts:415-432`).
- `previousDayResult(state)` scans ledger, events, work orders, notices (`:433-434`, `:613+`).
- `state.notices.slice(-100)` is bounded, but `state.events` and `state.ledger.postings` are not pruned in the engine; `postLedgerEntry` grows the posting array by copying (`engine/ledger.ts:171-179`).
- `dynamic` `resolveDate` etc. are small.

Because `buildDayPrompt` also calls `availableTools`, builds `todayTranscript`, and JSON-stringifies memory/observation, a single round can do several full state walks.

### Why it matters

Long-horizon runs make ledger and event arrays grow. Observation cost then grows with run length, and every prompt pays it again. In a season with many attempts, this becomes a dominant CPU cost and can distort wall-clock/token-per-day measurements.

### Before / after

**Before**

```ts
const observation = buildObservation(session.run.state, { transcript });
// buildObservation internally calls scoreFarmRun via terminalNavCents
```

**After — reuse the session's cached snapshot and cache observations per immutable state**

```ts
// runner/dispatcher.ts already has snapshotCached(session) with stateHash/navCents.
const snap = snapshotCached(session);
const observation = observationFor(session.run.state, {
  transcript,
  navCents: snap.navCents,
});
```

```ts
// engine/observe.ts
export interface ObservationOptions {
  readonly includeYesterday?: boolean;
  readonly transcript?: readonly TranscriptObservation[];
  /** Optional precomputed NAV from the session snapshot; avoids a full rescore. */
  readonly navCents?: number;
}
```

Add a small cache keyed by state identity and view options:

```ts
const OBSERVATION_CACHE = new WeakMap<FarmState, Map<string, Observation>>();

function observationFor(state: FarmState, options: ObservationOptions): Observation {
  const key = `${options.includeYesterday === false ? 0 : 1}:${options.transcript?.length ?? -1}:${options.navCents ?? 'x'}`;
  let byKey = OBSERVATION_CACHE.get(state);
  if (byKey === undefined) {
    byKey = new Map();
    OBSERVATION_CACHE.set(state, byKey);
  }
  const cached = byKey.get(key);
  if (cached !== undefined) return cached;
  const value = buildObservation(state, options);
  byKey.set(key, value);
  return value;
}
```

Also maintain day/phase watermarks for postings:

- Add `ledgerDayIndex` or a per-day posting count to state; when observing, read only the suffix after the first posting with `day === currentDay` (postings are append-only).
- If adding state fields is undesirable, build the index lazily per state object in a `WeakMap<FarmState, PostingDayIndex>`.

### Acceptance test

Measure `buildObservation` on a state with 50,000 postings before/after. Assert the output is byte-identical and the p95 time is below the configured budget.

---

## PF-03 — Unbounded reflection-content cache and per-call posting scan

**Severity: High**

### Evidence

Already detailed in CS-04:

- `CONTENT_REVISIONS` is a process-global `Map<string, number>` keyed by canonical serialized collections (`runner/dispatcher.ts:374-399`). No eviction.
- `hasNonRoutinePosting` builds a `Set` of all previous posting IDs and scans all next postings on every `recordReflectionActivity` call (`:417-429`).
- `recordReflectionActivity` is called after most tool calls and after phase transitions (`:584`, `:1313`).

### Why it matters

For a model that acts several times per phase, the posting scan is O(total postings) per call. Over a long season, that is quadratic in the number of accounting events. The content cache grows with every distinct canonicalized state fragment, independent of run lifetime.

### Before / after

**Before**

```ts
const previousIds = new Set(previous.ledger.postings.map((posting) => posting.id));
return next.ledger.postings.some(
  (posting) => !previousIds.has(posting.id) && !ROUTINE_POSTING_PREFIXES.some(...),
);
```

**After**

```ts
interface ReflectionTracker {
  lastPostingCount: number;
  readonly objectRevisions: WeakMap<object, number>;
  nextRevision: number;
}

function newPostingsAreNonRoutine(
  previous: FarmState,
  next: FarmState,
  tracker: ReflectionTracker,
): boolean {
  if (previous.ledger.postings === next.ledger.postings) return false;
  const start = Math.min(tracker.lastPostingCount, previous.ledger.postings.length);
  for (let index = start; index < next.ledger.postings.length; index += 1) {
    const posting = next.ledger.postings[index];
    if (posting === undefined) continue;
    if (!ROUTINE_POSTING_PREFIXES.some((prefix) => posting.memo.startsWith(prefix))) {
      return true;
    }
  }
  return false;
}
```

Update `tracker.lastPostingCount = next.ledger.postings.length` after each successful call. Because postings are append-only, the suffix check is exact. If a rollback can shrink the array, reset the tracker to `Math.min(tracker.lastPostingCount, next.ledger.postings.length)` on the next observation.

Replace `CONTENT_REVISIONS` with the per-session `WeakMap` revision counter described in CS-04. If content equality is truly needed for values that are replaced without identity changes, use a bounded LRU with an explicit maximum and a metric for evictions.

### Acceptance test

Run 10,000 synthetic tool calls with growing postings; assert time per call stays roughly constant and heap used does not grow with the total serialized history.

---

## PF-04 — Spatial caches and parallelism are implemented but not integrated

**Severity: Medium**

### Evidence

- `cachedZoneMean` and `cachedFieldRollup` exist (`engine/spatial/parallel/rollup-cache.ts:110-151`) but no source module calls them. Only `notifyZoneCommits`/`markRollupDirty` are called (`engine/scheduler/index.ts:374`; `engine/spatial/grid-tick.ts:508`). The cache is bumped but never read.
- `globalRollupCache` is process-wide (`rollup-cache.ts:159`). Its keys contain `fieldId`, `zoneId`, `layer`, and a global version, but **not seed or run identity** (`:94-102`). If the read path is wired as-is, two concurrent realism attempts with the same field IDs can observe each other's cached means once their version counters coincide.
- `rollupCacheStats` is included in per-session operator telemetry (`runner/dispatcher.ts:535`), so in a concurrent season the stats are process-global rather than session-specific.
- `pool.ts` advertises a "persistent worker pool" but only implements `nightCloseSync` and `nightCloseShardedInline`; threaded fan-out lives in `scripts/bench/parallel-workers.ts` (outside `src`). The canonical tick never uses the sharded path.
- `lastGridTickStats` is a module-global (`engine/spatial/grid-tick.ts:148-156`) overwritten by every session.

### Why it matters

The codebase pays the complexity of a cache and sharding primitives without receiving their performance benefit. If the cache is wired without fixing the key, it can introduce nondeterminism across concurrent runs — the worst outcome for a benchmark.

### Recommended wiring

1. Make the rollup cache run-scoped:

```ts
interface SessionGridCache {
  readonly rollup: RollupCache;
}

// createSession: gridCache: createRollupCache()
// pass it into agronomy/scheduler readers; never use globalRollupCache for scored runs.
```

2. Include `seed` and field identity in every key:

```ts
function zoneKeyFor(seed: string, fieldId: string, zoneId: string, layer: LayerName, version: number): string {
  return `${seed}|${fieldId}|${zoneId}|${layer}|v${version}`;
}
```

3. Wire reads in zone observation, soil tests, and scouting:

```ts
const mean = cachedZoneMean(
  session.gridCache.rollup,
  entry.field,
  'moistureMm',
  zoneId,
  zone.strips,
);
```

4. Make diagnostics per-world/per-session: `lastGridTickStats(world?: GridWorld)` or return stats from `applyGridTickToState` rather than storing a module global.

5. Use `nightCloseShardedInline` only in the benchmark harness with a parity gate against `nightCloseSync`; keep the canonical tick single-threaded until the worker path is proven bit-identical across field counts, worker counts, and dtypes.

### Acceptance test

Run two realism sessions concurrently with the same field IDs and different seeds; assert their zone means and state hashes match isolated runs, and that per-session cache stats are independent.

---

## PF-05 — Persistence does more work per phase than the scoring path requires

**Severity: Medium**

### Evidence

- `openRunStore` sets `PRAGMA journal_mode = WAL` and `PRAGMA synchronous = FULL` (`persistence/run-store.ts:374-377`). Every phase commit runs a transaction and may fsync WAL frames. For a 365-day season with 4 phases/day and many attempts, this is a large fixed cost.
- `commitPhase` appends a day log, conditionally writes a full state snapshot, appends transcript entries, and prunes (`:541-554`). In `snapshotMode: 'nightly'`, the state JSON is written once per day, but day logs and transcript rows are still per phase.
- Every repository method prepares and finalizes its own statements. Examples: `createRun` (`:395-411`), `listRunIds` (`:414-425`), `readRun` (`:427-460`), `scoreRunAtStop` (`:462-515`), `commitPhase` (`:541-554`), `recordProviderTurn` (`:714-743`). There is no prepared-statement cache in the store closure.
- `writeSnapshotImpl` calls `persistLedgerAndEvents`, which slices the posting and event arrays (`:1070`, `:1087`) and prepares four statements per snapshot (`:1057-1068`).
- `day_log` has no index on `run_id`; `listDayLogs` orders by primary key but filters by run id (`:842-864`). Replay/timeline scan grows with all runs in a shared database (each run has its own DB today, but archives/imported DBs may not).
- `readSnapshotStates`/`listSnapshots` accept `limit = -1` by default (`:610-643`), so replay loads every snapshot state into memory. For a 3,650-day nightly run that is 3,651 full state JSON parses.

### Recommended changes

```ts
// Prepare once per store and reuse; finalize on close.
const statements = {
  insertMeta: db.prepare('INSERT INTO run_meta (...) VALUES (...)'),
  insertSnapshot: db.prepare('INSERT INTO state_snapshot (...) VALUES (...)'),
  insertDayLog: db.prepare('INSERT INTO day_log (...) VALUES (...)'),
  // ...
};
```

```ts
// commitPhase: batch day log + transcript + snapshot in one transaction (already),
// and use the cached statements. Avoid separate prune statements unless a row was inserted.
```

Additional options:

- Add `PRAGMA busy_timeout = 5000` for concurrent readers/writers.
- Consider `synchronous = NORMAL` for scored runs with WAL, or make it configurable (`benchmark` vs `forensic` durability). Keep `FULL` as the default if evidence durability is non-negotiable; document the trade-off and measure it.
- Add `CREATE INDEX idx_day_log_run ON day_log(run_id, id)` in a migration.
- Stream/paginate replay output; do not load all snapshot states just to print metadata.
- Cache the opening state and current score reference in the store closure rather than re-reading full JSON.

### Measurement to add

Record `persistenceMs` per phase in the attempt metrics. Without it, a slow disk or fsync policy can look like model latency or engine cost.

---

## PF-06 — Archive creation materializes the whole run in memory

**Severity: Medium**

### Evidence

`exportRunBundle` comments say values are "lazy BunFile blobs" so `Bun.Archive.write` streams them (`persistence/archive.ts:255-261`). The implementation in `collectBundleFiles` does the opposite:

```ts
// persistence/archive.ts:437
files[relative(root, full).split(sep).join('/')] = await readFile(full);
```

Every file, including `run.sqlite`, is read into a `Uint8Array` and held in a single object before the archive is written. Archive limits allow up to 2 GiB per entry and 8 GiB total (`:49-55`), so a valid bundle can exhaust memory.

`verifyBundledFiles` similarly reads each file fully into a `Uint8Array` to hash it (`:479-481`). `readBoundedBundle` reads the entire compressed bundle into memory (`:355-370`) because `Bun.Archive` currently needs bytes.

### Recommended changes

- Pass `BunFile`/`Blob` values to `Bun.Archive.write` as the comment claims, if the API accepts them; otherwise stream into the archive writer incrementally.
- Hash with a streaming loop (the existing `hashFile` already does this at `:68-75`) for verification; do not call `arrayBuffer()` on each file.
- Bound `maxBundleBytes` default to a smaller, documented value (e.g. 256 MiB) for normal runs and raise it explicitly for full realism archives.
- Consider compressing the SQLite DB separately and writing per-entry hashes into the manifest instead of a single in-memory object.

### Acceptance test

Export a run with a 1 GiB `run.sqlite` under a 512 MiB process heap limit; assert it succeeds without OOM and that the root hash matches `verifyRunBundle`.

---

## PF-07 — Long sweeps are fully sequential

**Severity: Medium**

### Evidence

- `runDriverEvaluation` loops seeds then drivers with `await` (`runner/lifecycle-drivers.ts:483-501`). Default 200 seeds × 5 drivers × 365 days = 365,000 simulated days, sequential.
- `runNightlyHarness` runs each driver twice per seed (`validity/nightly-harness.ts:303-317`) for determinism, also sequential.
- `runCalibrationSweep` (`validity/calibration.ts:159-224`) and baseline code similarly await driver runs one at a time.
- The season orchestrator has a worker pool, but driver/calibration sweeps do not reuse it.

### Why it matters

Long-horizon regression and calibration runs can take hours, discouraging frequent local checks. The engine is deterministic and each driver run owns its session/catalog; these are embarrassingly parallel up to CPU/memory limits.

### Recommended change

Extract the season's bounded worker pattern into a generic `mapConcurrent` helper and use it for independent seeds/drivers:

```ts
export async function mapConcurrent<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = next++;
      const item = items[index];
      if (item === undefined) return;
      results[index] = await fn(item);
    }
  });
  await Promise.all(workers);
  return results;
}
```

Key constraints:

- Do not parallelize ticks within one run; the grid world, global caches, and session state are not thread-safe.
- Parallelize independent runs only, each with its own `createRun`/`createSession`/grid world.
- Keep result ordering deterministic by writing into the indexed array, not completion order.
- For `runDriverEvaluation`, consider a `maxParallel` option and a memory budget; grid/realism runs may use significant RAM per session.

### Acceptance test

Run 8 seeds in parallel and sequentially; assert identical result hashes and a wall-clock speedup within the configured CPU count.

---

## PF-08 — Provider concurrency lacks rate limiting and shared backoff

**Severity: Medium**

### Evidence

`orchestrateSeason` supports a global `maxParallelRuns` and a per-provider cap (`season/orchestration.ts:352-388`), which is good. It does not implement:

- token/token-per-minute rate limiting,
- a shared retry budget,
- jittered exponential backoff,
- coordination across attempts hitting the same provider.

`runProviderDay` retries per attempt with `maxProviderRetries` and `providerRetryDelayMs` (`providers/session.ts:849-853`, `:1021-1035`). The CLI sets `providerRetryDelayMs: 0` whenever retries are enabled (`season/cli.ts:174-179`), and `Math.round(retryDelayMs * 2 ** attempt)` produces 0 delay for the default. Multiple attempts retrying simultaneously can stampede a rate-limited provider.

`listModels`/`preflight` have no timeout or abort signal (see BI-09), so a hung discovery call is not bounded by the provider request timeout.

### Recommended change

Create one provider-level scheduler per `(provider, model)` with:

```ts
interface ProviderScheduler {
  acquire(signal?: AbortSignal): Promise<Release>;
  recordRetryAfter(ms: number): void;
  readonly metrics: { requests: number; retries: number; rateLimited: number };
}
```

- Token-bucket or sliding-window limiter configured per provider.
- Retry delay = `max(baseDelay * 2^attempt, retryAfterMs) * jitter(0.5..1.5)` with a cap.
- Shared `Retry-After` gate: when a 429 arrives, pause new requests for that provider/model until the advertised time.
- Pass the attempt `AbortSignal` through preflight/listModels and provider scheduling.
- Record retry waits in attempt metrics separately from provider latency.

### Acceptance test

Simulate 20 concurrent requests with a mock provider that returns 429 with `Retry-After: 1`; assert total requests, max in-flight, and that no request starts before the gate expires.

---

## PF-09 — Transcript retention hides long-run telemetry

**Severity: Medium**

### Evidence

- `MAX_TRANSCRIPT_ENTRIES = 5_000` (`runner/limits.ts:17-18`).
- `commitSessionPhase` truncates the in-memory transcript tail after each commit (`runner/dispatcher.ts:565-572`).
- `sessionOperatorTelemetry` computes `toolCallCounts` and `errorCodeCounts` by iterating `session.transcript` (`:508-537`). After truncation, counts cover only the retained tail.
- Provider-turn retention is also 5,000 rows (`persistence/run-store.ts:54`, `:733-742`), deleting the oldest evidence.
- A year can exceed 5,000 entries: maximum rounds/day is 16 (`engine/clock.ts:19-57`), so a 365-day run can reach ~5,840 entries even before retries.

### Why it matters

The final manifest's `operatorTelemetry` can undercount tool calls and errors for exactly the long runs the benchmark cares about, while the persisted transcript table may still contain all rows. The two evidence sources disagree.

### Recommended change

- Maintain monotonic counters in `ToolSession` (`toolCallCounts`, `errorCodeCounts`) and update them in `recordTranscriptEntry`; do not derive final telemetry from a truncated array.
- Separate "in-memory prompt tail" from "archived transcript". Keep the 5,000-entry prompt tail for performance, but persist all entries and compute metrics from counters or the store.
- Make provider-turn retention configurable and record the policy in the manifest. If a publication run must retain all turns, do not prune; use archive compression.
- Add `transcriptEntriesDropped` to telemetry so the report can disclose the gap.

### Acceptance test

Run a synthetic day with 6,000 transcript entries; assert `operatorTelemetry.transcriptLength` is 5,000, `toolCallCounts` totals 6,000, and the persisted transcript has 6,000 rows.

---

## PF-10 — Smaller allocation and hot-path notes

**Severity: Low**

| Issue | Location | Recommendation |
|---|---|---|
| `new TextEncoder()` per oversized payload | `runner/dispatcher-transcript.ts:96`, `runner/dispatcher.ts:1084` | Hoist a shared `const UTF8 = new TextEncoder()` (already done in `core/canonical.ts` and `core/rng.ts`). |
| `structuredClone` for dry-run state **and** args | `tools/dry-run.ts:32-34` | Acceptable for an interactive preview, but bound/deny dry runs on very large realism states; record preview cost. |
| `canonicalHash` per field/alert for observability noise | `runner/observability.ts:59-63` | Use the existing `observability` RNG stream or cache per `(tick, fieldId, level)`; SHA-256 per field per prompt is avoidable. |
| Full prompt JSON stringify per round | `providers/session.ts:387-408` | Reuse the per-state observation cache and serialize only changed sections when possible. |
| `Date.now()` for latency in adapters | `providers/openrouter.ts:98`, `:147`; `providers/ollama.ts:69`, `:123` | Use `performance.now()` for durations; keep `Date.now()` for wall-clock timestamps. |
| `statements prepared` inside loops | `persistence/run-store.ts` many methods | Prepare once per store; reuse until `close()`. |
| `new Date().toISOString()` per transcript row | `persistence/run-store.ts:1237-1245` | Compute one `createdAt` per batch, as `recordProviderTurns` already does (`:750`). |

---

## Recommended benchmark performance contract

Add an explicit performance contract to the attempt manifest and report:

| Phase | What to measure | Why |
|---|---|---|
| `promptBuildMs` | observation + prompt construction | Detects context budget and cache regressions |
| `providerLatencyMs` | adapter-reported call time | Separates network/model time |
| `toolExecutionMs` | sum of tool handler time | Detects expensive engine/tool paths |
| `engineTickMs` | sum of `endPhase` ticks | Detects physics scaling |
| `persistenceMs` | sum of `commitPhase`/snapshot time | Detects disk/fsync bias |
| `wallClockMs` | monotonic attempt duration | The only end-to-end number comparable across providers |
| `peakRssBytes`/`heapDeltaBytes` | optional, sampled at day boundaries | Detects grid/session leaks |

Report medians and p95 across attempts, not just a single run. Use the same `performance.now()` clock for all durations and never mix it with `Date.now()` deltas.

---

## Concurrency safety checklist

- [ ] Every mutable cache has a run/session identity or is immutable.
- [ ] Every `structuredClone` target is a plain data structure; classes are reconstructed explicitly.
- [ ] No module-global statistic is reported as a per-session metric without a note.
- [ ] Parallel work is across independent runs, never within one deterministic tick.
- [ ] Provider retries are rate-limited/coalesced across attempts.
- [ ] Abort signals propagate through provider calls, preflight, sleeps, and archive writes.
- [ ] Persistence work is measured separately from provider and engine work.
- [ ] Long-run tests assert bounded heap growth and constant per-call scan cost.
