# Stage 7 - Replay

Stop and replay a seeded season from the persisted record; do rasters and final stateHash match the uninterrupted run?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `replay` / `replay --resume` CLI |
| Registration/availability | `cli/commands/replay.ts` |
| Handler | `restoreGridSnapshotsForReplay`, `runReplayResume` |
| Engine mutation | restores into a fresh world; resumed session advances phases |
| Scheduler/Night caller | `invokeTool(session, 'end_phase')` loop |
| Persisted state/invariants | reads newest snapshot rows; compares checksums and state hash |
| Observation/alert | `resumedMatches`, `equal`, exit code 1 in strict mode on mismatch |
| Ledger/NAV | state hash includes NAV-bearing state |
| Source symbol | `src/farmbench/persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay` (line 228); `src/farmbench/cli/commands/replay.ts:242-274`, `:344-377` |
| Evidence class | source-verified; runtime not re-probed |

## Trace

`runReplay` restores grid records with `restoreGridSnapshotsForReplay`, then creates a resumed session from the same records and compares `resumedChecksum === gridReplay.checksum` (`replay.ts:357`, `:371-377`). `runReplayResume` advances `end_phase` to the target tick and compares `resumedStateHash === uninterruptedStateHash`, returning exit 1 under `--strict` when unequal (`replay.ts:242-274`). Both rasters (via decoded deltas) and final state hash are checked. Not executed in this audit.

Correction (enhancement pass): the raster comparison holds only for the non-resume path. `runReplayResume` computes `restoredChecksum` (`replay.ts:233`) and `resumedChecksum` (`:265`) but never compares either - the strict verdict is the state hash alone (`:249-252`, `:274`). Grid truth is run-scoped and outside canonical state (`grid-tick.ts:282-288`), so this is a real evidence gap (NEW-01).

Result: **functional** by code path for the non-resume replay; resume mode proves the state hash, not the rasters. Runtime not re-probed.
