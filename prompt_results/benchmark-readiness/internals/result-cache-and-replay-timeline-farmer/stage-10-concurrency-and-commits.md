# Stage 10 — Concurrency and commits

## Promise

`ProviderSemaphore` acquisition/release, `commitSessionPhase`, `snapshotSessionGrid` and `flushSessionTranscript` prevent double/lost transcript lines.

## Observed

`src/farmbench/runner/semaphore.ts#ProviderSemaphore` rejects non-positive/non-integer limits, returns an idempotent release token, queues waiters FIFO, removes aborted waiters and allows `acquire()` to return `null` after abort.

Probe:
```
sem active 1 waiting 1
sem after release 1 waiting 0 r2 function
sem aborted acquire null a1 release safe function
```
Double-calling the first release did not over-release; the queued waiter received the slot; an aborted acquire returned `null`.

`src/farmbench/runner/session-commit.ts#commitSessionPhase` commits only `transcript.slice(persistedTranscriptLength)`, merges checkpoints with `Math.max`, trims to 5,000 and adjusts `persistedTranscriptLength` by the same drop. `#flushSessionTranscript` flushes the tail at session close. Callers are live in `phase-advance.ts` (commit) and `season/attempt.ts` (flush/snapshot).

## Verdict

**Works by source inspection and semaphore probe.** The commit watermarks and trim arithmetic are consistent; no lost/duplicated transcript line was observed in the session probe.

## Fix

None.
