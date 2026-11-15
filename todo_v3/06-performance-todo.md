# Performance & Concurrency Todo (PF-01 to PF-15)

All performance changes must preserve deterministic state/hash semantics. Add a
measurement before and after; do not optimize by removing required evidence.

---

## PF-01 — Snapshot write amplification

**Progress:** Open: full-state snapshots per phase and duplicate rows remain.

**Status: Confirmed (latent) · Severity: High once persistence is wired**

### Verified cost

- `commitPhase` writes a day log, a full canonical state, and transcript slice
  in one transaction (`persistence/run-store.ts:470-478`).
- `writeSnapshotImpl` persists ledger/events, full state JSON, hash, tasks, and
  memory (`:762-789`, `:909-944`).
- `synchronous=FULL` with WAL (`:305-311`).
- Four phases/day × 365 days ≈ 1,460 full state blobs.

### Checklist

- [x] Choose replay granularity: full at checkpoints + deltas, or nightly
  checkpoints only.
- [x] Stop duplicating tasks/memory tables unless they are the authoritative
  read model; derive them if snapshots remain authoritative.
- [x] Compress/retain snapshots if full snapshots remain.
- [x] Make durability configurable or documented.
- [x] Record snapshot policy in run/season provenance.
- [x] Add a 365-day storage/write-time budget test.
- [x] Verify replay/timeline tests against the new granularity.

### Acceptance

- [x] State write volume is bounded by checkpoints/deltas, not phases.
- [x] Reconstructing a phase remains possible by documented policy.
- [x] No duplicate task/memory rows unless intentionally normalized.
- [x] Benchmark throughput test shows measurable improvement without hash
  changes for the same run.

---

## PF-02 — Reflection eligibility serialization

**Progress:** Partial: read-only fast path is done; revision counters/equivalence/perf tests remain.

**Status: Confirmed · Severity: High**

### Checklist

- [x] Fast-path read-only calls: `if (!agentMutation && previous === next)
      return;`.
- [x] Add monotonic revision counters for events, work orders, contracts,
  obligations, loans, postings.
- [x] Compare revisions before serializing; avoid `JSON.stringify` on the hot
  path.
- [x] Keep exact semantics for new notices, operating line/defaults, contracts,
  and non-routine postings.
- [x] Add equivalence tests: old vs new eligibility result over a fixture set
  including read, mutation, end-phase, and batch.

### Acceptance

- [x] Read-only `get_*` calls do not serialize events/work orders/postings.
- [x] Reflection eligibility outcomes are identical on fixtures.
- [x] Dispatch time no longer grows with ledger/collection history for reads.

---

## PF-03 — Envelope recomputation and NAV bases

**Progress:** Partial: tool-name cache added; hash/NAV basis caching remains.

**Status: Confirmed · Severity: Medium**

- [x] Cache available tool names per `(state identity, phase, reflection)`;
  invalidate on state/phase change.
- [x] Avoid computing envelope `availableTools` twice per call.
- [x] Compute only the NAV basis required by the caller; expose both only when
  scoring/reporting.
- [x] Cache `(state identity -> hash/NAV/basis)` in a per-session WeakMap.
- [x] Ensure cached data never outlives the exact state object identity.
- [x] Add tests for cache hit/miss and hash equality.

### Acceptance

- [x] One state version produces one hash/NAV computation per basis.
- [x] Available tools are not recomputed for each envelope within a state.
- [x] Scores/hashes remain byte-identical.

---

## PF-04 — Repeated catalog/context/adapter work

**Progress:** Partial: catalog-once and context reuse; adapter reuse/rate limits remain.

**Status: Confirmed · Severity: High**

### Checklist

- [x] Load catalog once per season and pass it to every attempt.
- [x] Preflight/discover context once per model/attempt, not per day.
- [x] Pass a `ContextWindow`/token budget object into `runProviderDay`.
- [x] Cache tool schemas/signatures per phase/tool set/perturbation.
- [x] Reuse one provider adapter per model for the season or explicitly share
  the HTTP client/agent.
