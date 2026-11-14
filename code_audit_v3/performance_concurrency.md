# Performance, Concurrency & Resource Efficiency

This document examines hot paths, allocation behavior, persistence cost,
memory growth, and async/parallel execution. The benchmark's wall-clock
measurements are only meaningful if the harness itself does not dominate or
perturb the measured work.

## PF-01 — Full state snapshots every phase, with duplicate task/memory rows

**Severity: High (once phase persistence is wired)**

`commitPhase` writes a day-log row, a **full canonical state snapshot**, and
the transcript slice inside one transaction:

```ts
// persistence/run-store.ts:470-478
commitPhase(runId, day, phase, tick, payload, state, transcriptSlice) {
  db.transaction(() => {
    appendDayLogImpl(db, runId, day, phase, tick, payload);
    writeSnapshotImpl(db, runId, state);
    if (transcriptSlice !== undefined && transcriptSlice.length > 0) {
      appendTranscriptEntriesImpl(db, runId, transcriptSlice);
    }
  })();
}
```

`writeSnapshotImpl` serializes the entire state and writes it
(`run-store.ts:762-789`), then `persistTasksAndMemory` writes every work order
and the full memory object again into separate tables (`:909-944`). Those
rows are derived from the snapshot and duplicate data already present in
`state_json`.

A normal four-phase day therefore writes four full snapshots, four day logs,
four transcript slices, and four copies of work orders/memory. A 365-day run
writes roughly 1,460 full state blobs. As the state grows with ledger postings,
notices, inventory, and history, both write volume and canonical serialization
cost grow superlinearly over a run.

The database is opened with WAL and `synchronous = FULL`
(`run-store.ts:305-311`), so each phase commit also pays an fsync. This is
excellent for crash safety, but it makes full-state-per-phase very expensive
for long-horizon benchmarks.

**Before:**

```ts
db.transaction(() => {
  appendDayLogImpl(...);
  writeSnapshotImpl(db, runId, state); // full JSON + hash + tasks + memory
  appendTranscriptEntriesImpl(...);
})();
```

**After (checkpoint/delta model):**

```ts
// Keep an opening snapshot and periodic full checkpoints; store per-phase
// deltas or state hashes for the rest.
commitPhase(...) {
  db.transaction(() => {
    appendDayLogImpl(...);
    appendStateDeltaImpl(db, runId, tick, computeStateDelta(lastState, state));
    if (isCheckpoint(tick)) writeFullSnapshotImpl(db, runId, state);
  })();
}
```

If deltas are too large a change for the near term, at minimum:

1. store one snapshot per day (night close) rather than per phase;
2. stop writing `tasks`/`memory_snapshot` rows that duplicate `state_json`;
3. make `synchronous` configurable for benchmark throughput vs evidence
   durability, and record the chosen mode in provenance;
4. add a retention policy for old snapshots and day logs.

Whatever policy is chosen, make it explicit because it changes replay
granularity and comparability.

## PF-02 — Reflection eligibility serializes large state arrays on every tool call

**Severity: High (hot path)**

`recordReflectionActivity` is called after every non-memory tool call
(`runner/dispatcher.ts:1241-1248`). It compares multiple state collections
using `JSON.stringify`:

```ts
// runner/dispatcher.ts:336-389
function serializedValueChanged(left: unknown, right: unknown): boolean {
  return JSON.stringify(left ?? null) !== JSON.stringify(right ?? null);
}

function hasNonRoutinePosting(previous: FarmState, next: FarmState): boolean {
  const previousIds = new Set(previous.ledger.postings.map((posting) => posting.id));
  return next.ledger.postings.some(
    (posting) => !previousIds.has(posting.id) && !ROUTINE_POSTING_PREFIXES.some(...),
  );
}
```

Then it serializes `events`, `workOrders`, `finance.termLoans`,
`finance.mandatoryPaymentFailure`, `market.contracts`, `apiaryContracts`, and
obligations. On a read-only tool call, `previous === next` and no mutation
occurred, yet all of these comparisons still run.

The cost grows with run history: work orders, events, contracts, and postings
accumulate over a year. A single read can stringify several large arrays. With
up to 13 interactive rounds per day and hundreds of days, this becomes a
material share of dispatch time and a source of GC pressure.

