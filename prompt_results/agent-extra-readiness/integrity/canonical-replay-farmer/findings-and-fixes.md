# Findings and fixes - canonical replay

Ranked Critical / High / Medium / Low. Counts: Critical 0, High 1, Medium 1, Low 1.

## FB10-H1 - Two divergent state-hash definitions make replay-resume equality always false

- Severity: High
- Evidence class: source-verified
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (lines 72-73); `src/farmbench/persistence/run-store.ts#writeOpeningImpl` (lines 905-906); `src/farmbench/cli/commands/replay.ts` (lines 249-252); `src/farmbench/engine/facade.ts#stateHash` (lines 447-449)
- Why: persisted snapshot and opening hashes are `sha256HexUtf8(canonicalStringify(state))` - a bare SHA-256 of the JSON. The facade `stateHash` and the manifest use `canonicalHash(state)`, which hashes `farmbench-canonical-json-v1\0` + the same JSON. The replay-resume check computes `resumedStateHash = stateHash(...)` (prefixed) and compares it to `target.stateHash` read from `state_snapshot.state_hash` (unprefixed). Since the inputs differ by the domain prefix, the two digests are never equal for the same state. The comment at `snapshot-storage.ts:69-71` even claims the stored digest is `canonicalHash`, which is false. Result: `equal` is always false and `--strict` replay always fails, even for a correct replay.
- Exact fix: use `canonicalHash(state)` for `state_hash` in `writeSnapshotImpl`, `writeOpeningImpl`, and the v5/legacy backfill; or, if the bare digest must stay for backward compatibility, compare like-for-like in `replay.ts` by hashing the resumed state with `sha256HexUtf8(canonicalStringify(...))` against the stored value. Prefer one shared `stateDigest()` helper used by both layers.
- Positive regression scenario: run a fixed seed, persist snapshots, replay to a target tick; expect `resumedStateHash === target.stateHash` and `equal: true`.
- Negative regression scenario: mutate one persisted snapshot row's `state_json`; expect `STATE_HASH_MISMATCH` on read and `equal: false`.

## FB10-M1 - Replay timeline carries no frame hashes and is not bound to the manifest

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline` (lines 319-336)
- Why: the function merges day logs, events and transcript into a sorted timeline. It does not attach the snapshot `stateHash` per frame, does not re-execute, and is not compared to the sealed manifest anywhere. The prompt's guarantee "replay frames stay bit-identical" therefore has no enforcing code - the timeline will look identical even if the underlying state diverged, because it only reflects recorded artifacts.
- Exact fix: accept the persisted snapshot hashes (from `readSnapshotStates`) and emit a `stateHash` on each frame; add a verifier that compares the frame hashes to the manifest/opening hash before a replay is considered valid.
- Positive regression scenario: a correct replay yields frame hashes equal to the recorded snapshot hashes.
- Negative regression scenario: a tampered day-log payload changes the frame digest and fails verification.

## FB10-L1 - Snapshot persistence comment misstates the hash algorithm

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts` lines 69-71
- Why: the comment says "canonicalHash = sha256 over the canonical string", but the code calls `sha256HexUtf8(stateJson)` with no version prefix. This actively misleads readers about the FB10-H1 divergence.
- Exact fix: correct the comment, or better, change the code to actually call `canonicalHash` (see FB10-H1).
- Positive regression scenario: stored hash equals `canonicalHash(state)`.
- Negative regression scenario: existing migrated rows are re-hashed by a forward migration, not silently reinterpreted.
