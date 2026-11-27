# Session recoverability

**Verdict: GUARDED.** A rejected call leaves the session usable; the three-strike lock is phase-scoped and terminated runs keep audit reads.

## Design intent

The prompt expects "after the rejection a valid call must still succeed in the next round." [[lat.md/tools.md#Dispatcher sessions]] documents the three-strike lock with `lockedUntilPhase: 'next phase'`.

## Source trace (source-verified)

- `src/farmbench/runner/dispatcher.ts:978` `LIMIT_REACHED` envelope on the third identical failing call; the lock carries `lockedUntilPhase: 'next phase'` ([[lat.md/tools.md#Dispatcher sessions]]).
- `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` deliberately keeps failure counts and locked calls monotonic across a failed batch — a rejected batch cannot erase strikes, but it also cannot create a permanent lock beyond the published phase scope.
- `src/farmbench/runner/phase-advance.ts#advanceSessionPhase` and `#phaseRoundKey` key rounds by `yearIndex:day:phase`; the lock reads the current phase, so the next phase clears it.
- `src/farmbench/runner/invoke-guards.ts:27-28` `isTerminatedCallBlocked(name)` returns false for `reflect` and any `get_*` read, so a bankrupt run remains auditable.
- `src/farmbench/runner/failure-classification.ts:37-55` does not change session state — it is a pure classifier.

## Observed state changes / rejection codes (source-derived)

- First and second identical failing calls return their specific guard codes and increment the strike count; a valid call in the same round is not blocked by the lock until the threshold is reached.
- After the threshold, the lock releases at the next phase; a valid call succeeds then. `needs runtime confirmation` for an instrumented strike sequence.
- Post-bankruptcy, mutations are refused but `reflect` and `get_*` reads succeed, preserving replay/observability.

## Assessment

Pass. No finding.
