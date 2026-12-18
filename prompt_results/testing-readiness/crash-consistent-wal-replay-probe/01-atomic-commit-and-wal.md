# 01 - Commit boundary and WAL

Prompt criterion 1: the Night pass writes a recoverable journal entry before it
mutates committed state.

## What the code does

`src/farmbench/persistence/run-store.ts#openRunStore` (303-338) configures a
writer with `PRAGMA foreign_keys = ON`, `busy_timeout = 5000`,
`journal_mode = WAL` and `synchronous = FULL` (315-325). `synchronous = FULL`
under WAL makes a committed transaction durable across a process crash or power
loss.

`#commitPhaseImpl` (1274-1307) is one `db.transaction(...)` that writes, in
order:

1. the day-log row (`appendDayLogImpl`, 1310-1333);
2. the state snapshot, when the cadence says so (`writeSnapshotImpl`,
   `snapshot-storage.ts` 62-107);
3. the transcript slice (`appendTranscriptEntriesImpl`, 1114-1136);
4. snapshot pruning.

Either the whole transaction commits or none of it does. There is no
per-Night-pass journal: the Night finance subsystems
(`src/farmbench/engine/finance-system.ts#createFinanceSystem`, documented in
`lat.md/finance-night.md`) run against in-memory state inside
`src/farmbench/engine/tick.ts#runTick`, and `src/farmbench/runner/session-commit.ts#commitSessionPhase`
(77-110) persists only at the phase boundary. A crash mid-Night therefore loses
the uncommitted Night, and the deterministic engine re-runs it from the previous
phase snapshot.

## Hard-kill probe

Scratch probe `/tmp/opencode/probe55.ts` spawned a child process that opened a
SQLite database in WAL mode with `synchronous = FULL`, inserted one committed
row, began a transaction, inserted a second row and then sent itself `SIGKILL`.

Observed:

- child exit: `signal: "SIGKILL"`, no exit code;
- after reopening: exactly one row, `committed-before-crash`;
- the `uncommitted` row was discarded on WAL recovery.

## Atomic file writes

`src/farmbench/persistence/atomic-write.ts#writeFileAtomic` (14-40) writes a
temp file with mode `0600`, `fsync`s it, closes it and renames over the
destination; `#writeFileAtomicExclusive` (47-86) uses `link` so an existing
destination is never replaced. Both clean up the temp file in `finally`. The
rename is atomic within a filesystem; the parent directory is not `fsync`ed,
which is a durability nuance rather than a torn-write risk (see F4).
