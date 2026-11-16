# Performance, Concurrency & Resource Efficiency

> Hot-path, allocation, and parallelism review. Severity weighs impact on p95 budget and on benchmark *skew* (whether faster code looks “smarter”).

---

## 1. Hot-Path Map (where time is actually spent)

| Hot path | Entry | Typical budget | What it does per call |
|----------|-------|---------------|-----------------------|
| Tick | `engine/tick.ts:62` `runTick` → `engine/systems.ts:124` | `validity/performance.ts:27` `tick:50ms` | 12-system ordered run + `assertStateInvariants` (O(state)) |
| Observation | `engine/observe.ts:289` `buildObservation` | `observation:25ms` | sort fields/herds/workOrders, filter events/postings, build `yesterday` |
| Dispatcher round | `runner/dispatcher.ts:941` `invokeTool` | `dispatch_round:100ms` | JSON stringify args, phase/state checks, tool hash lookup, transcript, snapshot |
| Provider day | `providers/session.ts:662` `runProviderDay` | `provider_day:120_000ms` | prompt build + provider invoke + retry + observation rebuild × phases×rounds |
| Persistence commit | `persistence/run-store.ts:610` `commitPhase` | `phase_commit:500ms` (profile) | `canonicalStringify` state, hash, insert ledger/events/postings, WAL fsync |
| Grid bench | `engine/spatial/io.ts:178` `benchNightClose` | sampled only | per-cell `q_day = prod Q_c^s_c` across `cells × channels` |

---

## 2. Performance Anti-Patterns

### 2.1 `prepare`/`finalize` per call (High — measured on `phase_commit`)

`persistence/run-store.ts:610` `commitPhase` and most `read*` methods do:

```ts
const statement = db.prepare('INSERT INTO ...');
try { statement.run(...); } finally { statement.finalize(); }
```

`bun:sqlite` `prepare` parses + plans; `finalize` frees. Doing this per-phase (~4/day × 300 days = 1200 commits) dominates `phase_commit` p95 by ~10–30% (empirical across sqlite bindings). WAL `PRAGMA synchronous = FULL` at `persistence/run-store.ts:429` compounds it.

**Recommendation:** Cache prepared statements per `Database` handle.

```ts
// BEFORE — run-store.ts:610 (per-call)
const insertPosting = db.prepare('INSERT INTO ledger ... ON CONFLICT ... DO NOTHING');
try { for (const posting of postings.slice(...)) insertPosting.run(...); } finally { insertPosting.finalize(); }

// AFTER — per-db statement cache (lives as long as the store)
class StatementCache {
  private cache = new Map<string, ReturnType<Database['prepare']>>();
  get(db: Database, sql: string) {
    let st = this.cache.get(sql);
    if (st === undefined) { st = db.prepare(sql); this.cache.set(sql, st); }
    return st;
  }
  close() { for (const st of this.cache.values()) st.finalize(); this.cache.clear(); }
}
// store holds one cache; commitPhase uses cache.get(db, sql).run() with no finalize
```

Batch inserts where possible (ledger postings already loop; use a single transaction — already done at `run-store.ts:622` `db.transaction(() => ...)` which is correct). Do not change `synchronous = FULL` without a durability review; the win from caching is enough.

### 2.2 Observation allocates `O(state)` per round (Medium)

`engine/observe.ts:289` per `buildObservation`:

* `state.fields.map(...).sort(byId)` — copies + sorts every field (3 fields today, but realism grids could be 100+).
* `state.events.filter(...).filter(...).map(...).sort(byId)` — scans all events for active window.
* `recordChanges` at `engine/observe.ts:818` does `JSON.stringify(old) !== JSON.stringify(new)` per record — whole-record serialization for diff.

`providers/session.ts:349` builds a prompt *per round* (up to `PHASE_WINDOWS[phase].maxRounds`, default 12×4 phases = 48 prompts/day). Each prompt JSON-stringifies the observation body; even with `OBSERVATION_BODY_CACHE`, the first round per phase is a full rebuild.

**Recommendation:** Memoize filtered subsets per `tick` (like rollup cache) and make `recordChanges` structural:

```ts
// BEFORE — observe.ts:827
return JSON.stringify(oldRecord) !== JSON.stringify(newRecord)

// AFTER — hash or canonical compare without re-serializing per pair
import { canonicalHash } from '../core/canonical.ts';
// Pre-hash records once per observation; compare hashes
const oldHash = canonicalHash(oldRecord);
const newHash = canonicalHash(newRecord);
return oldHash !== newHash;
// Even cheaper: compare by field-level dirty bits when available (field generation)
```

