# Stage: NAV unchanged

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | `snapshotCached` returns `RunSnapshot` with `stateHash`, `navCents`, `navBasis` (`dispatcher.ts:644-669`). |
| Registration/availability | Called after rollback to correct earlier envelopes (`dispatcher.ts:1756`, `1775-1782`). |
| Handler | N/A (scoring read). |
| Engine mutation | NAV is derived, not stored on the session; restored state is the pre-batch state object. |
| Scheduler/Night caller | N/A. |
| Persisted state/invariants | `assertStateInvariants` accepts the restored state because it already passed at snapshot time. |
| Observation/alert | Corrected envelopes carry `stateHash: restored.stateHash` and `navCents: restored.navCents`. |
| Ledger/NAV | `computeNav` is a pure fold over state (`src/farmbench/engine/scoring.ts:777-783`, `674-760`); `canonicalHash` is deterministic (`src/farmbench/core/canonical.ts:56-64`). |
| Source symbol | `src/farmbench/runner/dispatcher.ts#snapshotCached`; `src/farmbench/engine/scoring.ts#computeNav`; `src/farmbench/core/canonical.ts#canonicalHash`. |
| Evidence class | source-verified |

## Trace

1. On rollback `session.snapshotCache = null` (`session-snapshot.ts:150`).
2. `snapshotCached(session)` finds no cache, calls `navSnapshot(session.run)` and
   `envelopeStateHash(session.run.state)` on the restored state
   (`dispatcher.ts:655-668`).
3. Because the restored state is structurally identical to the pre-batch state and both
   functions are pure/deterministic, NAV and the canonical hash equal their pre-batch
   values.
4. `envelopeStateHash` deliberately uses the uncached stringifier so an in-place nested
   mutation cannot reuse a stale subtree encoding (`dispatcher.ts:632-641`).

## Verdict

Stage satisfied. A rolled-back batch leaves NAV and the canonical state hash identical to
the pre-batch values (subject to the deliberate round charge, which does not enter state).
