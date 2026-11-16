# Change Proposals

Eighteen proposals that move the rubric without removing functionality. Each lists severity, effort (S ≤ 1 day, M ≤ 1 week, L > 1 week), risk, the grade(s) it improves, and acceptance criteria.

> Ordering follows the ROI roadmap: state, gates, measurement, concurrency, structure, then hygiene.

---

## CP-01 — Bounded hot state with archived digest

**Severity:** High · **Effort:** L · **Risk:** Medium (comparability change) · **Grades:** Long-horizon C → A−; Performance C+ → A−; State A−

**Change:** cap in-memory `postings`, `events`, and `notices` to a configurable window; maintain a chained digest and count for archived entries; keep full history in SQLite. Gate behind a new ruleset version and publish `stateRetentionPolicyHash` in provenance.

```ts
// BEFORE — engine/ledger.ts:179
return { accounts, postings: [...ledger.postings, posting] };

// AFTER
interface LedgerState {
  readonly accounts: readonly LedgerAccount[];
  readonly recentPostings: readonly LedgerPosting[]; // bounded
  readonly archivedPostingsDigest: string;          // chained
  readonly archivedPostingCount: number;
}
```

**Acceptance:** multi-year profile shows flat per-tick latency; archive verification still passes; `lat.md` updated; golden fixtures regenerated only with a comparability note.

---

## CP-02 — Batch appends and chunked logs

**Severity:** High · **Effort:** M · **Risk:** Low · **Grades:** Performance C+ → B+; State A−

**Change:** replace per-posting/event/notice array spreads with per-tick batch append helpers; optionally store logs as chunk arrays to avoid whole-array copies.

```ts
// BEFORE (per posting)
postings: [...ledger.postings, posting]

// AFTER (once per tick)
postLedgerBatch(ledger, pendingPostings) // one copy
```

**Acceptance:** no `[...state.postings]` in hot paths; property test proves appended order and totals unchanged; benchmark shows reduced allocation.

---

## CP-03 — Lazy envelopes and split snapshot paths

**Severity:** High · **Effort:** M · **Risk:** Low · **Grades:** Performance C+ → A−; Measurement C+ → B+

**Change:** split `facade.snapshot` into `stateHashOnly`/`navOnly`; add a lightweight envelope for batch intermediates that omits `stateHash`, `navCents`, `availableTools`; compute full envelope once per batch/round.

```ts
// BEFORE — dispatcher.ts:1399/804
const result = await invokeToolInternal(..., false); // full envelope per call

// AFTER
const result = await invokeToolInternal(..., { accounting: 'light' });
// After the batch: const final = envelope(session, ...);
```

**Acceptance:** provider-day transcript unchanged; dispatch/observation p95 improves; tests prove final envelope fields equal the old values.

---

## CP-04 — Tested provider semaphore and attempt limits

**Severity:** High · **Effort:** M · **Risk:** Low · **Grades:** Concurrency C+ → A−; Benchmark B → B+

**Change:** extract `runner/semaphore.ts` with abort-safe acquire/release and property tests; add per-attempt wall-clock and token ceilings with an `attempt_timeout` outcome.

```ts
const sem = new ProviderSemaphore(perProviderLimit, options.signal);
const release = await sem.acquire();
if (release === null) return; // aborted
try { await executeAttempt(...); } finally { release(); }
```

**Acceptance:** tests cover abort-before-acquire, abort-while-queued, release-after-abort, limit invariants; no active count exceeds limit; manifests record limits and timeouts.

---

## CP-05 — Decontaminate measurement and report distributions

**Severity:** High · **Effort:** M · **Risk:** Low · **Grades:** Measurement C+ → A−; Benchmark B → A−

**Change:** fresh store per `phase_commit` sample (or WAL checkpoint), explicit cold/warm catalog runs, `minMs`/`stdevMs`/`heapPeakBytes`, tick-index latency curve, and a machine-relative baseline recorded alongside the fixed budgets.

```ts
rows.push(await measureProfile('phase_commit', 'persistence', async () => {
  const store = openRunStore(tmpPath); // per sample
  try { commitOnce(store); } finally { store.close(); await rm(tmpPath, { recursive: true, force: true }); }
}, opts));
```

**Acceptance:** profile artifact shows isolation metadata and a drift curve; budgets fail only on real regressions in a controlled run.