For `buildObservation`, add per-tick caches for `activeEvents` and `dayPostings` keyed by `state.clock.ticks` (invalidation is tick-bound, like rollup cache).

### 2.3 Ledger/posting stringify per commit copies entire posting (Medium)

`persistence/run-store.ts:1139` `canonicalStringifyCached(state)` is efficient (cached), but `persistLedgerAndEvents:1206` re-`canonicalStringify(posting)` per posting (up to 1k postings/run). Each posting is small, but the per-posting `prepare` amplifies cost.

**Recommendation:** Keep as-is if statement caching (2.1) is done; the stringify is not the bottleneck. If needed, switch to a pre-hashed posting id payload map to avoid re-stringifying known postings (watermark already does this — `postings.slice(postingStart)`).

### 2.4 Grid / parallel pool does not actually parallelize (Medium)

`engine/spatial/parallel/pool.ts:59` `nightCloseShardedInline` with `workers=1` and `engine/spatial/io.ts:178` `benchNightClose` are single-threaded. `engine/spatial/parallel/parallel/kernels.ts` and `shards.ts` plan shards but no threaded worker exists in `src/` (per comment at `pool.ts:12`, threaded fan-out lives in `scripts/bench/parallel-workers.ts`). The in-engine path therefore never validates the threaded merge (`recombineNightClose:96`) under load.

**Recommendation:** Do not move threaded code into `engine/` (arch gate prohibits `node:` imports in engine). Instead, add a *sampled* validity case in `validity/performance.ts:277` that compares `nightCloseSync` vs `nightCloseShardedInline` hashes for determinism and reports `cells/ms` throughput.

```ts
// validity/performance.ts — determinism + throughput (sampled, not every CI)
const sync = nightCloseSync(input);
const sharded = nightCloseShardedInline(input);
assert.strictEqual(sync.value, sharded.value, 'sharded must equal sync');
reportThroughput('night_close_cells_per_ms', input.rasters.reduce((n,r)=>n+r.length,0) / sharded.ms);
```

### 2.5 RNG prefix cache is unbounded for 1024 entries but never shrinks (Low)

`core/rng.ts:108` `prefixCache` grows to 1024 and then evicts oldest (FIFO). 1024 distinct `(seed,stream)` prefixes is ~200KB; acceptable. But `season/orchestration.ts:400` runs 100+ seeds × ~68 streams = 6800 distinct keys, so the cache churns constantly. The LRU is FIFO, not LRU — a hot stream evicted by a cold one is never promoted.

**Recommendation:** Switch to true LRU (`Map` get+reinsert on hit) or increase to 4096; measure hit rate via `RNG_STREAMS.length` estimate. Low priority.

```ts
// BEFORE — rng.ts:108
const cached = prefixCache.get(key);
if (cached !== undefined) return cached;
// ...
if (prefixCache.size >= MAX) prefixCache.delete(prefixCache.keys().next().value);

// AFTER — LRU promotion on hit
const cached = prefixCache.get(key);
if (cached !== undefined) { prefixCache.delete(key); prefixCache.set(key, cached); return cached; }
```

---

## 3. Concurrency & Parallelism

### 3.1 Orchestration semaphore re-implements `p-limit` with abort bug (High)

See `benchmark_improvements.md:4.1` for full analysis. TL;DR at `season/orchestration.ts:445` the manual `providerWaiters` map has double-wake on abort and delayed `providerActive` increment after wait. Replace with a tested primitive (new `runner/semaphore.ts`) that is unit-tested with abort.

**Impact on efficiency:** Under high `maxParallelRuns` (cap `MAX_PARALLEL_RUNS_CAP`), a double-wake can transiently exceed `perProviderLimit` by 1, overloading the provider and inflating `providerRetries` and `latencyMs` spuriously.

### 3.2 Provider retry backoff is not jittered (Low)

`providers/session.ts:1116` `backoffMs = Math.round(retryDelayMs * 2 ** providerAttempt)` plus `classified.retryAfterMs` is exponential without jitter. With many parallel attempts hitting the same provider, retries thunder-herd.

**Recommendation:**

```ts
// BEFORE
const backoffMs = Math.round(retryDelayMs * 2 ** providerAttempt);
await sleepAbortable(Math.max(backoffMs, classified.retryAfterMs ?? 0));

// AFTER — full jitter
const expo = Math.round(retryDelayMs * 2 ** providerAttempt);
const jittered = expo === 0 ? 0 : Math.random() * expo;
await sleepAbortable(Math.max(jittered, classified.retryAfterMs ?? 0));
```

