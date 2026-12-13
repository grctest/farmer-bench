# IP-5: replay determinism - recovered state vs a fresh seeded run

Objective 5 (replay determinism).

## Interruption point

After a kill and reopen, does replaying from the recovered snapshot reproduce
the uninterrupted state exactly, and does the verification path actually prove
it?

## What the design intends

`README.md`: "Deterministic and replayable - seeded draws across isolated
random streams; the same seed produces the same farm, byte for byte."
`lat.md/persistence.md#Canonical state and persistence`: `stateHash` returns
the canonical hash of the current state for snapshots. `lat.md/cli-commands.md`:
"a resumed replay whose state hash differs from the uninterrupted run exits 1."

## What the source does

Determinism of the engine:

- Stateless, coordinate-addressed RNG: `src/farmbench/core/rng.ts#uniform`
  (96-106) hashes `(seed, stream, day, phase, index)`; the module cache key
  includes the seed (`uniformCacheKey`, 182-199), so a different seed cannot
  read another seed's draw.
- No wall clock or `Math.random` in engine paths (grep over
  `src/farmbench/engine` finds only comments asserting their absence).
- Fixed tick order: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`
  (33-50) and `runTick` (87-120); canonical JSON sorts keys by UTF-16 code
  units (`src/farmbench/core/canonical.ts#compareCodeUnits`, 213-215).
- `src/farmbench/engine/facade.ts#endPhase` (301-351) refuses to advance a
  bankrupt run, so a replay stops at the same point.

The verification path is broken, however:

- `src/farmbench/cli/commands/replay.ts#runReplayResume` (189-287) sets
  `resumedStateHash = stateHash(session.run.state)` (249) but
  `uninterruptedStateHash = target?.stateHash ?? stateHash(run.state)` (250-
  251), where `target` comes from `store.readSnapshotStates` (215).
- `stateHash` is `src/farmbench/engine/facade.ts#stateHash` (447-449) ->
  `canonicalHash` (`canonical.ts:56-64`), i.e. SHA-256 over
  `farmbench-canonical-json-v1\0` + canonical JSON.
- `readSnapshotStates` (`run-store.ts:592-617`) returns `parsed.stateHash`
  from `parseSnapshotRow` (`snapshot-storage.ts:328-350`), which is the stored
  value written by `writeSnapshotImpl` as bare
  `sha256HexUtf8(canonicalStringify(state))` (`snapshot-storage.ts:72-73`,
  `canonical.ts:79-81`) - no domain prefix.
- The two strings can therefore never match when `--until-day` selects a
  target: `equal` is always false, `--strict` always exits 1 (274), and the
  non-strict run reports `equal: false` even after a perfect replay.
- Without `--until-day`, `target` is undefined and `targetTick` is the current
  tick (240), so the loop (241-248) runs zero times and the comparison is
  `stateHash(run.state)` against itself - a vacuous pass.
- The loop ignores every `end_phase` envelope (246): a rejected phase (round
  budget, failure lock) leaves the clock unchanged and the loop spins to the
  100,000 guard (244) instead of reporting the rejection.

## Source-derived state changes

Replay from the recovered snapshot re-executes the same deterministic ticks; the
state produced is expected to be identical for identical actions. The comparison
that should prove it compares different hash encodings of the same state.

## Rejection codes

- `LIMIT_REACHED` / `NOT_IN_REFLECTION` etc. are swallowed in the resume loop
  (see above).
- `RangeError('run ... has no committed snapshots to replay')` when the store
  is empty (`replay-cursor.ts:87-89`).
- Exit code 1 only under `--strict`; otherwise 0 (274).

## Score effects

None - replay is read-only and never writes a score. The defect is a false
negative in the project's own determinism verification, not a score change.

## Verdict

Engine determinism is well supported by the source. The resume equality check
is not: **MED-2**. One note that is not counted as a separate finding: resume
restores only `FarmState`, not session bookkeeping (round budgets, reflection
window, `lastReflectionResolved`), so an agent-visible replay can differ even
when the state hash matches (`createSession`, `dispatcher.ts:389-490`).

Runtime behavior not re-probed.
