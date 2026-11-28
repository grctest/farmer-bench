# Call-pattern invariance

Checks that batching and `callId` choices do not change final state identity.

## Documented intent
- `lat.md/season-workflows.md`, `lat.md/validity-evidence.md`: call-pattern invariance as a comparability claim.

## Current source
- Dispatcher idempotency keys are derived from `(state, name, args, callId)`; batch rollback restores session state on any failed call. `[source-verified]` (`runner/dispatcher.ts:835–855,1627–1690`).
- `snapshotCached` keys its cache on state object identity; envelopes carry the current state hash. `[source-verified]` (`dispatcher.ts:589–615`).
- No metamorphic relation covers `callId`/batch invariance. `[source-verified]` (`validity/metamorphic.ts:169+` contains GDD/planting/feed relations only).

## Finding
- **DA-4 (still open, Medium):** call-pattern invariance is not exercised by the published metamorphic/nightly evidence. `[source-verified]`.

## Verdict
Mechanism: **pass**. Evidence coverage: **gap**.
