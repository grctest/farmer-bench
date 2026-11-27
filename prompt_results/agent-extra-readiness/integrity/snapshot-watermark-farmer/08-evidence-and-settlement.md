# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year show cursors advancing once, or can rollback/replay rescan drop records — and can any of it change a decision?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| CLI no-op year steps | 1460 | `bun src/farmbench/cli.ts run --seed 1` |
| CLI terminal hash / NAV | `21cf24d5c9e9879…` / 20,052,656 cents | same run |
| Persisted session steps | 1460 (year 1, day 1, morning, tick 1460) | `probe-year.out.json` |
| Posting / event watermark | `393 / 3` | same, `readWatermarks` |
| State postings / events | `393 / 3` | same |
| `ledger` / `events` table rows | `393 / 3` | same SQLite counts |
| Watermark == state counts after year | `true` | `wmEqualsStateCounts` |
| Posting ids unique | `true` | `postingIdsUnique` |
| Snapshots / distinct hashes | `1825 / 1461` → 364 duplicate rows | `probe-year`, `probe-detail` |
| Duplicate tick values | 364 (ticks 4, 8, 12, …) | `probe-year` |
| Last replay frame postings | 393 (== watermark) | `frameLedgerView` on last frame |

## What works

- The append cursor is numerically exact over a full year: `wm = 393/3` after 1460 phases, matching state arrays and table rows, with unique posting ids. No row is skipped or double-inserted on the normal path.
- Transaction boundaries hold: in `phase` mode every successful commit appended one day log + one snapshot and advanced `wm` in lockstep (stage 3), and the force-rollback probe restored the watermark to its pre-rollback value with no ledger duplication (stage 6).
- The simulated year is real: 1460 ticks, four phases/day, terminal hash and NAV reproducible from the CLI, matching `lat.md/core-primitives.md#Calendar` and `lat.md/simulation.md#Phase clock`.
- Replay integrity is real per row: `parseSnapshotRow` rejects a bad hash (`STATE_HASH_MISMATCH`), and FK constraints reject deleting a referenced snapshot (stage 5).

## What is broken or missing for an AI agent

- **The cursor's only observable effect is a write to an unread table.** After `DELETE FROM ledger` and `DELETE FROM events`, replay returned the same 7 frames and the same 7 postings (`replayUnchangedAfterDeletingLedgerEvents: true`). Settlement (NAV, score, cash) reads `FarmState` from `state_json`; neither the cursor nor the normalized tables ever enters a decision. This is the "advisory-only" seam the lens suspected, and it is observable in the `--seed 1` probe.
- **The one place replay does duplicate rows is invisible to the cursor.** The 364 duplicate reflection snapshots are created because a phase commit has no dedup key — not because the watermark drifted. So "cursors advance exactly once" can be true while "replay produces each row exactly once" is false; the cursor cannot detect or prevent it.
- **Nightly mode decouples the cursor from the commit.** The live season path (`src/farmbench/season/attempt.ts:416`) uses `snapshotMode:'nightly'`; the probe showed `wm=2` while state had 3 postings mid-day, catching up only at night. Over a season the cursor is a once-per-day high-water mark, not a once-per-commit cursor (stage 4).
- **No settlement-facing evidence instrument.** Nothing in the public tool surface turns the 1460-tick run into a replay-status record: `get_replay_status` does not exist, `buildObservation` has no `persistence` view (stage 1), and `ValidityEvidence` V2/V3 collection does not consume `readWatermarks` (`lat.md/validity-evidence.md#Automated evidence assembly` is a separate, already-audited gap). The agent cannot prove exact-once behavior from inside the run.

## Fix

1. Give the commit a durable idempotency key and dedup snapshots by `(run_id, tick, state_hash)` (stages 3 and 7), then assert in replay that frame count and tick span match a persisted commit count.
2. Make the cursor load-bearing: drive replay's ledger/event view from `readWatermarks`-bounded normalized rows (or delete the tables and say so), and have `get_replay_status` surface both cursor values and the frame/duplicate counts to the agent.
3. Move `persistLedgerAndEvents` out of `writeSnapshotImpl` so the cursor advances on every commit in every snapshot mode, and add a `--seed 1` regression covering the season/nightly path.
4. Label the current state honestly in `lat.md/persistence-formats.md#Snapshot storage module` / `lat.md/runner-internals.md#Replay timelines and perturbation` until 1–3 land: cursors are exact-once counters over an unread append table; replay is snapshot-authoritative and currently emits one duplicate frame per day.

## Evidence citations

`src/farmbench/persistence/run-store.ts#commitPhaseImpl:1128-1157`, `#readSnapshotStates:573-598`; `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents:134-198`, `#parseSnapshotRow:242-258`; `src/farmbench/runner/phase-advance.ts#persistReflectionResolution:185-206`; `src/farmbench/season/attempt.ts:416`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`. `--seed 1` probes: `probe-year.out.json`, `probe-detail.out.json`, `probe-rollback.out.json` (`inertTables`), `seed1-run.out.txt`. `lat.md/persistence-formats.md#Snapshot storage module`, `lat.md/simulation.md#Phase clock`, `lat.md/core-primitives.md#Calendar`, `lat.md/validity-evidence.md#Automated evidence assembly`.
