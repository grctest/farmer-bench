# Stage 3 - Monotonic counters

Do failure counts and locked calls stay monotonic so the 3-strike lock survives a restore?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Failure counts take the max | Yes | `src/farmbench/runner/session-snapshot.ts:125-129` | source-verified |
| Locked calls union | Yes | `src/farmbench/runner/session-snapshot.ts:130-132` | source-verified |
| Reflection revision monotonic | Yes | `src/farmbench/runner/session-snapshot.ts:116-119` | source-verified |
| 3-strike lock uses these counters | Yes | `src/farmbench/runner/dispatcher.ts` (LIMIT_REACHED path) | source-verified |

## Per-stage trace

- **Tool/schema**: `Map<string,number>` / `Set<string>`.
- **Registration/availability**: internal.
- **Handler**: before swapping, the current maps are folded into the snapshot copies.
- **Engine mutation**: `session.failureCounts`/`lockedCalls` replaced by the merged copies.
- **Scheduler/Night caller**: rollback path.
- **Persisted state/invariants**: n/a.
- **Observation/alert**: `clearingPhase`/`expectedRecoveryTick` published after three strikes.
- **Ledger/NAV**: n/a.
- **Source symbol**: `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable`.
- **Evidence class**: source-verified.

## What works

A failed batch cannot erase the strikes it just earned, exactly as documented. The reflection tracker revision also never goes backwards.

## What is broken or missing

None found. (`roundsUsed` is intentionally *not* monotonic - it is rolled back - which is correct for a transactional batch.)

## Fix

None.
