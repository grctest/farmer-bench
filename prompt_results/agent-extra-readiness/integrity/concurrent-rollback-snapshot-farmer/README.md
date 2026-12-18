# Concurrent-rollback snapshot farmer — audit index

Audit of FarmBench under one integrity lens: **a failing transactional batch in a
provider session must restore every mutable seam exactly** (identity, round and
reflection counters, failure counts, locked calls, idempotency envelopes,
transcript lengths, grid state, store checkpoint), including when two provider
sessions contend over one run at a fixed seed (`--seed 1`).

- Repo: `/workspace/farmer-bench`
- Mode: read-only static audit. No tests, benchmarks, long season simulations or
  live model providers were run (operator constraint in
  `.audit-probe-work/extra-prompts-runner-brief.md`). Where the prompt asks for a
  `--seed 1` probe, this report substitutes a file/symbol-level live-caller chain.
- Deliverable root:
  `prompt_results/agent-extra-readiness/integrity/concurrent-rollback-snapshot-farmer/`

## Stage index

| # | Stage | Document | Verdict |
|---|-------|----------|---------|
| 1 | Orientation: status tools disclose limits, failing-batch risk, snapshot seams | [01-orientation.md](01-orientation.md) | Partial |
| 2 | Mutable seam coverage: `restoreSessionMutable` restores every seam | [02-mutable-seam-coverage.md](02-mutable-seam-coverage.md) | Broken |
| 3 | Monotonic counters: failure counts / locked calls survive restore | [03-monotonic-counters.md](03-monotonic-counters.md) | Mostly works, one phase-scoping defect |
| 4 | Grid and cache: deep copy, rollup cache clear, no spatial leaks | [04-grid-and-cache.md](04-grid-and-cache.md) | Partial, one cross-session leak |
| 5 | Evidence: restored == pre-batch except intentional counters, no lost/duplicated lines | [05-evidence.md](05-evidence.md) | Fails on transcript and durable-store seams |

Severity-ranked findings with exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Severity summary

| Severity | Count |
|----------|-------|
| Critical | 1 |
| High | 5 |
| Medium | 5 |
| Low | 5 |

## Headline

The snapshot/restore machinery exists and several parts are carefully built
(monotonic failure counters, deep-cloned grid entries, rollup-cache clearing,
FIFO abort-safe provider semaphore). But **`restoreSessionMutable` has no
production caller**: `invokeBatch` takes a snapshot on every batch and never rolls
back, while the docs disagree about whether batches are transactional
(`lat.md/runner-internals.md#Session snapshots and perturbation` says they are;
`lat.md/tools.md#Dispatcher sessions` says there is no batch-level rollback). The
`rolledBack`/`failedIndex` witness fields consumed by the dashboard UI are never
produced by the dispatcher. Underneath that, the rollback implementation would
still be lossy for transcript lines, call-id fingerprints, pending zone-commit
raster deltas and durable ledger rows.

## Documentation consulted

Per the prompt's reading scope: root `README.md` and the non-test `lat.md` docs
(no `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**`). The
load-bearing pages for this audit were `runner-internals.md`, `engine-support.md`,
`invariants.md`, `tools.md`, `tool-plumbing.md`, `simulation.md`,
`spatial-realism.md`, `spatial-internals.md`, `state-model.md`,
`state-seams.md`, `persistence.md`, `persistence-formats.md`, `finance.md`,
`design-decisions.md`, `architecture.md`, `providers.md`, `season-workflows.md`,
`scheduler.md`, `public-api.md` and `tool-domains.md`.

## Method note

Every finding cites a file/symbol pair with its live-caller chain. No finding
depends on a probe result. Claims about "what would happen after restore" trace
the code path that would run; they are marked as conditional where the restore
path is currently unreachable in production.