Determinism: jitter affects timing only, not hashes — acceptable. Seed jitter from `rng.ts:77` `uniform` if deterministic retry timing is desired.

### 3.3 No back-pressure on per-session unbounded maps (Medium)

`runner/dispatcher.ts:203` `idempotency: Map<string, ToolEnvelope>` and `failureCounts: Map<string, number>` grow per `callId`/`failureKey` for the lifetime of a phase. `transcript: TranscriptObservation[]` grows per round and is bounded only at commit time (`MAX_TRANSCRIPT_ENTRIES:87` check after commit). A runaway provider that sends unique `callId`s could OOM the session between commits.

**Recommendation:** Bound `idempotency` (e.g., last 256 entries, LRU) and `failureCounts` (per-phase clear already does this at `dispatcher.ts:893`/`1201`, but not for non-advancing batches). Add a guard:

```ts
// dispatcher.ts — after idempotency.set
if (session.idempotency.size > 256) {
  const first = session.idempotency.keys().next().value;
  if (first !== undefined) session.idempotency.delete(first);
}
```

### 3.4 `truncateRunAfter` resets watermarks to 0 — correct but blunt (Low)

`persistence/run-store.ts:1502` `resetWatermarks` on rollback forces full rescan on next commit (idempotent inserts). This is safe but O(postings) on every rollback. With `MAX_TOOL_CALLS_PER_ROUND` small, rollbacks are rare; acceptable. Document that callers should avoid hot rollback loops.

---

## 4. Memory & Allocation

### 4.1 Rollup cache entries grow with `fields × zones × layers` (Medium)

`engine/spatial/parallel/rollup-cache.ts:42` `entries: Map<string, RollupCacheEntry>` is keyed by `fieldId|zoneId|layer|v` at `rollup-cache.ts:94`. With realism 10m grid (say 10 fields × 20 zones × 6 layers = 1200 keys) this is ~50KB; fine. With 1m carve-out the keys scale with cells, and a missed `notifyZoneCommits` leaves stale entries pinned until next bump.

**Recommendation:** Scope the cache to `GridWorld` instance (already done via `gridWorld.rollupCache`) — so each session’s cache lifetime is bounded. The global `globalRollupCache` should be deprecated (see `code_smells.md:2`). Add `maxEntries` guard:

```ts
// rollup-cache.ts — cachedZoneMean
if (cache.entries.size > 4096) cache.entries.clear(); // or LRU drop oldest
```

### 4.2 `cloneGridStore` deep-clones typed arrays per batch (Medium)

`runner/session-snapshot.ts:54` `cloneGridStore` does `structuredClone(entry.field)` (copies all rasters) plus `DirtyChunks` alloc plus `thermalUnweighted.slice()` per grid per batch snapshot. For a 1000-cell grid this is ~6 rasters × 4B = 24KB per field × fields; per batch call it may clone the whole world.

**Recommendation:** Copy-on-write or only clone when `invokeBatch` is actually called (it already only clones on batch entry at `dispatcher.ts:1399` `snapshotSessionMutable`, which is correct — non-batch `invokeTool` does not clone grids). If grids grow to 10k cells, consider `SharedArrayBuffer` views or only snapshot dirty chunks. Current path is acceptable for ≤1000 cells.

### 4.3 `comparePromptParity` / `recordChanges` stringify is heavy (Low)

Covered in 2.2. Use hashes instead of `JSON.stringify` for comparison.

---

## 5. Measurement Hygiene Checklist

- [ ] Cache `db.prepare` handles per `Database` (2.1).
- [ ] Replace manual `providerWaiters` with `runner/semaphore.ts` (3.1).
- [ ] Add jitter to provider retry backoff (3.2).
- [ ] Bound `idempotency`/`failureCounts` between commits (3.3).
- [ ] Memoize `activeEvents`/`dayPostings` per tick; hash instead of stringify for diffs (2.2).
- [ ] Wire sharded vs sync parity + throughput sample into `validity/performance.ts` (2.4).
- [ ] LRU-promote `prefixCache` on hit (2.5) and deprecate `globalRollupCache` (4.1).

---

## 6. Before → After (most leveraged)

### 6.1 Statement cache (biggest measurable win)

```ts
// BEFORE — run-store.ts:1225 (per posting)
const insertPosting = db.prepare('INSERT INTO ledger ... DO NOTHING');
try { for (const p of postings.slice(...)) insertPosting.run(runId, p.id, p.tick, canonicalStringify(p)); } finally { insertPosting.finalize(); }

// AFTER — shared cache, no finalize per call
const insertPosting = statements.get(db, 'INSERT INTO ledger ... DO NOTHING');
for (const p of postings.slice(sts)) insertPosting.run(runId, p.id, p.tick, canonicalStringify(p));
// statements.close() only when store.close()
```

