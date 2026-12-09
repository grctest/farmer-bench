# Findings and fixes - canonical replay

Ranked Critical / High / Medium / Low. Counts: Critical 0, High 1, Medium 1, Low 1 (enhancement pass: Critical 0, High 1, Medium 4, Low 1).

## FB10-H1 - Two divergent state-hash definitions make replay-resume equality always false

- Severity: High
- Evidence class: source-verified
- Re-verified: `snapshot-storage.ts:72-73`, `run-store.ts:905-906`, `replay.ts:249-252`, `facade.ts:447-449`, `run-manifest.ts:62,115`, and the snapshot tamper check `snapshot-storage.ts:335-341` - source-verified in the enhancement pass; the definitions still diverge by the `farmbench-canonical-json-v1\0` prefix.
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (lines 72-73); `src/farmbench/persistence/run-store.ts#writeOpeningImpl` (lines 905-906); `src/farmbench/cli/commands/replay.ts` (lines 249-252); `src/farmbench/engine/facade.ts#stateHash` (lines 447-449)
- Why: persisted snapshot and opening hashes are `sha256HexUtf8(canonicalStringify(state))` - a bare SHA-256 of the JSON. The facade `stateHash` and the manifest use `canonicalHash(state)`, which hashes `farmbench-canonical-json-v1\0` + the same JSON. The replay-resume check computes `resumedStateHash = stateHash(...)` (prefixed) and compares it to `target.stateHash` read from `state_snapshot.state_hash` (unprefixed). Since the inputs differ by the domain prefix, the two digests are never equal for the same state. The comment at `snapshot-storage.ts:69-71` even claims the stored digest is `canonicalHash`, which is false. Result: `equal` is always false and `--strict` replay always fails, even for a correct replay.
- Exact fix: use `canonicalHash(state)` for `state_hash` in `writeSnapshotImpl`, `writeOpeningImpl`, and the v5/legacy backfill; or, if the bare digest must stay for backward compatibility, compare like-for-like in `replay.ts` by hashing the resumed state with `sha256HexUtf8(canonicalStringify(...))` against the stored value. Prefer one shared `stateDigest()` helper used by both layers.
- Positive regression scenario: run a fixed seed, persist snapshots, replay to a target tick; expect `resumedStateHash === target.stateHash` and `equal: true`.
- Negative regression scenario: mutate one persisted snapshot row's `state_json`; expect `STATE_HASH_MISMATCH` on read and `equal: false`.
- Improved fix (enhancement pass): a forward migration is mandatory if the stored digest changes. `parseSnapshotRow` verifies rows with the bare digest (`snapshot-storage.ts:335-341`) and the v5/v8 backfills write it (`run-store.ts:963,990`), so changing only the writers makes every existing store fail `STATE_HASH_MISMATCH` on read. Either (a) keep the bare digest for stored rows and compare like-for-like in `replay.ts` (lowest risk), or (b) bump the schema version, re-hash snapshot/opening rows in one migration, and update the parser in the same commit. Do not touch `events.row_hash`, which has its own bare-digest domain (`run-store.ts:891`). **Cross-report collision**: `writeSnapshotImpl` is the same function FB09-H1 proposes to change (insert a catalog-reference guard) - coordinate both edits to one function.

## FB10-M1 - Replay timeline carries no frame hashes and is not bound to the manifest

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline` (lines 319-336)
- Re-verified / scope correction: `buildFullReplayTimeline` is still a merge-only timeline (`replay-cursor.ts:319-336`, source-verified). However, the `--frames` cursor path does expose a per-frame `stateHash` (`replay-cursor.ts:16-23,92-99`; printed at `cli/commands/replay.ts:82`), taken from the stored bare snapshot digest. The precise statement is therefore "no frame digest is bound to, or checked against, the sealed manifest" - not "no frame digests exist". Severity stays Medium because nothing verifies the frames.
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
- Re-verified / scope extension: the same misstatement appears at `snapshot-storage.ts:321-327` ("Recomputing the canonical hash is the tamper check"), where the code actually recomputes `sha256HexUtf8(canonicalStringify(state))` at `:335`. Correct both comments in the same change.

## New findings (enhancement pass)

### NEW-01 - Replay resume with `--until-day` before the newest snapshot compares different points in time

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/cli/commands/replay.ts:216` (`resumeAt = snapshots.at(-1)`), `:234-240` (target selection), `:249-252`
- Why: the resume session always starts from the **newest** snapshot, but the baseline is the last snapshot with `clock.day <= untilDay`. When `untilDay` predates the newest snapshot, `targetTick < resumeAt.tick`, the advance loop is skipped, and the newest state's hash is compared with the older target's stored hash - a guaranteed mismatch even after the hash-domain bug in FB10-H1 is fixed. There is no validation that `untilDay` is at or after the resume point.
- Exact fix: resolve `target` first and set `resumeAt` to the last snapshot at or before the target tick (or reject `untilDay` earlier than the newest snapshot with a clear error). Only advance forward from the chosen resume point.
- Positive regression scenario: `replay --resume --until-day <day earlier than the newest snapshot>` on a consistent store reports `equal:true` after FB10-H1 is fixed, with `advancedPhases` covering exactly the target segment.
- Negative regression scenario: `--until-day` beyond the newest snapshot still resumes from the newest snapshot, advances, and reports the correct comparison.

