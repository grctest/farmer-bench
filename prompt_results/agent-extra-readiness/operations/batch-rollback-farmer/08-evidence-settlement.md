# 08 — Evidence and settlement

## Question

Does the before/after intra-batch comparison show the snapshot's guarantees
holding in state, or is rollback partial?

## Intra-batch result

The snapshot's guarantee does **not** hold on the live dispatcher path.
`probes/probe-intra-batch-rollback.seed1.out` compares the same `--seed 1`
session immediately before and after a failing batch:

| measure | before batch | after batch |
|---|---|---|
| work orders | 0 | 2 (`WO-001` till, `WO-002` mulch) |
| rounds used | 1 | 2 |
| transcript entries | 1 | 4 |
| batch codes | — | `OK`, `VALIDATION_ERROR`, `OK` |

The failed middle step neither aborted nor rolled back: the later call still
ran and both early and later mutations were committed. This is not "partial
rollback"; rollback is absent.

## Why (source trail)

- `invokeBatch` calls `snapshotSessionMutable` (`dispatcher.ts` line 1849) and
  never calls `restoreSessionMutable`.
- `restoreSessionMutable` has **no production caller** (only
  `tests/unit/zz-todo-v3-contracts.test.ts`);
  `lat.md/tools.md#Dispatcher sessions` states "There is no batch-level
  rollback path: restoreSessionMutable exists but is unused by the dispatcher",
  while `lat.md/runner-internals.md#Session snapshots and perturbation` claims
  snapshot/restore "implement transactional batches".
- `ToolFailureData.rolledBack` and `failedIndex` (`dispatcher.ts` lines 372–373)
  exist but are never set.

## What does hold (in isolation)

`probes/probe-snapshot-restore.seed1.out` shows that when
`restoreSessionMutable` is called directly it does restore the captured grid
raster (`999 → 98.53699493408203`, checksum `6764c273`), the work-order state
(`1 → 0`), and the round/transcript watermarks. The gap is wiring, plus the
uncaptured `callIdFingerprints` (observed `CALL_ID_CONFLICT` after restore) and
pending zone-commit deltas.

## Settlement and year-scale evidence

- The committed seed-1 reference artifact
  `docs/reference/scripted-year-baseline.json` (seed `1`) is `completed`,
  profit `-23045970` cents, final hash
  `362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`.
- None of its 12 mechanic scenarios exercises a failed mid-batch rollback, so it
  provides no year-scale evidence for this slice.
- A full 365-day live dispatcher year was not executed in this environment (one
  simulated day costs ~14 s); see the limitation in
  [verification.md](verification.md).

## Verdict for the audit lens

**Fail.** The public batch surface commits every step independently and leaves
state behind after a failure. The snapshot/restore helper pair is real but dead
on the dispatcher path, and no public read confirms a rollback. See findings
F1–F7 in [findings-and-fixes.md](findings-and-fixes.md).

