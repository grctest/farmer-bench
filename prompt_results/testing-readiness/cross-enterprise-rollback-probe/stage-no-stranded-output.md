# Failure point 3 - No stranded output

Objective: no unbacked inventory lot, dangling work order or half-written payable survives the failure.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| State is one value | Yes | `session.run.state` holds inventory, work orders, obligations and ledger together (`src/farmbench/engine/state/types.ts#FarmState`). |
| Rollback restores the whole state | Yes | `session.run = snapshot.run` (`src/farmbench/runner/session-snapshot.ts:106`). |
| Grid is separate | Yes | Grid world rasters restored from cloned entries (`:141-147`). |
| Store rows after checkpoint | Deleted for day log, snapshot, tasks, memory, grid, transcript (`src/farmbench/persistence/run-store.ts:1106-1111`). |
| Ledger/event rows | Retained by design (`:1112-1114`, `lat.md/persistence.md:17`). |
| Invariants on next commit | Yes | `assertStateInvariants` on validated ticks and persisted reads (`lat.md/invariants.md#Invariant hub`; `snapshot-storage.ts:343-348`). |
| Executed | Not re-probed | Runtime not re-probed. |

## Trace

- A mint in call 1 is part of the `FarmState` value; call 2's failure restores the previous state reference, so the lot, posting, work order and obligation disappear together.
- The SQLite snapshot rows written by the failed batch are truncated; the next commit re-persists from the restored state.
- Ledger/event normalized rows are content-addressed and intentionally kept so a retry converges (`run-store.ts:1112-1114`, comment at `:154-157`).

## Observed state changes, rejection codes, score effects

| Path | Observation | Rejection code | Score effect |
| --- | --- | --- | --- |
| Unbacked lot | Removed with restored state | none | none |
| Dangling work order | Removed with restored state | none | none |
| Half-written payable | Removed with restored state | none | none |
| Orphan ledger row in the table | Can survive if the retry does not recreate it | none | none by itself; replay/evidence may list it |
| Invariant violation | Would throw on the next validated tick/read | `TypeError` from the hub; `INVALID_PERSISTED_DATA` on read | blocks the run |

## Result

**No stranded output in farm state.** The remaining exposure is evidence-table retention for a retry that takes a different path (F-54-2), not an unbacked asset.
