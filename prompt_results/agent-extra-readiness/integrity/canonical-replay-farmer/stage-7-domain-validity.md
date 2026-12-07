# Stage 7 - Domain-validity gap

Probe whether a state that is hash-valid but domain-invalid still passes verification.

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `verifyRunManifest`, `parseSnapshotRow` |
| Reachable | Yes | source-verified | persistence public API |
| Executed | Not re-probed | - | no probe executed |
| Effective | Yes | source-verified | invariants checked before hash acceptance |
| Observable/recoverable | Yes | source-verified | returns false / throws `PersistedDataError` |

## Stage trace

- Tool/schema: manifest + snapshot verification.
- Registration/availability: `public/persistence.ts`.
- Handler: `verifyRunManifest` calls `assertStateInvariants` before comparing the hash (`run-manifest.ts:84`); `parseSnapshotRow` also validates invariants (`snapshot-storage.ts:343-348`).
- Engine mutation: none.
- Scheduler/Night caller: not applicable.
- Persisted state/invariants: `schemaVersion`, ledger, finance and the full invariant hub (`invariants.ts:117-203`).
- Observation/alert: invalid state is rejected even if the hash matches.
- Source symbol: `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Evidence class: source-verified.

## Assessment

The suspected gap is **not** present: both the manifest verifier and the snapshot parser validate domain invariants independently of the hash. A matching hash alone is not accepted.
