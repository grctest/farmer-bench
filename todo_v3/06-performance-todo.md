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

- [ ] Choose replay granularity: full at checkpoints + deltas, or nightly
  checkpoints only.
- [ ] Stop duplicating tasks/memory tables unless they are the authoritative
  read model; derive them if snapshots remain authoritative.
- [ ] Compress/retain snapshots if full snapshots remain.
- [ ] Make durability configurable or documented.
- [ ] Record snapshot policy in run/season provenance.
- [ ] Add a 365-day storage/write-time budget test.
- [ ] Verify replay/timeline tests against the new granularity.

### Acceptance

- [ ] State write volume is bounded by checkpoints/deltas, not phases.
- [ ] Reconstructing a phase remains possible by documented policy.
- [ ] No duplicate task/memory rows unless intentionally normalized.
- [ ] Benchmark throughput test shows measurable improvement without hash
  changes for the same run.

---

## PF-02 — Reflection eligibility serialization

**Progress:** Partial: read-only fast path is done; revision counters/equivalence/perf tests remain.

**Status: Confirmed · Severity: High**

### Checklist

- [x] Fast-path read-only calls: `if (!agentMutation && previous === next)
      return;`.
- [ ] Add monotonic revision counters for events, work orders, contracts,
  obligations, loans, postings.
- [ ] Compare revisions before serializing; avoid `JSON.stringify` on the hot
  path.
- [ ] Keep exact semantics for new notices, operating line/defaults, contracts,
  and non-routine postings.
- [ ] Add equivalence tests: old vs new eligibility result over a fixture set
  including read, mutation, end-phase, and batch.

### Acceptance

- [ ] Read-only `get_*` calls do not serialize events/work orders/postings.
- [ ] Reflection eligibility outcomes are identical on fixtures.
- [ ] Dispatch time no longer grows with ledger/collection history for reads.

---

## PF-03 — Envelope recomputation and NAV bases

**Progress:** Partial: tool-name cache added; hash/NAV basis caching remains.

**Status: Confirmed · Severity: Medium**

- [ ] Cache available tool names per `(state identity, phase, reflection)`;
  invalidate on state/phase change.
- [ ] Avoid computing envelope `availableTools` twice per call.
- [ ] Compute only the NAV basis required by the caller; expose both only when
  scoring/reporting.
- [ ] Cache `(state identity -> hash/NAV/basis)` in a per-session WeakMap.
- [ ] Ensure cached data never outlives the exact state object identity.
- [ ] Add tests for cache hit/miss and hash equality.

### Acceptance

- [ ] One state version produces one hash/NAV computation per basis.
- [ ] Available tools are not recomputed for each envelope within a state.
- [ ] Scores/hashes remain byte-identical.

---

## PF-04 — Repeated catalog/context/adapter work

**Progress:** Partial: catalog-once and context reuse; adapter reuse/rate limits remain.

**Status: Confirmed · Severity: High**

### Checklist

- [ ] Load catalog once per season and pass it to every attempt.
- [ ] Preflight/discover context once per model/attempt, not per day.
- [ ] Pass a `ContextWindow`/token budget object into `runProviderDay`.
- [ ] Cache tool schemas/signatures per phase/tool set/perturbation.
- [ ] Reuse one provider adapter per model for the season or explicitly share
  the HTTP client/agent.
- [ ] Record cache source/version in the manifest.
- [ ] Add tests counting catalog loads, listModels calls, and adapter
  constructions for a multi-day/multi-attempt season.

### Acceptance

- [ ] N attempts make 1 catalog load, not N.
- [ ] A 365-day attempt makes 1 model-list/context discovery call, not 365.
- [ ] Adapter construction is per model or explicitly documented per attempt.
- [ ] Context/model-listing failures are surfaced (EH-07).

---

## PF-05 — Snapshot listing parses full state

**Progress:** Partial: JSON extraction avoids full parse; dedicated metadata columns/method/paging/tests remain.

**Status: Confirmed · Severity: Medium**

- [ ] Add clock columns or `listSnapshotMetadata` that selects no
  `state_json`.
- [x] Return tick/clock/hash/row id only.
- [x] Keep parse/hash verification for actual frame reads.
- [ ] Page listing; avoid loading all frames in CLI replay by default.
- [ ] Add a test with large snapshots that asserts listing does not parse
  state.

---

## PF-06 — Prompt/context construction cost and correctness

**Progress:** Partial: memory archive omitted and schema chars counted; full budget/trimming remains.

**Status: Confirmed · Severity: High in long runs**

### Checklist

- [ ] Do not inline memory archive; expose it through memory retrieval tools.
- [ ] Cap/window notices and transcript.
- [ ] Build prompt sections once per state version/phase where possible.
- [ ] Count tool schema tokens and output reserve in the budget.
- [ ] Trim optional sections before failing; record trimmed sections.
- [ ] Cache serialized observation by state identity/phase.
- [ ] Add token/character budget instrumentation to transcript.
- [ ] Test with 1,000-entry archive, hundreds of notices, and large tool
  schema set.

### Acceptance

- [ ] Prompt size is bounded independent of archive/notices history.
- [ ] Optional content trims first.
- [ ] Required content fit is reported honestly.
- [ ] No avoidable context overflow for normal full-observability runs.

---

## PF-07 — Idempotency/transcript memory growth

**Progress:** Partial: idempotency clears per phase; transcript retention remains.

**Status: Confirmed (latent) · Severity: Medium/High for multi-year runs**

- [ ] Scope idempotency to the current round/phase; clear on phase/day
  transition.
