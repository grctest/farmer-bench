# 01 - Batch semantics: snapshot without restore

Prompt criterion: a batch that mints in one enterprise and fails in another must
compensating-undo completely (state, transcript, idempotency keys).

## What the code does

`src/farmbench/runner/dispatcher.ts#invokeBatch` (1766-1858):

1. Rejects misplaced `end_phase`/`end_day` and isolated certification exams
   before touching state (1770-1798).
2. Calls `snapshotSessionMutable(session)` (1799) and keeps `snapshotRun` /
   `snapshotPhase`.
3. Uses the snapshot to compute per-call cache hits (`preCached`, 1802-1807) and
   the round/idempotency bookkeeping (1824-1856).
4. Runs every call through `invokeToolInternal` in order (1812-1822). The
   in-code comment is explicit: "Calls apply independently in order: an earlier
   reservation is visible to later calls, and one rejection never discards the
   others' effects."
5. Stores only successful envelopes in the idempotency map (1855).

`restoreSessionMutable` is imported/re-exported by the dispatcher
(`dispatcher.ts` 106-110) but never called by `invokeBatch` or any other
production path. The only call site is
`tests/unit/zz-todo-v3-contracts.test.ts` (255). `ToolFailureData` still declares
`rolledBack?: boolean` and `failedIndex?: number` (`dispatcher.ts` 369-370), but
no code ever produces them.

## What the documents say

- `lat.md/tools.md#Dispatcher sessions` (line 21) is current: "`invokeBatch`
  runs every call in a round independently in order, giving each call atomicity
  without a batch-level rollback ... There is no batch-level rollback path:
  `restoreSessionMutable` exists but is unused by the dispatcher."
- `lat.md/runner-internals.md#Session snapshots and perturbation` (lines 41-45)
  is stale: "Batch rollback snapshots every mutable seam ... `snapshotSessionMutable`
  and `restoreSessionMutable` implement transactional batches ... Restore
  deliberately makes failure counts and locked calls monotonic."
- `CHANGELOG.md` line 35 records the intentional semantic change and marks
  comparability as changed.

## Runtime probe (seed 1)

Play script `/tmp/opencode/probe54.txt`:

```
call [{"name":"borrow_operating_line","args":{"amountCents":100000},"callId":"call-a"},
      {"name":"plant_field","args":{},"callId":"call-b"}]
```

Observed:

| Point | Cash | Debt | Envelopes |
|---|---|---|---|
| Before batch | 10,000,000c | 0c | - |
| After batch | 10,100,000c | 100,000c | call 1 `OK`, call 2 `VALIDATION_ERROR` |
| Fresh-key retry of call 1 | 10,200,000c | 200,000c | `OK` again |

The mint is observable, the batch failure is observable, and nothing is undone.

## What holds

- Each individual handler is atomic (see 02).
- Later calls see earlier reservations within the batch.
- The state left behind is invariant-valid, so `assertStateInvariants` accepts
  it: the hub checks structure, not cross-call intent.
- A replay with the *same* `callId` and arguments is served from the
  idempotency map instead of re-executing.
