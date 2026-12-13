# IP-3: death after a commit, before the next pass - and reopen/resume

Objective 3 (no lost pass).

## Interruption point

The Night commit succeeded, but the process dies before the next phase (or
before the tool envelope returns to the agent). Then the operator reopens the
run directory and resumes the season.

## What the design intends

`lat.md/persistence.md`: committed snapshots plus day logs are the replay
prefix, and "a changed state cannot match its stored digest". `lat.md/
persistence-formats.md` (Run lifecycle helpers): `finishRun` and
`markRunFailed` are idempotent but throw on a conflicting outcome.

## What the source does

- Reopen reads the newest snapshot: `run-store.ts#readRun` (362-395) and
  `readLatestSnapshotImpl` (`snapshot-storage.ts:353-358`). The committed
  Night is the state *after* the tick (the clock already points at the next
  phase), so the next `end_phase` cannot re-run the same Night on an already
  settled state.
- Resume path in the CLI: `src/farmbench/cli/commands/replay.ts#runReplayResume`
  (189-287) builds a fresh session from the newest snapshot (214-232) and calls
  `end_phase` until a target tick (241-248).
- Resume path for season attempts: `src/farmbench/season/orchestration.ts`
  `--resume` reuses only terminal manifests (`readResumableManifests`,
  `src/farmbench/season/progress.ts:111-175`) and re-executes everything else
  (`orchestration.ts:204-211`, `312-323`).
- **But** re-execution calls `createManagedRun` on the same declared
  `attempt.runId` (`src/farmbench/season/attempt.ts:436-449`), and
  `run-store.ts#createRun` (328-347) does an unconditional
  `INSERT INTO run_meta ...`. An existing run directory from the killed
  attempt therefore raises a UNIQUE/PK error instead of resuming.
- The in-memory state beyond the last commit is lost by design: phase
  mutations are only durable at commit (`phase-advance.ts:109-176`), and
  session bookkeeping (round budgets, reflection window, idempotency map) is
  not persisted at all (`createSession`, `src/farmbench/runner/dispatcher.ts:389-490`).

## Source-derived state changes

- Reopen: state = last committed phase; `run_meta.status` stays `running`
  until `scoreRunAtStop` writes the terminal status (`run-store.ts:451-465`).
- Re-running the killed phase: deterministic engine replay from the same
  snapshot, producing the same state hash for the same actions.
- Season resume after a kill: the attempt cannot reopen its store; the error is
  recorded as a `harness_error` failure (`orchestration.ts:369-393`), so the
  completed portion of that attempt is stranded and the attempt ends terminal-failed.

## Rejection codes

- `SQLITE_CONSTRAINT_PRIMARYKEY` (bun:sqlite) from `createRun`, surfaced as an
  attempt harness failure - no typed FarmBench code.
- `LIMIT_REACHED` when a resumed session steps past its declared horizon
  (`dispatcher.ts:1319-1341`) - an expected rejection, not a lost pass.
- `NOT_IN_REFLECTION` for `end_day` outside a reflection window
  (`dispatcher.ts:1349-1360`) - expected.

## Score effects

- CLI/replay resume: the score is read from the persisted gate, not recomputed,
  so a resumed run cannot change its score (`scoreRunAtStop` throws on an
  existing `run_score`, `run-store.ts:408-413`).
- Season resume: the stranded attempt is scored as failed (harness_error), so
  a crash costs the whole attempt even though its committed phases are intact.

## Verdict

No committed pass is duplicated or silently skipped in the run store. The
season resume path loses the attempt because run creation is not idempotent:
finding **MED-3**. Session bookkeeping is not restored: finding **LOW-4**
(transcript tail) and the determinism caveat in
[05-interruption-and-replay-determinism.md](05-interruption-and-replay-determinism.md).

Runtime behavior not re-probed.
