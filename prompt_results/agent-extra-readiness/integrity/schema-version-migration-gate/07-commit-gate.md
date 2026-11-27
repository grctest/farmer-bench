# Stage 7 — Commit gate

## Question

Trace committing a session phase: does a legacy or future store block the commit, and is the commit gate consulted on every write entry point?

## Intended contract (docs)

`lat.md/persistence.md#Run store` (line 11): `openRunStore` "opens a versioned store with forward migrations, WAL mode, and read-only support" and the `RunStore` interface "covers run creation, phase commits, snapshot reads, day logs, inference requests, and transcript queries." `lat.md/runner-internals.md#Concurrency and commit helpers` (line 53): `[[src/farmbench/runner/session-commit.ts#commitSessionPhase]]` "owns transcript slicing, commit watermarks, and grid snapshots." The section-3 stage 7 asks whether a legacy or future store blocks the commit.

## What works

- **Writable open rejects a future store before any commit is possible.** `migrate` throws on `version > latest` (`run-store.ts:802-806`); probe `writableError` confirmed. A legacy writable store is migrated to 9 before `commitPhase` is available; probe `commitAfterMigration: 1`.
- **Daily phase commits are real state mutations with durable rows.** The seed-1 season committed 1825 snapshots, 1824 day logs, and 2550 transcript rows, and `commitSessionPhase` (`session-commit.ts:61-94`) wires each `end_phase` to `store.commitPhase` with a transcript slice and grid snapshots. WAL mode and `synchronous = FULL` are set at open (`run-store.ts:298-299`).
- **Commit transactions are atomic.** `commitPhaseImpl` (`run-store.ts:1128-1157`) wraps day log, snapshot, transcript, and pruning in one `db.transaction`; `tests/unit/persistence/run-store.test.ts:454-617` proves a trigger-induced event-write failure rolls back both the day log and snapshot.

## What is broken or missing for an AI agent

- **The commit path itself has no version gate.** `commitPhase` (`:488-511`) delegates straight to `commitPhaseImpl`; neither calls `readSchemaVersion`, `assertCurrentSchema`, nor `migrate`. Probe: on an already-open store, `commitPhase` succeeded with `user_version = 999` (`commitWhileFuture: "commit succeeded"`) and again with `user_version = 1` (`commitWhileLegacy: "commit succeeded"`). So "a legacy or future store blocks the commit" is true only at open, not at commit time.
- **`writeSnapshot`, `createRun`, `scoreRunAtStop`, and transcript/inference writes share the same gap.** Each is a method on the `RunStore` object and none re-checks the version. The only version-sensitive write branch is the `>= 5` watermark decision in `persistLedgerAndEvents` (`snapshot-storage.ts:141`), which is a mode switch, not a rejection.
- **No agent-visible commit result about schema.** `CommitPhaseResult` (`run-store.ts:99-104`) carries only row ids; an agent cannot tell whether a commit was made under a supported schema without an out-of-band read that also lacks a tool.

## Fix

1. Add a single `guarded(db, fn)` wrapper used by every mutating `RunStore` method; it calls `assertSupportedSchema(db)` (stage 2) before entering the method's transaction and throws a typed `UnsupportedSchemaError` on mismatch.
2. Re-check in `commitSessionPhase` before calling `commitPhase`, so an agent's phase commit fails closed if the store version changed since open.
3. Include `{ schemaVersion, latestSupportedVersion }` in `CommitPhaseResult` so the commit is self-describing for an agent and for evidence.

## Evidence citations

`src/farmbench/persistence/run-store.ts#openRunStore:281-313`, `#commitPhase:488-511`, `#commitPhaseImpl:1128-1157`, `#RunStore:112-225`; `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents:134-198`; `src/farmbench/runner/session-commit.ts#commitSessionPhase:61-94`; `tests/unit/persistence/run-store.test.ts:454-617`; `--seed 1` probe fields `phasesAdvanced`, `snapshotCount`, `dayLogCount`, `transcriptCount`, `userVersionAtEnd`, `commitWhileFuture`, `commitWhileLegacy`.
