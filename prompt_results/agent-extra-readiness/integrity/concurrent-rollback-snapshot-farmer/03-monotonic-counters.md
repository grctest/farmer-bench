# Stage 3 — Monotonic counters

Failure counts and locked calls must stay monotonic so the three-strike lock survives a restore.

## Intent (docs)

`lat.md/runner-internals.md#...`: "Restore deliberately makes failure counts and locked calls monotonic — a failed batch must not erase the strikes it just earned".

## Source-verified

- `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable:122-134` merges the *live* `failureCounts` into the snapshot via `Math.max` (`:125-129`), unions every live `lockedCalls` key into the snapshot set (`:130-132`), then assigns both back (`:133-134`). A failed batch therefore keeps its newly earned strikes and lock. **[source-verified]**
- `reflectionTracker.nextRevision` also uses `Math.max` (`:116-119`), so revision numbers do not rewind. **[source-verified]**
- Live caller: `dispatcher.ts#invokeBatch:1653` calls `restoreSessionMutable` on the first `!result.ok`. **[source-verified]**

## Verdict

**Works.** Monotonicity is explicit and matches the documented contract; no finding on this stage.
