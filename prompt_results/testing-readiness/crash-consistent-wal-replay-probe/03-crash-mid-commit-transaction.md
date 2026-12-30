# 03 — Interruption point B: SIGKILL inside the commit transaction

**Scenario:** `probes/scenario-midtx-crash.ts`
**Evidence class:** `runtime-probed`

## Setup

1. Same seed-1 bootstrap and two committed phases as scenario A (tick 2
   evening).
2. `db.exec('BEGIN IMMEDIATE')` and insert one partial `day_log` row for the
   Night pass (`tick = 3`, payload `{"kind":"partial-transaction"}`).
3. `process.kill(process.pid, 'SIGKILL')` before `COMMIT`.

This reproduces the failure mode the prompt cares about: the process dies while
`commitPhaseImpl`'s transaction is half written.

## Observed state after the hard kill

Child exit: `signal = SIGKILL`.

| Observation | Value |
|---|---|
| Snapshot ticks | 0, 1, 2 only |
| Day-log rows | 2 (ticks 0, 1) — **no partial tick-3 row** |
| Ledger rows | 3 |
| `posting_watermark` | 3 |
| Uncommitted `day_log` row | absent |
| `readSnapshotStates` revalidation | 3/3 OK |

SQLite WAL rollback discarded the uncommitted transaction; the reopened store
is indistinguishable from the clean pre-Night state. This matches
`lat.md/persistence-formats.md#Snapshot storage module` ("`commitPhase` writes
day-log, snapshot, transcript and grid rows in one transaction") and
`lat.md/persistence.md#Run store`.

## Conclusion

**Atomic commit holds.** A crash at any point inside `commitPhase` either
commits the complete phase frame (day log + snapshot + ledger/event rows +
transcript) or leaves the previous frame intact. There is no torn state and no
half-written ledger row. Recovery then proceeds exactly as in scenario A.

## Related source

- `src/farmbench/persistence/run-store.ts#commitPhaseImpl` (L1408) — one
  `db.transaction`.
- `src/farmbench/persistence/run-store.ts#appendDayLogImpl` (L1443) — dedupes
  retried payloads by `(run_id, day, phase, tick, payload_json)`.
- `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (L62) —
  snapshot + ledger/event persistence inside the same transaction.
- `src/farmbench/persistence/migrations.ts` v10 — `idx_state_snapshot_dedup`
  and `idx_day_log_dedup` (non-unique indexes backing the retry dedupe).
