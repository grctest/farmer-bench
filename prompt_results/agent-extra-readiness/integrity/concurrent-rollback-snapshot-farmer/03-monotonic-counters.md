# Stage 3 — Monotonic counters

Failure counts and locked calls must stay monotonic so a 3-strike lock survives a restore rather than being erased by the rollback that the strike caused.

## Intent (docs)

`lat.md/runner-internals.md#Session snapshots and perturbation` states: "Restore deliberately makes failure counts and locked calls monotonic — a failed batch must not erase the strikes that just earned the 3-strike `LIMIT_REACHED` lock".

## Source-verified chain

- `SessionMutableSnapshot` copies `failureCounts` and `lockedCalls` into fresh containers at snapshot time (`session-snapshot.ts:85-87`).
- On failure, `invokeBatch` calls `restoreSessionMutable` (`dispatcher.ts:1654-1655`) **after** the failed call has had a chance to increment the strike; `chargeSessionRound` is then called at `:1661` when the round budget allows.
- `restoreSessionMutable` merges `for (const [key, count] of session.failureCounts) if ((snapshot.failureCounts.get(key) ?? 0) < count) snapshot.failureCounts.set(key, count)` (`session-snapshot.ts:125-129`) and unions `for (const key of session.lockedCalls) snapshot.lockedCalls.add(key)` (`:130-132`) before assigning the containers back (`:133-134`). `reflectionTracker.nextRevision` is likewise protected with `Math.max` (`:116-119`).
- Live caller chain: `invokeBatch` ← provider/tool loop; `failureCounts`/`lockedCalls` are consumed by the per-round guard path documented in `lat.md/runner-internals.md#Guards, limits, and validation`.

## Verdict

**Functional.** The strike history and lock set are monotonic across rollback, and `reflectionTracker.lastPostingCount` is restored verbatim (`:120-121`). The only caveat is the cross-session row deletion in F1, which is orthogonal to these in-memory counters.
