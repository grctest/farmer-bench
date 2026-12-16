# Stage 7 — Settlement

Question: driving `applyZoneCompletion`, is the per-zone commit idempotent with no double-counted settlement?

## What works

- **source-verified** `scheduler/zone-commit.ts#applyZoneCompletion` returns unchanged state when `committedZones` already includes the zone (`zone-commit.ts:64-67`), and `work-orders.ts#commitZone` returns the identical order reference on a repeat (:1374-1388).
- **source-verified** the proportional field effect composes to the legacy multiplier at 100% and normalizes headland (`zone-commit.ts:100-110`), and integral ops fire only on the final zone.
- **committed-artifact** idempotency and composition are tested (`tests/unit/engine/work-orders-zones.test.ts:158-175,266-299`).
- **source-verified** the live caller commits per zone in the scheduler loop (`scheduler/index.ts:1146-1192`).

## Gaps

- The zone completion is committed twice by the live caller (idempotent, but redundant; see the zone-commit audit).
- An incomplete zone throws `TypeError` (`zone-commit.ts:62-64`), classified as a harness fault.

## Fix

- Assign `committed = result.order` once and throw a domain error for an incomplete zone.
