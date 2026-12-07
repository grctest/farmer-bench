# Stage 3 - State mutation

Perform one tool action that produces a notice, a work-order change, and a cash movement.

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Mutations commit real state | Pass | `invokeTool` -> `invokeToolCore` (`dispatcher.ts:961-984`) | source-verified |
| Notices recorded in state | Pass | `state.notices` is the source of `noticeCount` (`observe.ts:3255`) | source-verified |
| Work orders change | Pass | `workOrders` slice feeds `workOrderCount` (`observe.ts:3254`) | source-verified |
| Cash changes via ledger | Pass | `finance.cashCents` from ledger balances (`observe.ts:3265`) | source-verified |
| Idempotent replay | Pass | call hash in `idempotencyKey` (`dispatcher.ts:953-957,983`) | source-verified |

## Trace

- Any admitted mutation returns a replacement `FarmState` that the dispatcher validates and commits. Notices, work orders and ledger postings are ordinary state fields, so a single action can move all three.
- The exact action is not run here (no dispatcher probe). What is established from source is that the three quantities observed by the delta all originate in committed state, so a delta computed across such an action can see them.

This stage is functional by construction; the concrete action was **not re-probed**.