- [ ] Add an LRU/max-entry cap if call IDs must persist longer.
- [ ] Hash/normalize call IDs; bound length.
- [ ] Persist chosen transcript entries and keep only the current day's tail in
  memory.
- [ ] Avoid retaining envelope `data` for stale read results.
- [ ] Add a long-run memory test with many rounds and call IDs.
- [ ] Add a test that duplicate call IDs across phases do not return stale
  envelopes.

---

## PF-08 — Archive memory usage

**Progress:** Open: archive export/import still buffers whole bundles.

**Status: Confirmed · Severity: Medium**

- [ ] Stream export entries; no full in-memory map.
- [ ] Enforce limits before decompression/materialization.
- [ ] Stream verify/import hashes; avoid whole-bundle `readFile`.
- [ ] Reject unsafe link types.
- [ ] Add large-bundle and bomb tests.
- [ ] Record memory peak in performance evidence.

Cross-reference: `03-persistence-provenance-todo.md` PF-08/EH-12.

---

## PF-09 — Provider-aware concurrency

**Progress:** Open: provider-aware concurrency/rate limiting remains.

**Status: Confirmed · Severity: Medium**

- [ ] Add per-provider/model semaphores (separate from global worker cap).
- [ ] Reuse adapters per model.
- [ ] Propagate a season-level `AbortSignal`; cancel queued and in-flight work.
- [ ] Apply retry/backoff per provider without blocking other providers.
- [ ] Record effective concurrency and rate-limit wait time.
- [ ] Add tests for provider-specific limits and cancellation of queued
  attempts.

### Acceptance

- [ ] One provider's limits do not serialize another provider unnecessarily.
- [ ] No attempt starts after season cancellation.
- [ ] Worker count and provider limits are independently configurable/capped.

---

## PF-10 — Real timeout cancellation

**Progress:** Partial: abort signals wired; cancellation behavior needs live SDK tests.

**Status: Confirmed (conditional) · Severity: High**

- [ ] Verify SDK abort support; pass an `AbortSignal` if supported.
- [ ] Use one controller for timeout + operator abort.
- [ ] Avoid double wrapping that can race two timers.
- [ ] Record whether the underlying request was aborted.
- [ ] Test with a never-resolving provider and a late-resolving provider.
- [ ] If cancellation is impossible, document the resource/cost implications
  and use a killable process/transport.

Cross-reference: `05-execution-error-todo.md` EH-03.

---

## PF-11 — Telemetry/phase fsync cost

**Progress:** Open: telemetry fsync batching remains.

**Status: Confirmed · Severity: Medium**

- [ ] Batch begin/finish inference rows with phase commits.
- [ ] Or use an async telemetry store with documented relaxed durability.
- [ ] Record durability mode in provenance.
- [ ] Exclude telemetry time from provider latency.
- [ ] Measure fsync count per day before/after.
- [ ] Add a test that telemetry failure does not change provider outcome.

---

## PF-12 — Global caches

**Progress:** Partial: system cache bounded; roll-up cache still process-global.

**Status: Confirmed · Severity: Low/Medium**

- [ ] Replace or bound `SYSTEM_SET_CACHE`; key by full catalog/config identity
  and evict or scope per season.
- [ ] Make roll-up cache per run/session or record cross-run hit/miss evidence.
- [ ] Ensure global caches cannot affect math, only performance.
- [ ] Add a concurrency test with two interleaved sessions and identical
  results/hashes.

---

## PF-13 — Benchmark-shaped performance evidence

**Progress:** Partial: full scoring measured; P95/CPU/heap suite remains.

**Status: Confirmed · Severity: Medium**

- [ ] Add workloads for full scoring, phase commit, representative provider
  day, archive, manifest verification.
- [ ] Warm up; sample N; report p50/p95/max, CPU, heap.
- [ ] Committed local baseline/tolerance.
- [ ] Separate I/O from compute.
- [ ] Add regression detection for prompt/hash/snapshot changes.
- [ ] Keep smoke budgets only as secondary.

---

## PF-14 — One hash per state version

**Progress:** Partial: run-state snapshot cache added; incremental hashing remains.

**Status: Confirmed · Severity: Medium**

- [ ] Introduce a versioned state wrapper or cache `(state identity -> hash/
      NAV)`.
- [ ] Use it for envelopes, snapshots, and scoring where the state identity is
  unchanged.
- [ ] Avoid recomputing both NAV bases unless required.
- [ ] Add tests that cached and fresh hashes match for many states.
- [ ] Ensure cache invalidation on any state object change.

---

## PF-15 — Long-run retention policy

**Progress:** Partial: agent notices capped; full retention policy remains.

**Status: Confirmed · Severity: Medium**

- [ ] Cap agent-visible notices (recent window + pagination/filter).
- [ ] Add a bounded notice/event history seam for older records.
- [ ] Exclude archive/history from prompts by default.
- [ ] Define retention for snapshots, day logs, transcripts, and result
  records; record policy in manifest.
- [ ] Add a multi-year state-size test and prompt-size test.
- [ ] Keep ledger/events audit evidence available through paginated tools.

---

## Performance local acceptance checklist

- [ ] A 365-day run has bounded memory and storage growth.
- [ ] No full-state serialization on read-only tool calls.
- [ ] One catalog load per season; one context discovery per attempt.
- [ ] Prompt budget includes schemas/output and trims history.
- [ ] Timeout/cancellation evidence is honest.
- [ ] Performance run measures the full scored path with p95/CPU/heap.
- [ ] Caches are bounded/process-safe.
- [ ] Retention policy is explicit and tested.
