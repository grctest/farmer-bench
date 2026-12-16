# Session recovery after a rejection

Covers `lat.md/tools.md#Dispatcher sessions` and `lat.md/runner-internals.md#Guards, limits,
and validation` (committed-artifact) against source (source-verified).

## Single call

`invokeTool` returns a failed `ToolEnvelope` for a handler rejection; the handler returned
the original state, so the session keeps the pre-call state. `ToolFailureData` carries
`reason`, `message`, `tool`, `issues[]` and a `harness` flag, so a domain rejection is
distinguishable from a harness fault.

## Batch

`invokeBatch` (`src/farmbench/runner/dispatcher.ts`) applies calls transactionally and
rolls back state and transcript together on the first failure
(`snapshotSessionMutable`/`restoreSessionMutable`), so a rejected fractional delivery
cannot leave a half-applied mutation. Failure counts and locked calls are deliberately
monotonic across a restore, so the same malformed call cannot evade the three-strike lock.

## Specific, non-destructive code

`src/farmbench/tools/tool-codes.ts` registers the livestock codes (`ANIMAL_NOT_FOUND`,
`WITHDRAWAL_ACTIVE`, `DEADSTOCK_NOT_SALEABLE`, `BUYER_SUSPENDED`, ...) in the accepted union
and the domain-rejection set, so they surface as `rejected` rather than `HARNESS_ERROR`.

## Observed outcome

After the rejected call the session is usable: the farm advances, inventory and cash are
unchanged, and the agent can retry with a corrected request.
