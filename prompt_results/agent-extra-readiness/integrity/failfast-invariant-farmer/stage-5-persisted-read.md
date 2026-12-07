# Stage 5 — Persisted read boundary

Does a reloaded snapshot get checked before the agent can act on it?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Snapshot parse validates load-bearing shape | Yes | `parsePersistedState` in `snapshot-storage.ts:332` |
| Digest recomputed on read | Yes | `snapshot-storage.ts:335-342` (`STATE_HASH_MISMATCH`) |
| Hub runs on parsed state | Yes | `snapshot-storage.ts:343-348` |
| Hub failure mapped to persisted-data error | Yes | `INVALID_PERSISTED_DATA` wrapper |
| Restore path validates | Yes | `facade.ts:278` (`restoreRun`) |
| Run manifest validates | Yes | `persistence/run-manifest.ts:84` |
| CLI verify validates | Yes | `cli/commands/verify-run.ts:28` |

## Per-stage trace

- **Tool/schema:** no agent tool; persistence seam.
- **Registration/availability:** snapshot store read (`readSnapshotImpl`).
- **Handler:** `parseSnapshotRow`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** `parsePersistedState` → hash check →
  `assertStateInvariants`.
- **Observation/alert:** `PersistedDataError` with `INVALID_PERSISTED_DATA`,
  `STATE_HASH_MISMATCH` or `ROW_HASH_MISMATCH`.
- **Ledger/NAV:** ledger cash/term-loan reconciliation runs inside the hub.
- **Source symbol:** `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow`;
  `src/farmbench/engine/facade.ts#restoreRun`.
- **Evidence class:** source-verified.

## What works

A tampered or corrupt snapshot cannot be loaded silently: the digest is checked
first, then the hub. `restoreRun` also checks catalog references and domain
capabilities after the hub.

## What is broken or missing

Nothing for this lens. The typed `parseCanonicalEnvelope` is not used here (see
Stage 4), but the actual boundary is validated.

## How to fix

No fix required.
