# Failure point 2 - Atomic undo

Objective: state, ledger, transcript, idempotency keys and grid-map seams roll back together.

## Evidence matrix

| Seam | Captured | Restored | Evidence |
| --- | --- | --- | --- |
| Farm run state | Reference | Assigned back | `session-snapshot.ts:13, 71, 106` |
| Rounds / reflection counters | Yes | Yes | `:14-21, 72-79, 107-115` |
| `roundsByPhase` | Map copy | Map replaced | `:75, 110` |
| Reflection tracker | Revisions/posting count | `nextRevision` monotonic max; posting count restored | `:22-25, 81-84, 116-121` |
| `failureCounts` / `lockedCalls` | Copy | Monotonic merge (strikes kept) | `:26-27, 85-86, 122-134` |
| Idempotency keys | Map copy | Map replaced | `:28, 87, 135` |
| Transcript | Length | Truncated | `:29, 88, 136-140` |
| Persisted transcript length | Yes | Min(length) | `:30, 89, 137-140` |
| Grid store | Deep clone per entry | Map cleared and repopulated; rollup cache cleared | `:31, 90, 141-147` |
| Last reflection resolved | Yes | Yes | `:32, 91, 148` |
| Tool-name cache | Yes | Yes (then snapshot cache nulled) | `:33, 92, 149-150` |
| Store rows | Checkpoint ids | `truncateRunAfter` deletes later rows, resets watermarks | `:34, 93-98, 151-159`; `run-store.ts:1102-1123` |
| `harnessErrors` | **No** | **No** | `dispatcher.ts:299, 999-1005, 1475-1499` vs `session-snapshot.ts:11-35` |
| `gridWorld.lastStats` | **No** | **No** | `grid-tick.ts:301-318, 1358-1359` |
| Normalized ledger/event rows | Watermark only | Deliberately retained | `run-store.ts:1102-1123`; `lat.md/persistence.md:17` |

## Trace

- `invokeBatch` snapshots before the first call (`dispatcher.ts:1718`) and restores on the first non-ok result (`:1748`).
- `restoreSessionMutable` truncates the store to `snapshot.checkpoint` and sets `lastCommitted` to it (`session-snapshot.ts:151-159`).
- `truncateRunAfter` deletes day-log, memory, tasks, grid, snapshot and transcript rows after the checkpoint and resets posting/event watermarks to 0 (`run-store.ts:1085-1123`), so the next commit rescans and content-addressed inserts stay idempotent.

## Observed state changes, rejection codes, score effects

| Path | Observation | Rejection code | Score effect |
| --- | --- | --- | --- |
| State | Restored object reference | none | none |
| Ledger in state | Restored with state | none | none |
| Ledger table rows | Retained above checkpoint by design | none | none; replay evidence may show extra rows |
| Transcript | Tail dropped; store rows deleted | none | none |
| Idempotency | Failed batch keys dropped | none | Retry re-executes |
| Grid raster store | Cloned entries restored; rollup cache cleared | none | none |
| `harnessErrors` | Failed batch fault remains | none | Can set `failureClass: harness_error` and change `contentHash` |
| `lastStats` | Failed batch stats remain | none | diagnostics only |

## Result

**Atomic for the load-bearing state, incomplete for harness evidence.** State, ledger-in-state, transcript, idempotency and grid rasters roll back together. `harnessErrors` does not, and it is scored evidence (F-54-1). `lastStats` and retained normalized rows are documented/secondary (F-54-2, F-54-3).
