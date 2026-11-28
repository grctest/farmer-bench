# Stage 3 — Rate application

## Contract

Per-acre application rates must produce non-negative integer quantities after rounding.

## Implementation and live-caller chain

`createFertilizerWorkOrder` (`tools/registry-work-orders.ts:903-972`) validates positive rates (`:942-959`) but does not assert integer rate×acres; `assertNonNegative` (`invariants.ts:1244-1374`) checks stored quantities, exempting `workOrders.acres` (`:1343-1352`).

## Evidence

- **source-verified:** rate validation and exemption.

## Verdict

**Works for stored quantities; see [Q3](findings-and-fixes.md) for the documented acres exemption.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
