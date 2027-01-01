# Prompt: The batch-rollback farmer

Audit of the narrow slice "a failed batch restores every mutable seam that the
snapshot actually captures" in FarmBench, re-derived from the current tree on
2026-12-29. Out of scope: farmer home life, post-death succession, nutrient and
market tech trees except where batch rollback touches them.

## Verdict

**Pass — batch rollback is wired into the live dispatcher and verified.**
The `snapshotSessionMutable` / `restoreSessionMutable` pair is live in
`invokeBatch`: calls run in order, the first rejected call restores the
pre-batch snapshot, later calls are skipped, and every accepted call's ledger,
transcript, idempotency, call-id fingerprints, harness faults, grid raster and
queued zone-commit deltas are discarded together. The result is observable on
each receipt (`rolledBack`, `failedIndex`, `BATCH_ROLLED_BACK`) and through
`sessionOperatorTelemetry` (`lastBatchRollback`) on `get_observation`.

- Original audit: 8 findings; 2 high, 3 medium, 3 low. All 8 are now
  **implemented and verified**; see the "Implementation status" section of
  [findings-and-fixes.md](findings-and-fixes.md).
- Runtime evidence: the original two fixed-seed `--seed 1` dispatcher probes
  under [`probes/`](probes/) are retained, plus
  [`probes/probe-batch-rollback-fixed.seed1.ts`](probes/probe-batch-rollback-fixed.seed1.ts)
  re-run against the fixed code.
- Year-scale evidence: not re-probed; the committed seed-1 reference artifact is
  cited with its limitation recorded in [verification.md](verification.md).

## Evidence classes

- `source-verified` — file/symbol and live-caller chain traced in `src/`.
- `runtime-probed (dispatcher)` — seed-1 `createRun`/`createSession`/
  `invokeBatch`/`invokeTool` probe under `probes/`.
- `reference-artifact` — committed file under `docs/reference/`.

## Report contents

- [verification.md](verification.md) — method, docs read, anchors, live callers, probes, year-scale limitation.
- [01-orientation.md](01-orientation.md) — what the agent can see before submitting a batch.
- [02-snapshot.md](02-snapshot.md) — what `snapshotSessionMutable` captures and misses.
- [03-batch-execute.md](03-batch-execute.md) — how `invokeBatch` applies steps in order.
- [04-failure-trigger.md](04-failure-trigger.md) — whether a failing step aborts or skips later calls.
- [05-restore.md](05-restore.md) — whether `restoreSessionMutable` resets captured seams, and who calls it.
- [06-grid-residue.md](06-grid-residue.md) — grid raster clone/restore and residue.
- [07-resume-carryover-residue.md](07-resume-carryover-residue.md) — `run.state` carry-over under a by-reference snapshot.
- [08-evidence-settlement.md](08-evidence-settlement.md) — before/after intra-batch evidence and year-scale status.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.

## Probes

- [probes/probe-intra-batch-rollback.seed1.ts](probes/probe-intra-batch-rollback.seed1.ts)
- [probes/probe-intra-batch-rollback.seed1.out](probes/probe-intra-batch-rollback.seed1.out)
- [probes/probe-snapshot-restore.seed1.ts](probes/probe-snapshot-restore.seed1.ts)
- [probes/probe-snapshot-restore.seed1.out](probes/probe-snapshot-restore.seed1.out)
- [probes/probe-batch-rollback-fixed.seed1.ts](probes/probe-batch-rollback-fixed.seed1.ts)
- [probes/probe-batch-rollback-fixed.seed1.out](probes/probe-batch-rollback-fixed.seed1.out)

## Method

- Every cited `src/...ts#symbol` was checked in the current tree and traced to
  its live caller (or the absence of one).
- All probes are fixed seed `1`, use the public dispatcher surface only, and
  call no live model provider.
- A full 365-day live dispatcher year was not executed: one simulated day costs
  ~14 s in this environment (the probe measured ~5–6 s per `end_phase`). The
  committed seed-1 reference artifact was inspected instead and the limitation is
  recorded in [verification.md](verification.md).