**Before:**

```ts
recordReflectionActivity(session, previous, next, agentMutation);
```

**After:**

```ts
export function recordReflectionActivity(session, previous, next, agentMutation) {
  if (!agentMutation && previous === next) return; // read-only fast path
  if (session.reflectionEligible) return;          // already eligible

  // Cheap monotonic counters/epochs maintained by state mutations:
  if (next.mutationEpoch === previous.mutationEpoch) return;
  // ...
}
```

Add explicit monotonic counters or revision tags for the collections that
matter (events, work orders, contracts, postings, notices). Comparing a few
numbers is exact and far cheaper than serializing the whole collection.

## PF-03 — Envelope construction recomputes tool lists and state hashes

**Severity: Medium**

Every tool envelope includes `availableTools`, a state hash, and NAV
(`runner/dispatcher.ts:776-795`). `availableTools` calls the phase registry
filter and every tool's `available` closure (`:392-401`, `:1317-1322`). The
dispatcher also computes `snapshot` (canonical state hash + `scoreFarmRun`)
whenever the state object changes (`:755-773`, `:260-268`).

There is caching for `snapshot`, but:

- `availableTools` is recomputed at least twice per invocation (guard and
  envelope) and again for prompt construction;
- `snapshot` still performs a full canonical serialization and SHA-256 for
  every state change;
- `scoreFarmRun` computes holding and forced NAV for both opening and terminal
  bases (`engine/scoring.ts:312-347`), even when only one basis is needed.

**Before:**

```ts
function envelope(...) {
  const snap = snapshotCached(session);
  return { ..., availableTools: availableTools(session) };
}
```

**After:**

```ts
// Cache keyed by (state identity, phase, reflection flag).
const tools = session.toolViewCache?.state === session.run.state
  && session.toolViewCache.phase === phase
  ? session.toolViewCache.names
  : computeAvailableToolNames(session);

// Compute only the required NAV basis; expose both only when requested.
const snap = snapshotWithBasis(session, basis);
```

For long runs, consider a monotonic `stateVersion` and a hash cache keyed by
that version. The hash is still required for evidence, but it can be computed
once per committed phase rather than on every read envelope.

## PF-04 — Context discovery and catalog loading repeat per day/attempt

**Severity: High**

`runProviderDay` calls `discoverObservationChars` on entry
(`providers/session.ts:420-427`). That function may call
`adapter.listModels()` (`:229-242`). Because `runProviderDay` is invoked once
per day in `executeAttempt` (`season/orchestration.ts:365-366`), a 365-day
season can make hundreds of model-listing network requests per attempt, even
though model context does not change during a run.

Separately, each attempt calls `createRun({ seed })` without a catalog
(`season/orchestration.ts:334-339`). `createRun` then loads and validates the
entire catalog bundle (`engine/facade.ts:67-68`). A 200-attempt season can
load and validate catalogs 200 times.

Provider adapter construction is also per attempt: `resolveAdapter` is called
inside the worker (`season/orchestration.ts:225-230`), and
`createSeasonAdapter` constructs a new OpenRouter/Ollama client each time
(`season/cli.ts:193-216`). This discards connection pools and creates
connection churn.

**Before:**

```ts
for (let day = 0; day < days; day += 1) {
  const result = await runProviderDay(session, adapter, dayOptions);
  // runProviderDay re-discovers context every day
}
```

**After:**

```ts
const catalog = await loadCatalogBundle();         // once per season
const discovered = await discoverObservationChars(adapter, model); // once per attempt
const adapter = adaptersByModel.get(modelKey) ?? createAdapter(modelKey); // once per model

for (let day = 0; day < days; day += 1) {
  const result = await runProviderDay(session, adapter, {
    ...dayOptions,
    contextWindow: discovered, // reuse
  });
}
```

Cache by immutable identity (`adapter.name`, model ID, context classification)
and record the cached source in the manifest. Do not cache mutable provider
responses.

## PF-05 — Snapshot listing parses and re-hashes full states

**Severity: Medium**

`listSnapshots` selects `state_json` and calls `parseSnapshotRow`
(`persistence/run-store.ts:560-585`), which JSON-parses the entire state and
recomputes the canonical hash (`:953-967`) just to return `tick`, `clock`, and
`stateHash`. CLI replay calls `listSnapshots(runId)` without paging
(`cli/commands/replay.ts:91`).

