# Stage 4 - Cache invalidation

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | Canonical cache and prompt-body cache are internal but exercised on every snapshot/prompt. |
| Reachable | Partial | `OBSERVATION_BODY_CACHE` is on the live prompt path; `canonicalStringifyCached` has no internal caller (only the dead `canonicalHashCached` and the public export). |
| Executed | Not re-probed | Runtime not re-probed. |
| Effective | Partially | Canonical cache is verifiable under `FARMBENCH_VERIFY_CACHE=1`; prompt-body cache is not. |
| Observable/recoverable | Partial | `CanonicalCacheMutationError` covers canonical only. |
| Settled/durable | N/A | Caches are in-memory. |
| Repeatable/economical | Yes | Identity-keyed WeakMap avoids re-serialization. |

## Trace

- Tool/schema: internal caches.
- Registration/availability: `canonicalStringifyCached` (`canonical.ts:39`); `OBSERVATION_BODY_CACHE` (`prompt.ts:482`).
- Handler: canonical cache verify path (`canonical.ts:120-131`); prompt body lookup (`prompt.ts:604-618`).
- Engine mutation: none; caches keyed by object identity.
- Scheduler/Night caller: every prompt build and any cached-hash caller.
- Persisted state/invariants: caches assume immutable state updates.
- Observation/alert: `CanonicalCacheMutationError` only under the opt-in flag.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/core/canonical.ts#canonicalHashCached`, `src/farmbench/providers/prompt.ts#buildDayPrompt`.
- Evidence class: source-verified.

## Result

Partial. The canonical cache is correct by contract and checkable under `FARMBENCH_VERIFY_CACHE=1`. `OBSERVATION_BODY_CACHE` is a second identity-keyed cache keyed on `session.run.state` plus an observation cache key (`prompt.ts:587-618`); it is not covered by that verification flag, so an in-place state mutation could serve a stale prompt body. See finding F-50-3.
