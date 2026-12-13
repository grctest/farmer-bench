# Stage 5 - Replay determinism

Objective: replaying a deduplicated run must reproduce identical hashes. The canonical-state probe is `replay --resume [--until-day N] [--strict]`, which restores a persisted snapshot and compares the regenerated state hash against the uninterrupted run.

Design references: `lat.md/cli-commands.md#Replay, timeline, and diff`, `lat.md/persistence-formats.md#Snapshot storage module`, `lat.md/provenance-integrity.md#Snapshot integrity`.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `replay --resume`, `--until-day`, `--strict` routed to `runReplayResume` (`src/farmbench/cli/commands/replay.ts:189-287`, `:290-320`; `lat.md/cli-commands.md:43`). |
| Reachable | Yes | CLI replay on a run directory. |
| Executed | Not re-probed | Runtime not re-probed. |
| Effective | **No** | Two independent defects make the equality check meaningless (below). |
| Observable/recoverable | Yes | Emits `kind: 'run_replay_resume'` with `resumedStateHash`, `uninterruptedStateHash`, `equal`; `--strict` exits 1 when unequal (`replay.ts:254-274`). |
| Settled/durable | Yes | Read-only store; replay frame parsed and re-verified by `parseSnapshotRow` (`snapshot-storage.ts:328-350`). |
| Repeatable/economical | Yes | Stored canonical frames are content-addressed. |
| Regression coverage | **None** | `tests/unit/cli.test.ts:59-83` covers only malformed `--until-day`; no test asserts `equal` or exercises `run_replay_resume`. |

## Trace (source-verified)

1. Resume point: `const snapshots = store.readSnapshotStates(runId); const resumeAt = snapshots.at(-1);` (`replay.ts:215-220`) - always the **newest** snapshot.
2. Target: `[...snapshots].reverse().find((entry) => entry.clock.day <= untilDay)` (`:234-240`) - the newest snapshot at or before `--until-day`, i.e. `targetTick <= resumeAt.tick` for every valid `untilDay >= 1`.
3. Advance loop: `while (session.run.state.clock.ticks < targetTick)` (`:242-248`) - therefore never executes; `advancedPhases` is always 0.
4. Comparison (`:249-252`):
   - `resumedStateHash = stateHash(session.run.state)` - facade `stateHash` = `canonicalHash`, which prefixes `farmbench-canonical-json-v1\0` (`src/farmbench/engine/facade.ts:447-449`, `src/farmbench/core/canonical.ts:56-64`).
   - `uninterruptedStateHash = target?.stateHash` - the snapshot row's stored hash, written as bare `sha256HexUtf8(canonicalStringify(state))` with **no** domain prefix (`snapshot-storage.ts:73`), or the bare recomputation in `parseSnapshotRow` (`:335-349`).

Consequence: with `--until-day` the two values are hashes of the same bytes under different framings and can never be equal, so `equal` is always `false` and `--strict` always exits 1. Without `--until-day`, `target` is undefined and both sides call `stateHash` on the same state, so `equal` is always `true` - also vacuous. Neither branch can detect real replay divergence.

## Observed state changes, rejection codes, score effects

| Path | Observed | Rejection code | Score effect |
| --- | --- | --- | --- |
| Resume, no `--until-day` | Vacuous `equal: true` | none | none |
| Resume with `--until-day` | Always `equal: false` | CLI exit 1 under `--strict` | none (exit status only) |
| Snapshot read | Stored hash re-verified | `STATE_HASH_MISMATCH` on tamper | none |
| Replay frames (`--frames`) | Uses stored bare hashes consistently (`replay-cursor.ts:83-97`) | none | none |

## Result

**Fail** for the equality gate. The stored snapshot hash and the facade state hash are different digest domains, and the resume loop cannot advance because it starts at the newest snapshot. The deduplicated-run replay itself is sound (same canonical row content, same read path); the verification command that is supposed to prove it is broken. See F-50-1.