For a long run, simply listing frames can read and re-hash hundreds of
megabytes, even though the caller only needs small metadata.

**After:**

```sql
-- Snapshot the clock at write time for cheap listing.
ALTER TABLE state_snapshot ADD COLUMN year_index INTEGER;
ALTER TABLE state_snapshot ADD COLUMN day INTEGER;
ALTER TABLE state_snapshot ADD COLUMN phase TEXT;

SELECT tick, year_index, day, phase, state_hash
FROM state_snapshot
WHERE run_id = ?
ORDER BY id
LIMIT ? OFFSET ?;
```

Keep full verification in `readSnapshotStates`/`readRun`, where the state is
actually needed. Add a `listSnapshotMetadata` method that never selects
`state_json`.

## PF-06 — Prompt construction serializes memory archive, notices, and tool schemas

**Severity: High in long runs**

`buildDayPrompt` builds a fresh prompt every round. It includes:

- the full observation JSON (`providers/session.ts:276-287`);
- the entire memory object, including its archive (`:312`);
- all of today's transcript entries (`:290-314`);
- all available tool names (`:306-308`).

The archive can hold up to 1,000 entries (`engine/memory.ts:43-48`), each with
strings up to 2,000 characters. The prompt budget compares its length to
`maxObservationChars` but does not count native tool schemas
(`providerToolsForSession`) or output tokens (`:317-325`). A provider with an
unknown context window gets a 12,000-character default (`:243-253`), which is
roughly 3,000 tokens before tool schemas.

This creates three problems: repeated serialization cost, context overflow
failures, and incorrect "budget" reporting. The failure policy is explicit
(`provider_failure`), but it can terminate otherwise valid runs.

**Before:**

```ts
const body = JSON.stringify(observation);
const prompt = [
  // ...
  `Memory: ${JSON.stringify(session.run.state.memory ?? ...)}`,
  `Today transcript: ${JSON.stringify(todayTranscript)}`,
  `Observation: ${body}`,
].join('\n');
```

**After:**

```ts
const promptMemory = {
  sections: session.run.state.memory?.sections ?? {},
  scratchpad: session.run.state.memory?.scratchpad ?? '',
  // archive is retrievable through memory tools; do not inline it
};
const sections = buildPromptSections(observation, promptMemory, transcript);
const budget = contextWindow
  - outputTokenReserve
  - estimateToolSchemaTokens(session, perturbation);
const fitted = fitPromptSections(sections, budget);
// record trimmed section names and estimated/actual token counts
```

Cache the serialized observation per (state identity, phase) and reuse it for
rounds that do not mutate state. Cap notices and transcript windows; paginate
the archive through a memory retrieval tool. Include `toolSchemaTokens` in the
window record so overflow evidence is accurate.

## PF-07 — Idempotency and transcript memory grow without bound

**Severity: Medium (High for multi-year runs)**

`ToolSession.idempotency` is a `Map<string, ToolEnvelope>` created once and
never cleared (`runner/dispatcher.ts:164`, `:242`). Every call with a `callId`
stores a full envelope, including `availableTools` (up to ~200 names),
`data` (which may include large observation/report objects), and a state hash.
Because `session` lives for the whole run, the map retains old envelopes and
the state objects referenced by their `data` for the entire benchmark.

`session.transcript` also grows for the whole run; `currentDayTranscript`
slices only for display but never frees old entries. For a 365-day run with 13
rounds/day, that is thousands of entries; multi-year runs multiply it.

**Before:**

```ts
session.idempotency.set(callId, final);
// never cleared; failureCounts/lockedCalls are cleared per phase, this is not
```

**After:**

```ts
// Idempotency is a per-round concern, not a run-lifetime cache.
const maxRounds = maxRoundsForPhase(phase);
if (session.roundsUsed === 0) {
  session.idempotency.clear();
}

// Or an LRU bounded by (phase, round, args hash):
session.idempotency.set(key, { envelope: final, phase, round });
```

Bound `callId` length at parse time and hash it in the key. For transcripts,
persist each day's entries and keep only a small in-memory tail needed for the
current day's prompt. This is both a memory fix and a data-retention fix.