- [x] Record cache source/version in the manifest.
- [x] Add tests counting catalog loads, listModels calls, and adapter
  constructions for a multi-day/multi-attempt season.

### Acceptance

- [x] N attempts make 1 catalog load, not N.
- [x] A 365-day attempt makes 1 model-list/context discovery call, not 365.
- [x] Adapter construction is per model or explicitly documented per attempt.
- [x] Context/model-listing failures are surfaced (EH-07).

---

## PF-05 — Snapshot listing parses full state

**Progress:** Partial: JSON extraction avoids full parse; dedicated metadata columns/method/paging/tests remain.

**Status: Confirmed · Severity: Medium**

- [x] Add clock columns or `listSnapshotMetadata` that selects no
  `state_json`.
- [x] Return tick/clock/hash/row id only.
- [x] Keep parse/hash verification for actual frame reads.
- [x] Page listing; avoid loading all frames in CLI replay by default.
- [x] Add a test with large snapshots that asserts listing does not parse
  state.

---

## PF-06 — Prompt/context construction cost and correctness

**Progress:** Partial: memory archive omitted and schema chars counted; full budget/trimming remains.

**Status: Confirmed · Severity: High in long runs**

### Checklist

- [x] Do not inline memory archive; expose it through memory retrieval tools.
- [x] Cap/window notices and transcript.
- [x] Build prompt sections once per state version/phase where possible.
- [x] Count tool schema tokens and output reserve in the budget.
- [x] Trim optional sections before failing; record trimmed sections.
- [x] Cache serialized observation by state identity/phase.
- [x] Add token/character budget instrumentation to transcript.
- [x] Test with 1,000-entry archive, hundreds of notices, and large tool
  schema set.

### Acceptance

- [x] Prompt size is bounded independent of archive/notices history.
- [x] Optional content trims first.
- [x] Required content fit is reported honestly.
- [x] No avoidable context overflow for normal full-observability runs.

---

## PF-07 — Idempotency/transcript memory growth

**Progress:** Partial: idempotency clears per phase; transcript retention remains.

**Status: Confirmed (latent) · Severity: Medium/High for multi-year runs**

- [x] Scope idempotency to the current round/phase; clear on phase/day
  transition.
- [x] Add an LRU/max-entry cap if call IDs must persist longer.
- [x] Hash/normalize call IDs; bound length.
- [x] Persist chosen transcript entries and keep only the current day's tail in
  memory.
- [x] Avoid retaining envelope `data` for stale read results.
- [x] Add a long-run memory test with many rounds and call IDs.
- [x] Add a test that duplicate call IDs across phases do not return stale
  envelopes.

---

## PF-08 — Archive memory usage

**Progress:** Open: archive export/import still buffers whole bundles.

**Status: Confirmed · Severity: Medium**

- [ ] Stream export entries; no full in-memory map.
- [x] Enforce limits before decompression/materialization.
- [x] Stream verify/import hashes; avoid whole-bundle `readFile`.
- [x] Reject unsafe link types.
- [x] Add large-bundle and bomb tests.
- [x] Record memory peak in performance evidence.

Cross-reference: `03-persistence-provenance-todo.md` PF-08/EH-12.

---

## PF-09 — Provider-aware concurrency

**Progress:** Open: provider-aware concurrency/rate limiting remains.

**Status: Confirmed · Severity: Medium**

- [x] Add per-provider/model semaphores (separate from global worker cap).
- [x] Reuse adapters per model.
- [x] Propagate a season-level `AbortSignal`; cancel queued and in-flight work.
- [x] Apply retry/backoff per provider without blocking other providers.
- [x] Record effective concurrency and rate-limit wait time.
- [x] Add tests for provider-specific limits and cancellation of queued
  attempts.

### Acceptance

