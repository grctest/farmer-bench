# Stage 5 — Persisted read boundary

## Contract

A reloaded snapshot must be checked before the agent can act on it.

## Implementation and live-caller chain

`snapshot-storage.ts#parseSnapshotRow:328-350` verifies `state_hash`, calls `assertStateInvariants(state)` at `:344`, and wraps failures in `PersistedDataError`. `run-manifest.ts:84` and `verify-run.ts:28` also validate.

## Evidence

- **source-verified:** read chain `run-store.ts:599/887 → parseSnapshotRow → assertStateInvariants`.

## Verdict

**Works.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