## PF-08 — Archive export/import buffers entire runs in memory

**Severity: Medium**

`exportRunBundle` collects every file into a `Record<string, Uint8Array |
string>` and then creates the compressed archive in memory
(`persistence/archive.ts:112-155`). `verifyRunBundle` and `importRunBundle`
read the entire compressed bundle with `readFile` and materialize all members
via `Bun.Archive.files()` (`:284-340`). The default limits permit up to 8 GiB
total (`:39-43`).

For a long-horizon run with full snapshots, this can exhaust memory and crash
the operator process. It also makes archive verification a denial-of-service
surface for untrusted bundles.

**After:**

- stream hash/copy entries into the archive writer instead of collecting all
  bytes in a map;
- enforce `maxTotalBytes` while streaming, before full decompression;
- verify bundle entry metadata and sizes before decompressing file contents;
- reject symlink/hardlink entries and paths that are not regular files;
- consider a `.tar.zst`/streaming format or a manifest-only verification mode
  for large runs.

## PF-09 — Concurrency is bounded but not provider-aware

**Severity: Medium**

`orchestrateSeason` uses a stable worker pool with a hard cap
(`season/orchestration.ts:204-240`), and the worker index increment is safe in
JavaScript's single-threaded model. However:

- there is no per-provider rate limiter; N workers can hit one provider's
  quota simultaneously;
- `resolveAdapter` is called per attempt, creating a new client per attempt;
- there is no cancellation propagation from the season runner to in-flight
  attempts (only day-level operator signals, if supplied by the caller);
- `Promise.all` waits for all workers, so one hung provider can hold the
  season until the provider timeout.

Add a model/provider concurrency semaphore and a shared retry/backoff policy.
Pass a season-level `AbortSignal` into each attempt and honor it in the provider
loop. Reuse one adapter per model for the season, or explicitly construct a
client with a shared HTTP agent.

## PF-10 — Timeouts race but do not cancel the underlying request

**Severity: High**

`withProviderTimeout` races a promise against a timer and an operator signal
(`providers/transport.ts:44-95`). It can reject while the original promise is
still running. The adapter wrappers pass `request.signal` to the race but do
not pass it to the provider SDK call:

```ts
// providers/openrouter.ts:108-115
const pending = this.client.chat.send({ chatRequest: chatRequest as never });
const response = await withProviderTimeout(pending, {
  timeoutMs: request.timeoutMs,
  provider: this.name,
  signal: request.signal,
});
```

There is no `onTimeout` callback that aborts the SDK request, and the SDK
call does not receive an abort signal. A timed-out request can continue
consuming tokens, rate-limit quota, and socket resources. The session wrapper
does abort its controller (`providers/session.ts:561-598`), but that controller
is not connected to the underlying SDK call.

**After:**

```ts
const controller = new AbortController();
try {
  const pending = this.client.chat.send({
    chatRequest: { ...chatRequest, signal: controller.signal },
  });
  return await withProviderTimeout(pending, {
    timeoutMs: request.timeoutMs,
    provider: this.name,
    signal: request.signal,
    onTimeout: () => controller.abort(),
  });
} finally {
  controller.abort(); // also abort on operator cancellation
}
```

If the SDK cannot accept a signal, document that limitation and record
`aborted: false` in the attempt evidence rather than claiming cancellation.
Avoid double timeout wrappers (adapter and session) that can race each other.

## PF-11 — Persistence and telemetry writes add fsyncs to the provider loop

**Severity: Medium**

`beginInferenceRequest` and `finishInferenceRequest` each execute a standalone
SQL statement (`persistence/run-store.ts:591-619`). With WAL and
`synchronous = FULL`, each commit can pay an fsync. In a provider-heavy run
with one begin/end pair per turn, this adds two durable writes per request on
top of phase commits.

**After:**

- batch telemetry writes at phase boundaries, or use a separate asynchronous
  telemetry store with relaxed durability if the evidence policy permits;
- insert begin/end rows in the same transaction as the phase commit;
- record the durability mode in provenance so latency comparisons are honest.

Do not measure provider latency inside a transaction or include harness I/O in
provider-latency telemetry.

## PF-12 — Global caches are process-wide and unbounded

