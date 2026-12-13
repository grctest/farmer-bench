# Stage 3 - Rate application

Do per-acre application rates produce non-negative integer quantities after rounding?

## What works

- The fertilizer work-order validator bounds the rate and acres before application (`invariants.ts#assertWorkOrders`, `:903-912`: finite positive `rateLbPerAcre`, positive acres) and reserves `acres * rateLbPerAcre` against inventory (`invariants.ts:940-964`).
- The compliance view of completed applications rounds the raw product with `toScaledInteger(rawQuantityLb, 1, ...)` and rejects a zero result (`compliance.ts:65-77`).
- Sale quantities are guarded with `assertNonNegativeInteger(quantity, 'sale quantity')` (`markets.ts:1154`).
- Label rate ceilings are checked (`application-constraints.ts:557-567`).

## What is broken

- `S-02` (Medium): the actually-applied path is not rounded. `crop-operations.ts:557` computes `quantityLb = rateLbPerAcre * order.acres` and `consumeFertilizerInventory` (`crop-operations.ts:804-849`) writes the remainder as `lot.quantity - quantityTaken` (`:833-838`) with no integer check. A fractional rate or a fractional zone acreage (work-order acres are explicitly exempt from the safe-integer sweep, `invariants.ts:1546-1558`) leaves a fractional inventory quantity, which the hub rejects later at commit - the work-order completion fails instead of applying a rounded product. The compliance projection rounds the same product differently, so the two views disagree on the applied quantity.
- `S-03` (Medium): `core/money.ts#assertNonNegativeInteger` (`money.ts:34-40`) - the documented "validates a non-negative integer physical quantity before it is written into farm state" guard - has exactly one `src/` caller (`markets.ts:1154`) plus the public re-export (`public/core.ts:76`). Neither `consumeFertilizerInventory` nor `storage-logistics.ts#consumeInventoryQuantity` uses it.

## Exact fix

Round `rateLbPerAcre * acres` once with `toScaledInteger(..., 1, ...)` at the application boundary, use that single rounded number for consumption, reservation and the compliance view, and call `assertNonNegativeInteger` on every quantity written into a lot.

## Verdict

Partially guarded: validation exists, but the applied quantity is stored unrounded.
