# 09 — Seasons that never lose evidence: isolation, bounded concurrency, identity

Sources: PB-4 · EH-7 · PF-12 · BM-16.

## Goal

A season run always produces a complete, attributable manifest — no lost batches,
no wedged queues, no unattributable telemetry. After this task: one throwing
attempt cannot destroy its batch; concurrency is bounded and fair (no
head-of-line blocking, no unbounded parallelism); every inference request is
attributable to its run/seed/model/phase/round; and the manifest is always
written, with explicit `harness_error` rows where the harness (not the model)
failed.

## Background (as-is)

- `season/orchestration.ts:145-170` — `Promise.all(batch.map(executeAttempt))`:
  one throw rejects the whole batch; completed attempts are neither written nor
  marked; the CLI prints an unhandled error. Contradicts the no-silent-retry
  policy by losing data instead of retrying it.
- `season/orchestration.ts:128-156` — fixed-size batching: the slowest attempt
  blocks the next batch; `maxParallel` has only a lower bound, so env/CLI can
  spawn unbounded concurrency (memory/CPU/SQLite/provider rate-limit risk).
- `providers/session.ts:473` — `requestId =
  provider-${year}-${day}-${phase}-${round}`: no run/seed/model identity. With
  `maxParallelRuns > 1` sharing a telemetry store, attempts overwrite or
  reconcile each other's inference rows.

## End state

1. `Promise.allSettled` per scheduling unit; every rejection becomes a persisted
   `harness_error` attempt record (`outcome: 'harness_error'`, zero usage,
   evidence pointer, state hash where available) via `recordHarnessFailure`.
   Season manifest always written with included + harness-failed counts.
2. Bounded worker pool (e.g. `min(maxParallel, queue.length)` workers pulling
   from a shared queue) replacing fixed batches; hard upper bound (suggested 32,
   plus a per-provider cap); effective limits recorded in run provenance.
3. Unique request IDs: `${runId}:${model}:${seed}:${year}:${day}:${phase}:${round}`
   (include attempt identity available at the call site); task-02's observer
   ordering work extends naturally here.
4. Telemetry begin/finish pairing audited: a season-end check reports orphaned
   (begun, never finished) inference requests instead of silently dropping them.

## Step plan

1. Failing tests first: one throwing attempt in a batch of three ⇒ manifest
   still written with 2 model rows + 1 `harness_error` row (today: rejection);
   two concurrent attempts ⇒ disjoint telemetry rows (today: shared IDs risk
   collision — force same day/phase/round to prove it); oversized
   `maxParallelRuns` (e.g. 10_000 with 3 attempts) ⇒ capped workers, all
   attempts complete.
2. Implement `allSettled` + `recordHarnessFailure`; keep `start/complete/fail`
   bookkeeping identical for success paths (no behavior change there).
3. Replace batch loop with the worker pool; add caps + provenance recording;
   keep deterministic manifest ordering (sort by `runId` as today).
4. Uniquify request IDs end-to-end (provider → telemetry store → manifest);
   add the orphan-request audit.
5. Soak test: a 3-model × 4-seed mini-season with one injected harness failure
   and one slow attempt; assert complete manifest + bounded wall time.

## Acceptance criteria

- [ ] Single-attempt-throw test: manifest complete with explicit harness row.
- [ ] Telemetry isolation test: concurrent same-round attempts, disjoint rows.
- [ ] Concurrency cap test: oversized `maxParallelRuns` bounded; provenance
      records effective limits.
- [ ] Orphan telemetry audit: begun-without-finished requests reported.
- [ ] Manifest ordering still deterministic by `runId`.
- [x] `bun run check` + `bun test` green.

## Verification

- `bun run check` + `bun test`.
- Targeted: season orchestration/manifest/report suites. Tip: inject failures
  via a throwing adapter wrapper (not by breaking the engine) so the test
  proves harness isolation, not engine correctness.

## Fidelity guardrails

- Isolation must not become retry: failed attempts are recorded once and never
  reseeded/resumed (existing policy stays). `recordHarnessFailure` writes
  evidence; it does not re-run anything.
- Concurrency changes must not change results: same seeds ⇒ same scores with
  pool size 1 vs N (add a determinism-across-pool-sizes test).

## Implementation notes (Nov 2026)

- Replaced fixed batches with a bounded worker pool (`min(maxParallel, 32, attempts)`), so a slow attempt cannot block the queue and operator settings cannot spawn unbounded work; `effectiveMaxParallelRuns` is returned for provenance.
- Each attempt is isolated: a thrown harness/adapter error becomes a persisted `harness_error` manifest (own opening state, forced terminal basis, zero usage, `harnessError` evidence, `contentHash`) and a failed attempt record — never a retry/reseed and never a lost batch.
- Request IDs include an opaque per-session token + seed + model, so concurrent attempts with the same day/phase/round cannot collide in a shared telemetry store. Tests pin uniqueness, harness isolation, and pool-size determinism.
- Deferred: a season-end orphan-telemetry audit (begun-but-unfinished requests) and per-provider backoff policy.

## Risks / notes

- Provider rate limits become the real bottleneck once head-of-line blocking is
  gone; the per-provider cap + backoff policy should be explicit rather than
  discovered via 429s mid-season.
- SQLite contention across concurrent attempts: one store per run already
  isolates most writes; watch the shared telemetry store under the pool.