---

## CP-06 — Independently verified validity evidence

**Severity:** High · **Effort:** L · **Risk:** Medium · **Grades:** Validity B → A; Anti-gaming A− → A

**Change:** make gates recompute roots/commitments or accept verifiers; bind seed commitment to the published seed manifest; record verifier build hash; add a mandatory negative control to publication.

```ts
// gates.ts — fairness
const expected = canonicalHash(seedManifest.seeds);
const pass = seedManifest.verified && evidence.committedSeedSetHash === expected && mismatches.length === 0;
```

**Acceptance:** gate tests fail on forged booleans; reports require a baseline inside its band and below the best median.

---

## CP-07 — Split the god modules

**Severity:** High · **Effort:** M · **Risk:** Low (barrels) · **Grades:** Architecture B− → A−; Review C+ → A−

**Change:** extract by seam with re-exports:

* `persistence/{migrations,snapshots,transcript,provider-turns,ledger-events}.ts` from `run-store.ts`.
* `runner/{session,phase-advance,tool-invoke}.ts` from `dispatcher.ts`.
* `providers/{prompt,provider-loop,telemetry-batch}.ts` from `session.ts`.
* `runner/results/{schemas,io,sealing,leaderboard}.ts` from `results.ts`.
* `season/{preflight,attempt,aggregate}.ts` from `orchestration.ts`.

**Acceptance:** each module ≤ ~600 lines; no caller import changes; all tests pass; file gate green without exceptions.

---

## CP-08 — Dispatch tables for giant action switches

**Severity:** High · **Effort:** M · **Risk:** Medium (branch parity) · **Grades:** Architecture B− → B+; Review C+ → B+; Extensibility B− → B

**Change:** convert `manageLivestock` (1,150 lines), husbandry (1,100), followups (950) to action tables; one handler per action; keep error codes and comments.

**Acceptance:** exhaustive action coverage test; unknown action returns the same code; function-length gate passes without exceptions.

---

## CP-09 — Restore green gates and complete `check`

**Severity:** High · **Effort:** S · **Risk:** Low · **Grades:** Tooling B → A−; Review C+ → B+

**Change:** after CP-07/CP-08, lower the file cap or confirm 1,500 is green; add `security`, `methodology:check`, `api:check`, and `release-check` to `check` or a documented `check:release`; remove function exceptions.

**Acceptance:** clean checkout `check` passes; no exception lists remain; README documents the exact gate.

---

## CP-10 — Prepared statements and configurable snapshot verification

**Severity:** Medium · **Effort:** M · **Risk:** Low · **Grades:** Persistence A− → A; Performance C+ → B

**Change:** per-`Database` prepared-statement cache finalized on `close()`; snapshot verification mode (`always` for verify-run/opening, `first-read` for replay); bound `readSnapshotStates` pages.

**Acceptance:** `phase_commit` p95 improves; tamper tests still fail under `always`; replay memory bounded.

---

## CP-11 — Typed persistence errors and invariant verification

**Severity:** Medium · **Effort:** S/M · **Risk:** Low · **Grades:** Error handling B− → A−; Persistence A− → A

**Change:** route raw JSON parses through `decodeJsonArtifact`; wrap operational persistence failures in `PersistedDataError`; add `verifyInvariants` option; map invariant failures to `INVARIANT_VIOLATION`.

**Acceptance:** corrupted transcript/backfill fixtures raise typed errors; `verify-run` detects a valid-hash but domain-invalid fixture.

---

## CP-12 — Session commit watermarks instead of DB checkpoints

**Severity:** Medium · **Effort:** S · **Risk:** Low · **Grades:** Performance C+ → B

**Change:** track last committed day-log/snapshot/transcript IDs in `ToolSession`; use them for `truncateRunAfter`; fall back to `checkpointRun` only after resume.

**Acceptance:** no `SELECT MAX` on successful batches; rollback tests pass.

---

## CP-13 — Catalog bundle memoization and hash-order assertion

**Severity:** Medium · **Effort:** S · **Risk:** Low/Medium (tests modifying catalogs) · **Grades:** Data A− → A; Performance C+ → B

**Change:** opt-in process cache keyed by `(dataDir, mtimes)` with `{ fresh: true }`; assert the catalog loader's key order before hashing.

