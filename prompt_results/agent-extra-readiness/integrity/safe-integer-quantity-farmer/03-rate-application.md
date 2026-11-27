# Stage 3 — Rate application

## Question

Do per-acre application rates produce non-negative integer quantities after rounding?

## Evidence

- **Source-verified:** `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder:422-446` validates a finite positive rate and reserves inventory quantity; `src/farmbench/engine/postharvest.ts#kgToLotUnit:219-246` rounds conversions with `Math.max(1, Math.round(...))`, so stored lot quantities stay positive integers.
- **Source-verified:** `state/invariants.ts#assertNonNegative:1228-1360` checks `inventory[].quantity` with `Number.isSafeInteger(value) && value >= 0` (`:1267-1270,1344-1348`) — direct hub call rejected a `1000.5` lot in the probe.
- **Runtime-probed:** no over-application/over-sale probe was executed; negative-quantity rejection is source-verified (the hub check plus handler guards), not runtime-observed for that specific path.

## Verdict

**Source-verified works.** No separate finding beyond F3's tool-commit window.
