# Path 5 - Recovery after a rejection

Claim under test: after a rejection the session remains usable and no
half-applied mutation survives.

## What the docs promise

- `lat.md/tools.md#Dispatcher sessions`: `invokeBatch` "runs multi-call rounds
  transactionally with rollback" and "rolls back state and transcript together
  on the first failure".
- `CHANGELOG.md` (Unreleased): "Batched tool calls now apply independently in
  order: one rejected call no longer rolls back the others" (historical).

## What the source does (source-verified)

- `invokeBatch` (`src/farmbench/runner/dispatcher.ts`) takes
  `snapshotSessionMutable(session)` but then loops every call through
  `invokeToolInternal` with the comment "Calls apply independently in order: an
  earlier reservation is visible to later calls, and one rejection never
  discards the others' effects." There is no restore of the snapshot on a
  rejected call in that loop.
- Individual handlers are state-neutral on rejection: `planChore` returns a
  typed failure before `appendTaskAssignment`; `setSpendLimit` returns the input
  state on failure; `delegateWorkOrder` returns failure before copying work
  orders.

## Observed state changes after a rejected call

None from the rejected call itself. Earlier successful calls in the same batch
remain applied - this is the documented post-CHANGELOG behaviour, not a
half-applied mutation of one call.

## Rejection codes

`APPROVAL_REQUIRED`, `AUTHORITY_EXCEEDED`, `OPERATOR_EXHAUSTED`,
`LIMIT_REACHED` (three-strike lock on identical failing calls). Three-strike
state is monotonic: restoring a snapshot would not erase the strikes
(`lat.md/runner-internals.md#Session snapshots and perturbation`).

## Score effect

None; the session continues with the same round budget accounting.

## Verdict

PASS-WITH-DOC-GAP. Per-call atomicity holds. `lat.md/tools.md` still describes
first-failure batch rollback, contradicting the current `invokeBatch`; see
finding F1.