**Severity: Low**

`SYSTEM_SET_CACHE` (`engine/facade.ts:28-29`) caches system sets by catalog hash
and competitor presence. `globalRollupCache` (`engine/spatial/parallel/rollup-cache.ts:180+`)
is a module-global mutable cache used by the scheduler hook. Both are safe for
the current math but are process-wide across concurrent season attempts.

For concurrent runs, the roll-up cache's dirty-version bumps are global: one
run's zone commits invalidate another run's entries, causing extra recompute
(not wrong results). `SYSTEM_SET_CACHE` has no eviction, so a long-lived
process that loads many catalog variants accumulates closures.

Prefer per-run/system-set cache ownership, or key and bound the global caches.
Record cache hits/misses in performance evidence so regressions are visible.

## PF-13 — Performance suite measures a different workload than the benchmark

**Severity: Medium**

`runPerformanceSuite` (`validity/performance.ts:138-173`) measures one catalog
load, one tick, one observation, one `computeNav`, one get-observation dispatch,
and one scripted provider day with an empty script. `measureBudget` executes
the function six times (warmup, untimed baseline, four timed samples) and uses
a wall-clock median (`:69-100`).

This is a useful smoke suite, but it:

- does not measure `scoreFarmRun` (both NAV bases) or full phase persistence;
- uses a trivial provider day with no tool batches;
- ignores CPU time, GC, and heap growth;
- compares against fixed millisecond budgets that are machine- and CI-load
  dependent.

**After:**

```ts
const result = await measureBudgets({
  workloads: {
    tick: () => endPhase(baseRun),
    fullPhaseCommit: () => store.commitPhase(...),
    providerDay: () => runRepresentativeScriptedDay(),
    scoreBothBases: () => scoreFarmRun(opening, terminal),
  },
  samples: 30,
  warmup: 5,
  metrics: ['wallMs', 'cpuMs', 'heapDeltaBytes'],
  report: ['p50', 'p95', 'max'],
});
```

Run performance gates in a dedicated job and compare to a committed baseline
with a tolerance, rather than failing on a single noisy sample.

## PF-14 — Canonical hashing is repeated for the same states

**Severity: Medium**

`stateHash` calls `canonicalHash` over the complete state
(`engine/facade.ts:270-272`). `snapshot` additionally calls `scoreFarmRun`
(`:260-267`). `run-store` recomputes the canonical hash when writing and
reading snapshots (`run-store.ts:762-789`, `:953-967`). `canonicalStringify`
itself sorts every object key and uses intermediate arrays/strings
(`core/canonical.ts:36-127`).

The dispatcher caches snapshot results by state identity, which is the right
idea, but the cache is per session and the store does its own hashing. For
evidence, the hash cannot be skipped; for envelope/tool responses, it can be
computed once per state version and reused.

**After:**

```ts
// One immutable state version, one hash:
interface VersionedState {
  readonly state: FarmState;
  readonly version: number;
  readonly hash: string;
  readonly navBasis: NavBasis;
}

// commitPhase and envelope both consume the same versioned state.
```

At minimum, cache `(state object identity -> hash/NAV)` in a `WeakMap` shared by
the facade and persistence write path, and avoid recomputing `scoreFarmRun`
twice for scanning and scoring.

## PF-15 — Long-run state growth is not accompanied by retention policy

**Severity: Medium**

Several arrays grow for the life of a run:

- `notices` is appended by nearly every subsystem and has no cap or archive
  (`engine/*` notice writers; no slice/retention in the state model);
- ledger postings and events are intentionally retained for audit;
- inventory lots, scheduled items, obligations, and contracts accumulate;
- snapshots duplicate all of it.

`buildObservation` maps and sorts all notices (`engine/observe.ts:379-391`),
and the prompt serializes them. A multi-year run can therefore spend
increasing time serializing history and eventually hit context limits.

**After:**

- cap the agent-visible notice window (for example the last 50, with a
  paginated `get_notices` filter);
- archive older notices in a bounded, queryable history seam;
- exclude archive/history from prompts by default;
- add a retention policy for result records, snapshots, and archives (with
  explicit evidence retention for published runs).

Retention is a benchmark data-policy decision, but the code must expose the
knobs; currently the state grows without one.
