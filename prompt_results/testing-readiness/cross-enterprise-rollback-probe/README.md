# Cross-enterprise partial-settlement rollback probe

Failure-injection audit of batch transactional rollback in the FarmBench dispatcher:
a batch that mints an output in one enterprise and then fails before the dependent
enterprise consumes it must compensating-undo completely.

## Verdict

**Fully functional.** Original verdict -> enhanced verdict: **Fully functional -> Fully functional** (re-verified, unchanged). The batch snapshot/restore in
`src/farmbench/runner/session-snapshot.ts` captures every mutable seam required by the
probe (run identity, round counters, reflection tracker, idempotency map, transcript
length, deep-cloned grid store, durable store checkpoint) and restores them together on
the first failed call in `src/farmbench/runner/dispatcher.ts#invokeBatch`.

## Technical result

- Mint-then-fail is real: a successful call earlier in the batch commits state and
  idempotency entries before the failing call.
- On failure `restoreSessionMutable` reverts memory, truncates the durable rows written
  after the checkpoint via `RunStore.truncateRunAfter`, clears the roll-up cache, and
  resets `snapshotCache`, so the next `snapshotCached` recomputes NAV and the state hash
  from the restored state.
- Earlier successful envelopes are rewritten to `ok:false`, `code:VALIDATION_ERROR`
  with `reason: 'ROLLED_BACK'` and `rolledBack: true`.
- Two seams are deliberately **not** reverted: guard `failureCounts`/`lockedCalls` are
  monotonic, and one round is charged after restore. Both are documented intent, not
  defects.

## Economic result

NAV is not carried independently: `assembleNav` derives it from the restored state, and
`snapshotCached` re-derives it because the cache is nulled on restore
(`src/farmbench/runner/dispatcher.ts:644-669`). A rolled-back batch therefore returns
the pre-batch NAV. No cash is minted or stranded by the rollback path itself; the only
cost is the consumed round.

## Evidence setup

Seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm",
horizon 365 days. Runtime **not re-probed**; findings are source-verified.

## Stages

- [stage-mint-observed.md](stage-mint-observed.md)
- [stage-atomic-undo.md](stage-atomic-undo.md)
- [stage-no-stranded-output.md](stage-no-stranded-output.md)
- [stage-guaranteed-retry.md](stage-guaranteed-retry.md)
- [stage-nav-unchanged.md](stage-nav-unchanged.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings

None. See [findings-and-fixes.md](findings-and-fixes.md) for the ranked (empty) list and
the deliberate non-rollback seams recorded as observations.

## Enhancement pass

Re-derived the rollback path against current source (`dispatcher.ts#invokeBatch`,
`session-snapshot.ts#snapshotSessionMutable/#restoreSessionMutable`,
`run-store.ts#truncateRunAfterImpl`, `snapshot-storage.ts#persistLedgerAndEvents`).
Counts: confirmed 3 (the three observations), corrected 0, invalidated 0, new 0. All
five probe points remain satisfied by source; runtime not re-probed.
