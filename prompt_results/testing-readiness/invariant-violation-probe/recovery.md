# Recovery

Checks that after an intentional rejection the session remains usable and no half-applied mutation survives.

## Documented intent
- `lat.md/error-model.md`, `lat.md/runner-internals.md#Transactional invoke/batch`: rollback on failure.

## Current source
- `invokeBatch` snapshots mutable session state, restores it on any failed call, and rolls back batch store writes/transcript tail. `[source-verified]` (`runner/dispatcher.ts:1627–1690`).
- Single-call failures return a rejected envelope with the pre-call state. `[source-verified]` (`dispatcher.ts#invokeToolCore`).

## Finding
None reproduced. `[source-verified]`.

## Verdict
**Pass.**
