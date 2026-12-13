# Stage: phase commits, replay/resume and run-store reads

Docs: `lat.md/cli-and-operations.md` (Replay and reporting),
`lat.md/persistence.md` (Run store), `lat.md/runner-internals.md`
(Concurrency and commit helpers).

## Phase commits

Every successful phase advance goes through `advanceSessionPhase`
(`src/farmbench/runner/phase-advance.ts:107-174`), which calls
`commitSessionPhase` after `endPhase` produced a new run. The only no-commit
path is `advanced === run` (bankruptcy freeze) or a session without persistence,
so a dispatched phase is never silently uncommitted. Reflection closure commits
separately through `persistReflectionResolution` (`phase-advance.ts:177-223`).
`commitSessionPhase` (`runner/session-commit.ts`) owns transcript slicing,
checkpoint watermarks and grid snapshots; `snapshotSessionGrid` captures live
grid entries.

## Replay

- `openReplayCursor`/`stepCursor`/`seekCursor` are read-only and page with
  absolute frame indices (`lat.md/cli-and-operations.md:33`).
- `replay --resume` (`src/farmbench/cli/commands/replay.ts:189-287`) restores the
  newest snapshot, rehydrates grid truth from `readLatestGridSnapshots`, replays
  `end_phase` until the target tick and compares state hashes. `--strict`
  returns exit 1 on inequality.
- Target selection uses `entry.clock.day <= untilDay` over reversed snapshots
  (`replay.ts:234-240`). `untilDay` is day-of-year only, not bounded to
  1..365 and not year-qualified, so in a multi-year run `--until-day 100`
  resolves to the latest year's day <= 100 rather than a unique date. See
  DSF-08.
- The replay loop is bounded at 100,000 phases (`replay.ts:242-248`) and then
  reports the comparison instead of hanging.

## Run-store reads

`openRunStore` (`src/farmbench/persistence/run-store.ts:271-...`) opens a
versioned SQLite store; read-only handles skip migrations and assert the schema
through `PRAGMA user_version` (`lat.md/persistence.md:17`). Replay and archive
verification commands open read-only, so a verification cannot create a
database as a side effect (`lat.md/cli-and-operations.md:59`).
