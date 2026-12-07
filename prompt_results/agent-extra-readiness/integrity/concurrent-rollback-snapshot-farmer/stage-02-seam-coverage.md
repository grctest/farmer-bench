# Stage 2 - Mutable seam coverage

Does `restoreSessionMutable` restore identity, round and reflection counters, failure counts, locked calls, idempotency envelopes, transcript lengths, grid state and the store checkpoint?

## Evidence matrix

| Seam | Captured | Restored | Evidence |
| --- | --- | --- | --- |
| run identity | Yes | Yes | `src/farmbench/runner/session-snapshot.ts:71`, `:106` |
| round counters | Yes | Yes | `:73-75`, `:110` |
| reflection counters | Yes | Yes (tracker monotonic) | `:76-84`, `:111-121` |
| failure counts | Yes | Yes (monotonic) | `:85`, `:125-134` |
| locked calls | Yes | Yes (monotonic) | `:86`, `:130-134` |
| idempotency envelopes | Yes | Yes (map swap) | `:87`, `:135` |
| transcript lengths | Yes | Yes (length only) | `:88-89`, `:136-140` |
| grid state | Yes | Yes (deep clone) | `:90`, `:141-144` |
| store checkpoint | Yes | Yes (truncate) | `:93-98`, `:151-159` |

Committed key-set contract: `tests/unit/zz-todo-v3-contracts.test.ts:224-255`.

## Per-stage trace

- **Tool/schema**: `SessionMutableSnapshot`.
- **Registration/availability**: internal runner API, re-exported.
- **Handler**: snapshot copies maps/sets; restore assigns them back.
- **Engine mutation**: restore rewrites `session.run`, maps and grid store.
- **Scheduler/Night caller**: invoked by `invokeBatch` on failure.
- **Persisted state/invariants**: `truncateRunAfter` reverts durable rows to the checkpoint.
- **Observation/alert**: n/a.
- **Ledger/NAV**: ledger/events are retained by design (not rolled back) - see `truncateRunAfterImpl` comment (`src/farmbench/persistence/run-store.ts:1076`).
- **Source symbol**: `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable`, `#restoreSessionMutable`.
- **Evidence class**: source-verified; committed-artifact for the key set.

## What works

Every seam in the documented list is captured and restored; the committed spec pins the key set so a new seam cannot be silently omitted.

## What is broken or missing

The transcript seam restores only the **length**, not the contents (F15-2). The checkpoint restore is run-scoped, not session-scoped (F15-1).

## Fix

See F15-1 and F15-2.
