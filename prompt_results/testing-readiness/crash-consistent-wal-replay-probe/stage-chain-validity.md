# Stage: chain validity

## Claim under test

"State hashes, row hashes and the run manifest verify after recovery."

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | `parsePersistedState`, `parseSnapshotRow`, `readLedgerRows`, `readEventRows`. |
| Registration/availability | `verifyRunManifest` (`src/farmbench/persistence/run-manifest.ts:77-135`); `verifyRunArchiveManifest` (`archive.ts:226-247`). |
| Handler | N/A (persistence read). |
| Engine mutation | Snapshot stores `state_hash`; read recomputes it (`snapshot-storage.ts:328-352`). |
| Scheduler/Night caller | N/A. |
| Persisted state/invariants | Mismatch raises `PersistedDataError` `STATE_HASH_MISMATCH`; row mismatch raises `ROW_HASH_MISMATCH`. Manifest verification also re-runs `assertStateInvariants` and compares `stateHash`, `catalogHash` and provenance (`run-manifest.ts:84-118`). |
| Observation/alert | Typed errors instead of suspect state (`persisted-json.ts`). |
| Ledger/NAV | Archive root is `canonicalHash` over sorted `{path,size,hash}` entries, so traversal order cannot change it (`archive.ts:149-157`, `250-257`). |
| Source symbol | `src/farmbench/persistence/run-manifest.ts#verifyRunManifest`; `src/farmbench/persistence/archive.ts#verifyRunArchiveManifest`. |
| Evidence class | source-verified |

## Trace

1. On reopen, snapshots are parsed and their stored hashes recomputed.
2. Ledger/event rows are verified per row on read.
3. `verifyRunManifest` re-checks state hash, catalog hash and run-mode provenance, returning
   `false` for missing/malformed JSON but propagating I/O errors (`run-manifest.ts:119-134`).
4. Archive verification rebuilds the tree and compares the canonical root.

## Verdict

Satisfied. One caveat: the `replay --resume` path does not call `verifyRunManifest` before
resuming; it relies on snapshot/row verification and its own hash equality check. This is
recorded as an observation, not a finding, because replay is read-only and reports
`equal:false` on divergence.
