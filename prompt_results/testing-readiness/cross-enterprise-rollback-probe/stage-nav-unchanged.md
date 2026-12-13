# Failure point 5 - NAV unchanged

Objective: a rolled-back batch leaves NAV and the canonical state hash identical to their pre-batch values.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| State identity restored | Yes | `session.run` is the pre-batch object (`src/farmbench/runner/session-snapshot.ts:106`). |
| Canonical hash unchanged | Yes by construction | `canonicalHash` is pure over current state (`src/farmbench/core/canonical.ts:56-64`); same object content -> same digest. |
| NAV unchanged | Yes for state | `computeNav` reads the restored state (`src/farmbench/engine/scoring.ts`); `navSnapshot` caches by state identity (`src/farmbench/engine/facade.ts:408-432`), and the pre-batch state's cached NAV is still valid because the object was not mutated by contract. |
| Snapshot cache | Cleared on restore | `session-snapshot.ts:150` sets `snapshotCache = null`, so the next envelope recomputes from restored state. |
| Observation caches | Not cleared | `OBSERVATION_CACHE` (`src/farmbench/engine/observe.ts:701-760`) and `OBSERVATION_BODY_CACHE` (`src/farmbench/providers/prompt.ts:484, 589-620`) are keyed by state identity plus options; the restored object's entries remain and describe the same content. |
| In-place mutation detectable | No | The snapshot holds the run by reference (`session-snapshot.ts:71`); a handler that mutated the state object in place would not be undone, and no before/after hash is compared. |
| Executed | Not re-probed | Runtime not re-probed. |

## Trace

- Pre-batch hash: `canonicalHash(session.run.state)`.
- After restore: the same object reference; recomputing gives the same digest.
- NAV: `navSnapshot` uses `NAV_CACHE` keyed by the state object; the restored object's entry was computed from the same content.
- Under `FARMBENCH_VERIFY_CACHE=1`, `navSnapshot` re-hashes the state on a cache hit and throws `CanonicalCacheMutationError` if the content drifted (`facade.ts:408-432`; `canonical.ts:120-131`).

## Observed state changes, rejection codes, score effects

| Path | Observation | Rejection code | Score effect |
| --- | --- | --- | --- |
| Rolled-back batch | State hash and NAV identical | none | none |
| In-place mutation by a handler | Not undone; verify flag can throw on the next NAV read | `CanonicalCacheMutationError` under `FARMBENCH_VERIFY_CACHE=1` | could corrupt the run |
| Snapshot cache after restore | Rebuilt | none | none |

## Result

**Unchanged by construction** for immutable updates, which the engine mandates. The residual hole is that rollback cannot detect an in-place mutation: it restores a reference, not a deep copy, and only the opt-in verify flag catches the drift later. See F-54-4.