**Acceptance:** repeated `createRun` in one process is fast; fresh mode bypasses cache; hash stable across shuffled file listings.

---

## CP-14 — Scheduler indexes and queued-order heap

**Severity:** Medium · **Effort:** S/M · **Risk:** Low · **Grades:** Performance C+ → B+; Scheduler correctness confidence

**Change:** build `Map` indexes for fields/machines/operators once per pass; use a priority heap for queued orders with the existing sort as tie-break authority.

**Acceptance:** scheduler output byte-identical on golden cases; scaling test with 500 orders improves; fairness tests unchanged.

---

## CP-15 — Observation cache and result bounding

**Severity:** Medium · **Effort:** S · **Risk:** Low · **Grades:** Performance C+ → B

**Change:** key observation bodies by `(tick, stateIdentity, options)` with explicit invalidation; avoid `JSON.stringify` in `boundToolResultData` for known-shape results; add a cheap size estimator.

**Acceptance:** cache hit-rate instrumentation shows cross-round hits; provider prompts unchanged; oversized results still truncated with digest.

---

## CP-16 — Unified error taxonomy and context-overflow class

**Severity:** Medium · **Effort:** S · **Risk:** Low · **Grades:** Error handling B− → B+; Benchmark B → B+

**Change:** add `context_overflow` to failure classes/sub-codes; make tool classification map boundary `RangeError` to `VALIDATION_ERROR`; cap and type `harnessErrors`; surface telemetry/observer errors in manifests.

**Acceptance:** reports separate context overflow from harness faults; harness fault arrays are bounded and persisted; no silent telemetry loss.

---

## CP-17 — Expand verification depth

**Severity:** Medium · **Effort:** M/L · **Risk:** Low · **Grades:** Testing B+ → A

**Change:** add property tests for scheduler/coverage invariants, snapshot round-trip fuzz (valid and mutated bytes), catalog schema fuzz, and a mutation-testing run; add coverage thresholds for engine/runner/persistence.

**Acceptance:** new suites run locally; mutation score target published; no golden churn without the existing update process.

---

## CP-18 — Curate the tool surface with provenance

**Severity:** Medium · **Effort:** M · **Risk:** Medium (capability change) · **Grades:** Benchmark B → A−; Extensibility B− → B+

**Change:** keep the full registry authoritative but expose curated per-phase/per-enterprise shortlists; record the enabled tool-set hash and shortlist ID in provenance; retain a full-surface mode for completeness.

**Acceptance:** fairness gate pins the same tool-set hash across models; a compact mode shows fewer tools without changing handlers; full mode unchanged.

---

## CP-19 — Wire detached benchmarks and release checks

**Severity:** Medium · **Effort:** S · **Risk:** Low · **Grades:** Tooling B → A−; Measurement C+ → B+

**Change:** register `benchNightClose` vs `nightCloseShardedInline` parity and throughput as sampled validity cases; include security/methodology/API/release checks in the local release gate; never delete the detached exports.

**Acceptance:** parity assertion runs on a fixed seed; performance report includes the grid case; release command runs all checks locally.

---

## CP-20 — Runtime contract and immutability sentinel

**Severity:** Low/Medium · **Effort:** S · **Risk:** Low · **Grades:** Portability C → B; Determinism A → A+

**Change:** document Bun 1.3.14 as required and isolate Bun-specific calls; add a dev-only deep-freeze/mutation sentinel used by tests and nightly runs.

**Acceptance:** README states the runtime; `Bun.*` outside adapters/tests is documented; mutation tests fail under strict mode.

---

## Sequencing and expected outcome

| Phase | Proposals | Duration | Expected overall |
|-------|-----------|----------|------------------|
| 0 — Restore trust | CP-09, CP-11, CP-16 | 3–5 days | B+ → A− |
| 1 — Scale and measure | CP-01, CP-02, CP-03, CP-05 | 2–3 weeks | A− |
| 2 — Correctness and honesty | CP-04, CP-06, CP-10, CP-12 | 2–3 weeks | A |
| 3 — Structure and depth | CP-07, CP-08, CP-13, CP-14, CP-15, CP-17 | 3–4 weeks | A |
| 4 — Product polish | CP-18, CP-19, CP-20 | 1–2 weeks | A / A+ |

Nothing above deletes functionality or comments, and none requires CI workflows. The detached/under-wired paths are wired, not removed.
