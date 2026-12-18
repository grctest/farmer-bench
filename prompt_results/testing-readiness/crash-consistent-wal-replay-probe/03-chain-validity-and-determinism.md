# 03 - Chain validity and determinism

Prompt criteria 4-5: state hashes, row hashes and the run manifest verify after
recovery, and a fresh run from the same seed reproduces the recovered state
exactly.

## Manifest and row hashes (runtime-probed)

From `/tmp/opencode/probe55.ts` on a real `createRun({seed:'1'})` state:

| Check | Result |
|---|---|
| `writeRunManifest` then `verifyRunManifest` | true |
| verify with a wrong catalog hash | false |
| verify with a tampered state (cash +1c) | false |
| snapshot row rewritten without updating `state_hash` | read throws `PersistedDataError:STATE_HASH_MISMATCH` |
| `writeRunArchiveManifest` then `verifyRunArchiveManifest` | true |
| change a file after the archive manifest | false |
| `verifyRunArchive` against a stale manifest | false |

`snapshot-storage.ts#parseSnapshotRow` (338-360) re-canonicalizes the parsed
state and recomputes its digest, so whitespace-only edits are tolerated but any
semantic edit fails. `readLedgerRows`/`readEventRows` do the same per row via
`parseHashedRow` (`ROW_HASH_MISMATCH`).

## Replay determinism (runtime-probed)

`/tmp/opencode/probe55-resume.ts`:

1. uninterrupted: create run, four `endPhase` calls -> hash
   `a7083315...df94d`, clock day 2 morning, ticks 4;
2. interrupted: create run, two `endPhase` calls, commit that state to a real
   run store, close, reopen read-only, `restoreRun` from the persisted
   snapshot, then two more `endPhase` calls.

The resumed hash was identical (`a7083315...df94d`, day 2 morning, ticks 4).
A second `createRun` with the same seed also produced the same opening hash.

## Not re-probed

- A real OS kill between two Night passes inside a live season: the phase
  transaction and the deterministic re-run cover it, and the kill probe above
  validates the WAL recovery mechanism itself.
- Archive under an active concurrent writer (the busy-checkpoint case).
- `bun test`, the check chain and benchmark scripts were not run.
