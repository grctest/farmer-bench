# 02 — Replay and exactly-once posting

**Evidence class:** `runtime-probed`

Covers prompt requirements 2 (exactly-once) and 3 (no lost pass) across
interruption points A and C (see the per-point docs for raw observations).

## Exactly-once posting

The Night pass settlement posts ledger entries in `lat.md/finance-night.md`
order (interest accrual, obligations, transfers, lending tail …). Three
mechanisms protect against replay duplication:

1. **Atomic phase commit** — `src/farmbench/persistence/run-store.ts#commitPhaseImpl`
   (L1408) writes day log, snapshot, ledger/events and transcript in one
   transaction, so a crash cannot leave ledger rows without the matching
   snapshot (verified in [03-crash-mid-commit-transaction.md](03-crash-mid-commit-transaction.md)).
2. **Snapshot dedupe** — `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`
   (L62) reuses an existing `(run_id, tick, state_hash)` row.
3. **Content-addressed ledger/event rows** — `persistLedgerAndEvents` (L159)
   inserts with `ON CONFLICT (run_id, posting_id) DO NOTHING` and throws
   `ledger posting … changed after commit` if a conflicting payload appears
   (`lat.md/persistence.md#Canonical state and persistence`).

### Observed

- Recovered run (scenario A, after resume to tick 4): **19** postings,
  ids `POST-000001` … `POST-000019`, all unique, equal to the clean run's ids.
- Pre-Night state had 3 postings; the replayed Night added 16
  (`POST-000004` … `POST-000019`) — applied once, not twice, not skipped.
- Recovered DB ledger row count 19 == `state.ledger.postings.length` == clean
  run's 19.
- **Idempotent re-commit probe**: calling `commitPhase` again with the terminal
  state kept snapshots at 5 and ledger rows at 19 (`snapshotCountUnchanged`,
  `ledgerRowCountUnchanged` both true), confirming dedupe on retry.

## No lost pass

- Scenario A: the interrupted Night tick was re-run from the tick-2 snapshot;
  the recovered tick-4 state hash (`23f7d9e4…`) is identical to the clean run —
  the Night effects are present, so the pass was not silently skipped.
- Scenario C: the committed Night snapshot (tick 3) was read back and
  continued; its 16 postings were not re-issued.

## Score effects

`scoreFarmRun(opening, terminal, 'completed')` gives terminal NAV
`22,056,774` cents for both the recovered and the clean run — `scoresEqual:
true`. No double-post could inflate NAV because no duplicate posting exists.

## Residual gap

The guarantee is delivered by *deterministic re-tick + dedupe*, not by a
write-ahead journal. See [findings-and-fixes.md](findings-and-fixes.md) F1/F2.