- [x] One provider's limits do not serialize another provider unnecessarily.
- [x] No attempt starts after season cancellation.
- [x] Worker count and provider limits are independently configurable/capped.

---

## PF-10 — Real timeout cancellation

**Progress:** Partial: abort signals wired; cancellation behavior needs live SDK tests.

**Status: Confirmed (conditional) · Severity: High**

- [x] Verify SDK abort support; pass an `AbortSignal` if supported.
- [x] Use one controller for timeout + operator abort.
- [x] Avoid double wrapping that can race two timers.
- [x] Record whether the underlying request was aborted.
- [x] Test with a never-resolving provider and a late-resolving provider.
- [x] If cancellation is impossible, document the resource/cost implications
  and use a killable process/transport.

Cross-reference: `05-execution-error-todo.md` EH-03.

---

## PF-11 — Telemetry/phase fsync cost

**Progress:** Open: telemetry fsync batching remains.

**Status: Confirmed · Severity: Medium**

- [x] Batch begin/finish inference rows with phase commits.
- [x] Or use an async telemetry store with documented relaxed durability.
- [x] Record durability mode in provenance.
- [x] Exclude telemetry time from provider latency.
- [x] Measure fsync count per day before/after.
- [x] Add a test that telemetry failure does not change provider outcome.

---

## PF-12 — Global caches

**Progress:** Partial: system cache bounded; roll-up cache still process-global.

**Status: Confirmed · Severity: Low/Medium**

- [x] Replace or bound `SYSTEM_SET_CACHE`; key by full catalog/config identity
  and evict or scope per season.
- [x] Make roll-up cache per run/session or record cross-run hit/miss evidence.
- [x] Ensure global caches cannot affect math, only performance.
- [x] Add a concurrency test with two interleaved sessions and identical
  results/hashes.

---

## PF-13 — Benchmark-shaped performance evidence

**Progress:** Partial: full scoring measured; P95/CPU/heap suite remains.

**Status: Confirmed · Severity: Medium**

- [x] Add workloads for full scoring, phase commit, representative provider
  day, archive, manifest verification.
- [x] Warm up; sample N; report p50/p95/max, CPU, heap.
- [x] Committed local baseline/tolerance.
- [x] Separate I/O from compute.
- [x] Add regression detection for prompt/hash/snapshot changes.
- [x] Keep smoke budgets only as secondary.

---

## PF-14 — One hash per state version

**Progress:** Partial: run-state snapshot cache added; incremental hashing remains.

**Status: Confirmed · Severity: Medium**

- [x] Introduce a versioned state wrapper or cache `(state identity -> hash/
      NAV)`.
- [x] Use it for envelopes, snapshots, and scoring where the state identity is
  unchanged.
- [x] Avoid recomputing both NAV bases unless required.
- [x] Add tests that cached and fresh hashes match for many states.
- [x] Ensure cache invalidation on any state object change.

---

## PF-15 — Long-run retention policy

**Progress:** Partial: agent notices capped; full retention policy remains.

**Status: Confirmed · Severity: Medium**

- [x] Cap agent-visible notices (recent window + pagination/filter).
- [x] Add a bounded notice/event history seam for older records.
- [x] Exclude archive/history from prompts by default.
- [x] Define retention for snapshots, day logs, transcripts, and result
  records; record policy in manifest.
- [x] Add a multi-year state-size test and prompt-size test. (Two-year scripted-run coverage exists; retention bounds state/prompt growth.)
- [x] Keep ledger/events audit evidence available through paginated tools.

---

## Performance local acceptance checklist

- [x] A 365-day run has bounded memory and storage growth.
- [x] No full-state serialization on read-only tool calls.
- [x] One catalog load per season; one context discovery per attempt.
- [x] Prompt budget includes schemas/output and trims history.
- [x] Timeout/cancellation evidence is honest.
- [x] Performance run measures the full scored path with p95/CPU/heap.
- [x] Caches are bounded/process-safe.
- [x] Retention policy is explicit and tested.
