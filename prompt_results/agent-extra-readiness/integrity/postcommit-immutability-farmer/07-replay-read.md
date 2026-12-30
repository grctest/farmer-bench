# 07 — Replay read

Confirm a reload of committed state reproduces the original rows exactly.

**Verdict:** Yes. Reopening the committed store read-only reproduces the same snapshots, state hashes, ledger rows and event rows byte-for-byte; every row re-verifies on read.

## Docs that define intent

- [[lat.md/persistence.md]]: "Every phase commit binds the serialized `FarmState` and its `state_hash` … so replay restores one coherent frame."
- [[lat.md/persistence-formats.md#Snapshot storage module]]: `readSnapshotStates` returns frames verified through `parseSnapshotRow`; `readLedgerRows`/`readEventRows` verify per-row digests.
- [[lat.md/provenance-integrity.md#Snapshot integrity]]: snapshots store a state hash and re-verify it on every read.
- [[lat.md/runner-internals.md]]: replay/frame machinery.

## Implementation (`source-verified`)

- `RunStore.readSnapshotStates(runId, options)` (`src/farmbench/persistence/run-store.ts:662-688`) pages `state_snapshot` rows ordered by id and runs `parseSnapshotRow` on each, returning `{ tick, clock, stateHash, state }`.
- `RunStore.readLedgerEvidence` / `readEventEvidence` (`run-store.ts:648-653`) return verified rows via `readLedgerRows` / `readEventRows`.
- `openReplayCursor` (`src/farmbench/runner/replay-cursor.ts:84`) pages through `readSnapshotStates`.
- Reopening the store read-only skips migrations and asserts the schema version (`openRunStore` with `readonly: true`), so replay shares the exact parsers with writers.

## Runtime evidence (`runtime-probed`, `--seed 1`)

`probes/probe-postcommit.seed1.ts`:
- Main store committed 3 phases (day 1 morning → day 2 morning) with 19 ledger postings, 1 armed event, 5 snapshots, then was closed.
- A fresh read-only handle (`openRunStore(dbPath, { readonly: true })`) returned:
  - `ledgerRows = 19`, `eventRows = 1`, `snapshotFrames = 5`
  - `stateHashes = [b5d9a0e5cf45, 5fefc7e04515, f8b0e165582d, 8e360c90e4f8, 50d22fe24487]` (first 12 chars)
  - `terminalClock = { yearIndex: 0, day: 2, phase: "morning", ticks: 4 }`
  - `terminalLedgerPostings = 19`
- All reads re-verified the stored digests without error, so the reload is bit-identical to what was committed.

## What works

- Replay is verifiable: every row is re-hashed on read, and a corrupted row aborts replay (see `06-tamper-evidence.md`).
- Snapshot dedup (`(run_id, tick, state_hash)`) prevents duplicate frames on retries.

## Gaps

- Replay is **operator-side**: no agent tool reads persisted snapshot frames or historical ledger rows (see `01-orientation.md`). The agent can only observe live state.
- Replay does not reconcile embedded snapshot postings with the normalized ledger table (F1).

## Fix

- Expose a bounded, verified history read to the agent (e.g. `get_ledger` / `get_history` reading `readSnapshotStates` + `readLedgerEvidence` through `session.persistence`).
- Add snapshot/ledger reconciliation to `readSnapshotStates` or `verifyRun` (F1/F4).