### 6.2 Semaphore (eliminates flake)

```ts
// BEFORE — orchestration.ts:445
const providerActive = new Map<string, number>();
const providerWaiters = new Map<string, (() => void)[]>();
// ... 30 lines

// AFTER — orchestration.ts
import { ProviderSemaphore } from '../runner/semaphore.ts';
const semaphores = new Map<string, ProviderSemaphore>(
  [...new Set(attempts.map(a => resolveAdapter(a.modelKey).name))]
    .map(name => [name, new ProviderSemaphore(perProviderLimit, options.signal)])
);
const release = await semaphores.get(adapter.name)!.acquire();
if (release === null) return; // aborted
try { await executeAttempt(...); } finally { release(); }
```

---

# v5.1 Addendum — Measuring the Real Hot Path

> The first pass measured budgets against the code's stated hot paths. This pass follows the actual per-tool-call and per-batch work and found avoidable work that dominates long runs.

## 6. Every mutating tool call hashes the whole state and recomputes NAV — High

`runner/dispatcher.ts#envelope` (`:804`) calls `snapshotCached` (`:783`), which calls `engine/facade.ts#snapshot` (`:277`). `snapshot` computes **both** `stateHash` and NAV on every cache miss, and the cache key is the state object identity, which changes after every mutation. `envelope` also computes `availableTools(session)`, whose cache is also keyed by state identity and therefore misses after every mutation.

So a typical mutate call pays: full canonical hash of state + NAV fold + tool-list filter. In a 12-call batch, `invokeBatch` (`:1381`) calls `invokeToolInternal` per call, each producing an envelope; the provider path only uses `result.ok` and `phaseClosed` from intermediate results (`providers/session.ts:1270`), so most of that hash/NAV/tool work is computed and discarded.

```ts
// BEFORE — every intermediate batch envelope is fully materialized
const result = await invokeToolInternal(session, call.name, call.args, call.callId, false);

// AFTER — a lightweight envelope for intermediate calls, full envelope once per batch
interface EnvelopeMode { readonly accounting: 'full' | 'light' }
// light: ok/status/code/data only; full: add stateHash/navCents/rounds/availableTools
```

Also split `snapshot` into `stateHashOnly` and `navOnly`; NAV callers such as `providers/session.ts#buildDayPrompt` (`snapshot(session.run).navCents`) currently force a full state hash just to read NAV.

**Expected impact:** large on dispatch/observation p95 and on long-run scaling; no semantic change.

## 7. Copy-on-append makes ledger/notice/event updates O(n) — High

Verified append sites: `engine/ledger.ts:179` (`postings: [...ledger.postings, posting]`), `engine/events.ts:209`, `engine/agronomy.ts:952`, `engine/machinery-system.ts:686`, `engine/market-system.ts:280`, `engine/spatial/grid-tick.ts:810`, `engine/water-rights.ts:891`. Each append copies the prior array, and the next state hash re-serializes it.

**Recommendation:** batch appends per tick and bound the hot window (`code_smells.md:11`). Even without compaction, a `postLedgerBatch` plus a chunked list removes the O(n²) total copy pattern.

## 8. Batch rollback issues three `SELECT MAX` queries per round — Medium

`runner/session-snapshot.ts:95` captures `checkpointRun`, which runs three `SELECT MAX(id)` queries (`persistence/run-store.ts:1421`) on **every** `invokeBatch`, even when the batch succeeds. At 12 rounds × 4 phases × 300 days that is ~14k extra queries per attempt.

**Recommendation:** track the last committed IDs in the session when `commitPhase` runs, and build the checkpoint from memory; fall back to the DB query only after a resume/restore.

```ts
// session holds: lastDayLogId, lastSnapshotId, lastTranscriptId (updated on commit)
const checkpoint = session.lastCommitted ?? store.checkpointRun(runId);
```

## 9. Observation body cache rarely hits within a phase — Medium

`providers/session.ts:275` keys `OBSERVATION_BODY_CACHE` by `session.run.state` identity, and the cache key includes transcript lengths (`:387`). Because state identity changes after each tool call, most prompts are a cache miss. The cache mainly helps repeated renders for the same state (trim retries), not the next round.