### NEW-02 - Replay resume discards rejected `end_phase` envelopes and silently truncates at 100000 phases

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/cli/commands/replay.ts:241-248`
- Why: `await invokeTool(session, 'end_phase')` returns an envelope that is never inspected. After bankruptcy `end_phase` is rejected by the terminal guard (`runner/invoke-guards.ts:18-20`; `runner/dispatcher.ts:1196-1206`), so resuming a bankrupt run spins the full 100000-iteration cap before printing a hash result; a `LIMIT_REACHED` failure lock has the same effect. The cap exit is silent, so the output looks like a normal (unequal) replay rather than an aborted one.
- Exact fix: stop on a non-accepted envelope, surface its `code`/`reason` (and treat `BANKRUPT` as a terminal status), and return an error if the cap is reached before `targetTick`.
- Positive regression scenario: resuming a bankrupt run returns quickly with an explicit `bankrupt` status instead of `advancedPhases: 100000`.
- Negative regression scenario: a healthy resume reaches `targetTick` and still reports `equal:true`.

### NEW-03 - Strict replay verdict ignores the grid checksum it computes

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/cli/commands/replay.ts:233`, `:252`, `:265-266`, `:274`
- Why: `restoredChecksum` and `resumedChecksum` are computed and printed, but `equal` compares only the state hashes and the strict exit is `strictEnabled && !equal` (`:274`). A replay whose spatial grid diverges while the state hash matches still passes `--strict`, so the "bit-identical" gate does not cover a persisted component of the run.
- Exact fix: add a `gridEqual = restoredChecksum === resumedChecksum` field and include it in the strict verdict (keep `equal` for the state hash or rename the combined result).
- Positive regression scenario: a tampered grid snapshot yields `gridEqual:false` and `--strict` exits non-zero even when the state hash matches.
- Negative regression scenario: a faithful replay with matching grid still exits 0.

## Enhancement pass summary

| Finding | Original | Disposition | Notes |
| --- | --- | --- | --- |
| FB10-H1 divergent state-hash definitions | High | Confirmed | Still always-false for a persisted target; fix improved (migration + parser; collides with FB09-H1 in `writeSnapshotImpl`). |
| FB10-M1 timeline frames not bound to manifest | Medium | Corrected (scope) | `--frames` cursor does carry stored per-frame hashes; no digest is bound to the manifest. |
| FB10-L1 misleading hash comment | Low | Corrected (scope) | Same misstatement also at `snapshot-storage.ts:321-327`. |
| NEW-01 until-day before newest snapshot | Medium | New | Compares different ticks. |
| NEW-02 ignored end_phase rejection / silent cap | Medium | New | Bankrupt resume spins to 100000. |
| NEW-03 strict verdict ignores grid checksum | Medium | New | Grid divergence passes `--strict`. |

Counts: confirmed 1, corrected 2, invalidated 0, new 3. Overall verdict unchanged (**Partially functional**).

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| FB10-H1 two divergent state-hash definitions | High | OPEN | `persistence/snapshot-storage.ts:72-73` and `persistence/run-store.ts:905-906` still write the bare digest while `replay.ts:249-252` compares it to the prefixed `stateHash` (`engine/facade.ts:447-449`). No register fix. |
| FB10-M1 replay timeline carries no manifest-bound frame hashes | Medium | OPEN | `runner/replay-cursor.ts:319-336` still merges recorded artifacts only; no frame digest is bound to or checked against the sealed manifest. |
| FB10-L1 hash comments misstate the algorithm | Low | OPEN | `persistence/snapshot-storage.ts:69-71` still says canonicalHash while `:73` and `:335` use `sha256HexUtf8`; the same misstatement remains at `:321-327`. |
| NEW-01 `--until-day` before the newest snapshot compares different ticks | Medium | OPEN | `cli/commands/replay.ts:216` resumes from the newest snapshot while `:234-239` may select an older target; no ordering validation exists. |
| NEW-02 rejected `end_phase` envelopes ignored; silent 100000-phase cap | Medium | OPEN | `cli/commands/replay.ts:242-248` discards the `invokeTool` envelope and exits the cap silently. |
| NEW-03 strict replay verdict ignores the grid checksum | Medium | OPEN | `cli/commands/replay.ts:233,265` compute the checksums but `:252,274` decide on state hashes only. |
<!-- closure-pass:end -->
