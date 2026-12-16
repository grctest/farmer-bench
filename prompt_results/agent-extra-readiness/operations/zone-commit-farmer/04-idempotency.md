# Stage 4 — Idempotency

Question: is a repeated completion of the same zone a no-op?

## What works

- **source-verified** `applyZoneCompletion` checks
  `order.committedZones?.includes(zoneId) === true` and returns
  `{ state, order, committed: false, event: null }` without touching fields
  (zone-commit.ts:64-67).
- **source-verified** `work-orders.ts#commitZone` (:1374-1388) returns the identical order
  reference when the zone is already committed, and appends once otherwise.
- **committed-artifact** `tests/unit/engine/work-orders-zones.test.ts:158-175` asserts a
  re-commit returns the identical reference, and `:266-299` asserts `zoneFactor` composes to the
  legacy multiplier and a replay commit reports `committed: false`.
- **source-verified** pause/resume preserves `committedZones`, `zoneProgress` and `coverage`
  (the same test asserts it).

## Gaps

None found.

## Fix

None.
