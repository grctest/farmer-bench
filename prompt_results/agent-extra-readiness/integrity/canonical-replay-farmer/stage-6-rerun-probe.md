# Stage 6 - Re-run probe

Run the same fixed seed twice and compare hashes, frames and manifest byte-for-byte.

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | replay CLI reads snapshot states |
| Reachable | Yes | source-verified | `cli/commands/replay.ts:215` |
| Executed | Not re-probed | - | no dispatcher probe authorized |
| Effective | **No** | source-verified | hash definitions differ across layers |
| Observable/recoverable | Partial | source-verified | mismatch is reported as `equal:false` |

## Stage trace

- Tool/schema: `run_replay_resume` output.
- Registration/availability: replay CLI.
- Handler: after advancing to the target tick, `resumedStateHash = stateHash(session.run.state)` (`replay.ts:249`).
- Baseline: `uninterruptedStateHash = target?.stateHash ?? stateHash(run.state)` (`replay.ts:250-251`).
- Where `target.stateHash` comes from: `store.readSnapshotStates(runId)` (`replay.ts:215`) -> `parseSnapshotRow` (`run-store.ts:608-613`), whose `stateHash` is the stored `state_hash`.
- Stored `state_hash` definition: `sha256HexUtf8(canonicalStringify(state))` (`snapshot-storage.ts:72-73`; opening likewise `run-store.ts:905-906`).
- Resumed hash definition: `canonicalHash(state)` which prefixes `farmbench-canonical-json-v1\0` (`canonical.ts:56-64`).
- Consequence: for any persisted target the two strings can never be equal; `equal` is always false and strict mode always exits non-zero.
- Source symbol: `src/farmbench/cli/commands/replay.ts` lines 249-252; `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow`.
- Evidence class: source-verified.

## Assessment

Broken equality check. See FB10-H1. The manifest verification path is fine; the replay-resume comparison is not.
