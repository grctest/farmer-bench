# Stage 5 — Persisted read boundary

## Question

Does a reloaded snapshot get checked before the agent can act on it?

## Intended contract

`lat.md/state-model.md#Canonical envelopes:15-22` and `lat.md/error-model.md`: persisted state is validated on read and failures surface as typed errors.

## Evidence

- **Source-verified:** `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow:327-346` recomputes the canonical hash (`sha256HexUtf8(canonicalStringify(state))`, `:335`) and rejects mismatches with `PersistedDataError('STATE_HASH_MISMATCH')`, then calls `assertStateInvariants(state)` at `:344`, wrapping failures as `PersistedDataError('INVALID_PERSISTED_DATA')`.
- **Source-verified:** `src/farmbench/cli/commands/verify-run.ts:28` and `facade.ts#restoreRun:245,307` also assert invariants on restore/verify.
- **Source-verified gap:** no memory validator exists in the hub (sibling audit finding F2 there), so persisted memory is not checked despite this gate.

## Verdict

**Works for FarmState proper.** No new finding at this stage (memory gap tracked in the agent-memory audit).