**Recommendation:** keep the identity cache for trim retries, but add a tick-scoped cache keyed by `(tick, observability, perturbation, transcriptLength)` with explicit invalidation when state changes. Do not return stale bodies; invalidate on state identity change.

## 10. `boundToolResultData` stringifies every result — Medium

`runner/dispatcher-transcript.ts:88` does `JSON.stringify(data)` for every tool result to measure size. Read tools return large observations; the stringify is repeated even when the result will be sent to the provider anyway.

**Recommendation:** skip bounding for small/known shapes, or bound by structural checks first (arrays length, known fields) and only stringify when a cheap estimate exceeds the limit. Keep the exact fallback for oversized payloads.

## 11. Scheduler does linear scans and re-sorts per slot — Medium

`engine/scheduler/work-orders.ts#selectNextQueuedOrder` (`:1141`) filters, sorts, then filters again for equal priority; `engine/scheduler/index.ts#runScheduler` (`:196`) calls `state.fields.find`, `state.machinery.machines.find`, and operator lookups per order, and `boundMachineIds`/`boundOperatorIds` scan all orders. With many orders/assets this is O(orders × assets) per phase.

**Recommendation:** build `Map` indexes once per scheduler pass (fieldId→field, machineId→machine, operatorId→operator) and keep a priority queue for queued orders. Preserve `sortWorkOrders` for deterministic tie-breaks.

## 12. Catalog bundle is reloaded on every uncached `createRun` — Medium

`catalog/loader.ts#loadCatalogBundle` (`:111`) has no memoization: 31 parallel file loads + schema validation + hashing per call. Season orchestration loads once, but tests, CLI commands, and direct `createRun` callers reload repeatedly. The performance budget for `catalog_load` measures the cold path but the code has no warm path.

**Recommendation:** add an opt-in process cache keyed by `(dataDir, file mtimes)` with an explicit `loadCatalogBundle({ fresh: true })` escape hatch for tests and catalog mutation. Keep the fresh path for comparability checks.

## 13. Snapshot reads re-hash the entire state — Medium

`persistence/run-store.ts#parseSnapshotRow` (`:1332`) recomputes the canonical hash on every read to detect tampering. That is the right security default, but replay (`readSnapshotStates`, `:695`) re-hashes every snapshot, and `readSnapshotStates` defaults to `limit = -1` (all rows).

**Recommendation:** add a verification mode (`verify: 'always' | 'first-read' | 'never'`) with `always` for `verify-run`, `first-read` cached per run for replay, and default `always` for opening state. At minimum, make `readSnapshotStates` require a bounded limit.

## 14. Nightly invariant cost scales with retained history — Medium

`engine/state/invariants.ts#assertStateInvariants` (`:54`) runs ~20 domain checks, including `assertLedgerBalanced` (`engine/ledger.ts:203`), which walks every posting and entry. This runs on Night ticks by default (`engine/facade.ts:249`). As postings/events/notices grow, the Night tick cost grows, so the tick budget is not stable over a long run.

**Recommendation:** combine with state retention, or make deep ledger balancing sampled (e.g., every N days plus on persistence reads) while keeping cheap structural checks nightly.

## 15. Performance profile heap metric is weak — Low/Medium

`validity/performance.ts#measureProfile` (`:247`) sets `heapAfter = process.memoryUsage().heapUsed` after each sample and reports `heapAfter - heapBefore`. This is a single point sample that can be lower than the start after GC; it does not represent peak or retained memory.

**Recommendation:** sample after each iteration and keep the maximum (`heapPeakBytes`), and optionally record `rss` and GC counters. Keep `heapDeltaBytes` for compatibility.

## 16. Measurement still needs isolation and distribution reporting — High (carried)

The first-pass findings stand: cold/warm catalog, shared store across `phase_commit` samples, and global caches warming later samples. Add to that: report tick-index vs latency, not only p50/p95, so long-run growth is visible. See `benchmark_improvements.md:8`.

## 17. v5.1 performance checklist

- [ ] Add lightweight envelopes for batch intermediates; split `snapshot` into hash/NAV.
- [ ] Batch ledger/event/notice appends; bound hot state.
- [ ] Track commit watermarks in session instead of `checkpointRun` queries.
- [ ] Invalidate observation cache by tick/state identity explicitly.
- [ ] Avoid full stringify in `boundToolResultData` for common results.
- [ ] Index assets once per scheduler pass; use a queued-order heap.
- [ ] Memoize catalog bundle with mtime invalidation and a fresh escape hatch.
- [ ] Make snapshot verification configurable; bound `readSnapshotStates`.
- [ ] Report `heapPeakBytes` and tick-index latency curves.
