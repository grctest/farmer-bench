# Stage 5 - Restore

Does `restoreSessionMutable` reset every captured watermark and transcript/idempotency buffer?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Internal | Exported runner helper. |
| Reachable | Yes | Called on batch failure (`dispatcher.ts`, 1728). |
| Executed | Yes | On every non-exam batch failure. |
| Effective | Mostly | Restores all captured fields; `harnessErrors` is outside the snapshot. |
| Observable | Partial | Resulting hash/NAV only. |
| Settled/durable | Yes | `truncateRunAfter` to checkpoint. |
| Repeatable | Yes | Idempotent given the same snapshot. |

## Trace

`src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` (102-160):

- `session.run = snapshot.run` (106) - `run` identity is **not** reverted; it is reassigned to the saved reference.
- Counters, reflection flags, tracker (with `nextRevision` monotonic `Math.max`, 116-119).
- `failureCounts` and `lockedCalls` are **monotonic merged** (125-134): strikes earned in the failed batch survive, by design.
- `idempotency = snapshot.idempotency` (135); transcript truncated to `transcriptLength` (136); `persistedTranscriptLength` clamped (137-140).
- Grid store cleared then repopulated from `snapshot.gridStore` (141-144); `rollupCache.entries.clear()` (147).
- `lastReflectionResolved`, `toolNameCache` restored; `snapshotCache = null` (148-150).
- If a checkpoint exists and persistence is present: `truncateRunAfter` and `lastCommitted = checkpoint` (151-159).

- **Source symbol:** `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable`.
- **Evidence class:** source-verified.

## Result

Partial. Every captured seam is restored and the durable tail is truncated. The uncaptured `harnessErrors` list is left as-is (finding F09-1), and `run` restore relies on `run.state` never being mutated in place (finding F09-2).
