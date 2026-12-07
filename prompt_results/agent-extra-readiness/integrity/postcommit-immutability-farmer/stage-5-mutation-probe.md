# Stage 5: Mutation probe

Attempt to rewrite a committed row through any public path and observe whether it is rejected.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes | tools can only append through postings |
| Reachable | Partial | no SQL/UPDATE tool; mutation only via in-memory state |
| Executed | Not run | no dispatcher probe authorized |
| Effective | Yes for append path | conflict throw |
| Observable | Yes | thrown error |
| Settled/durable | Yes | original row retained |
| Repeatable | Yes | |

## Probe design

1. Commit a phase so a posting is persisted and the watermark covers it.
2. In a test harness, mutate that posting in the in-memory `state.ledger.postings` (no public tool does this; it models an engine defect).
3. Commit again and inspect the stored row and the snapshot.

## Expected result from source

- Direct SQL rewrite of the row is not exposed by any tool or store method, and no code issues `UPDATE ledger`/`UPDATE events` (scoped grep: no matches).
- Step 3 would **not** be rejected: the mutated row is below the watermark and is skipped by the append loop (F-06-2), while the snapshot hash is recomputed over the mutated state, so the snapshot looks valid.

## What works

There is no public path that rewrites a committed row.

## What is broken or missing

The in-memory mutation gap means immutability rests on convention ("never mutate a committed posting") rather than a check. It is not reachable from the tool surface today.

## Fix

Assert prefix stability in `persistLedgerAndEvents` and add a debug-mode full comparison.
