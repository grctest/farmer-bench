# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show cursors advancing once, or can rollback or replay rescan drop records?

## What evidence exists (committed)

| Artifact | What it proves | Cursor evidence |
|---|---|---|
| `docs/reference/scripted-year-baseline.json` | three fixed seeds (`1`,`2`,`3`) over 365 days with opening/terminal NAV, profit, `finalHash`, 120 lens counterfactuals | none — it is an in-memory scripted run with no run store, so it says nothing about snapshot/watermark behaviour |
| `tests/unit/persistence/integrity.test.ts` (`incremental phase commits`) | re-committing identical state appends no ledger rows; `posting_watermark`/`event_watermark` equal the state array lengths | yes, for the watermark increment |
| `tests/unit/p0-canonical-persistence.test.ts` | a retried reflection commit reuses the snapshot id and the day-log id; tampered ledger rows fail `ROW_HASH_MISMATCH` | yes, for dedupe and row hashes |
| `tests/unit/persistence/transcript-evidence.test.ts` | `checkpointRun` + `truncateRunAfter` removes day logs, snapshots, tasks, memory and transcript past the checkpoint | yes, for rollback |
| `tests/unit/persistence/migration-verification.test.ts` | legacy stores migrate v1→v10 and rows verify | yes, for migration |

No committed artifact records a persisted 365-day season's cursor values, snapshot counts, store size or archive size. No `--seed 1` dispatcher probe was run here (operator brief: static evidence only, no tests or season simulations).

## F-05 (Medium) — a resumed season re-runs in-flight attempts into their existing run store

Trace:

```
orchestrateSeason (season/orchestration.ts)
  resumed = readResumableManifests(...)      // only completed/failed events WITH a manifest
  working = ordered.filter(a => !resumed.has(a.runId))   // includes 'started'/crashed attempts
  worker → executeAttempt → executeAttemptInner
    → createManagedRun({ runId: attempt.runId, ... })   // attempt.ts
      → createRunDirectory(...)  // mkdir recursive: reopens the existing directory
      → acquireRunLock(...)      // stale lock reclaimed when pid is dead
      → store.createRun(...)     // run-manager.ts
        → INSERT INTO run_meta (run_id ...)   // run-store.ts#createRun
```

`run_meta.run_id` is the PRIMARY KEY (`migrations.ts` v1). An attempt that was killed mid-run leaves a `started` progress event and a populated run directory; on `--resume` it is not in `resumed`, so it is executed again with the same deterministic `runId` (`${seasonId}:${modelKey}:${seed}:${runNumber}`), and `createRun` fails with a UNIQUE constraint. The attempt is then recorded as a harness failure and the committed snapshots/ledger of the crashed run are abandoned (a same-seed replacement gets a different run id). Nothing corrupts scored evidence (the failure is non-rankable), but resume cannot continue the committed cursor.

Fix: in `executeAttemptInner`, detect an existing store for the run id and resume it from `readLatestSnapshot` + `readLatestGridSnapshots` with `checkpointRun` cursors, or allocate a fresh run id for the retry and keep the old directory as evidence. Also write an `interrupted` progress event for in-flight attempts before re-execution so they can be classified.

## Lifetime of the 365-day cursor

For a persisted AI season attempt: `snapshotMode: 'nightly'` → one `state_snapshot` per night (365), plus tick 0 and the terminal write; the posting/event watermarks advance to the full array lengths at each of those writes; the transcript cursor advances per phase commit; the day-log ids advance per phase. The arithmetic is exactly-once, but the store is not bounded: [F-01](../findings-and-fixes.md#f-01-high) estimates tens of GB of grid JSON for one 40-acre field over 365 nights against an 8 GiB archive cap, which would fail the attempt at archive time after the season.

## Assessment by stage

| Stage | Result |
|---|---|
| 1 Orientation | adequate; cursor unobservable (F-10) |
| 2 Watermark read | live helper, not a replay authority (F-08, F-10) |
| 3 Commit phase | transactional and deduped; grid append unbounded (F-01) |
| 4 Watermark write | atomic today; count-not-identity (F-03); retention gap (F-07) |
| 5 Row parsing | verified by hash when present; NULL accepted (F-02, F-13) |
| 6 Rollback probe | primitive correct but production-dead (F-04, F-09) |
| 7 Replay probe | snapshot replay complete; seek/resume cursor bugs (F-06, F-14, F-15) |
| 8 Evidence | no committed end-to-end cursor artifact; resume conflict (F-05) |

**Verdict: AT RISK.** The exactly-once cursor contract holds on the live commit path and replay of committed snapshots is lossless, but a full persisted 365-day season is not proven and is threatened by the grid snapshot growth, while rollback/resume capabilities are either dead or mis-bound. Priority order: F-01, then F-05, F-06, F-03, F-02, F-04.

Evidence: source-verified (files cited above); committed-artifact (`docs/reference/scripted-year-baseline.json`, `tests/unit/persistence/*` read as source); runtime-probed: none.
