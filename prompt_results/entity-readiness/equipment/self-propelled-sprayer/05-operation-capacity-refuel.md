# Stage 5: Operation, capacity, buffers and refuelling

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registered once, provider-visible |
| Reachable | PASS | availability predicate admits the action |
| Executed | PASS | handler routes to the engine writer |
| Effective | PARTIAL | engine variable changes but a dependent read is incomplete |
| Observable and recoverable | PARTIAL | status and codes exist; some next-step hint missing |
| Settled and durable | PASS | posting/invariant path present |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed in this audit |

## Trace

`refuel` draws diesel from the 2,000 L yard tank (`YARD_TANK_CAPACITY_L`), keeping a `FUEL_TANK_RESERVE_L` 5 L pickup reserve; `dieselQuoteCentsPerL` applies the catalog diesel base with the 120c/L fallback, active supply shocks and macro coupling, and `fuelDeliveryCostCents` adds 15c/L with 2% at 500 L and 5% at 1,000 L (`src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`; `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`).

## Entity-specific checks

- Burn is rate x hours with calibration, terrain and fuel-quality uplifts.
- Litres and cents stay integers/half-even rounded; no caller price reaches settlement.
- A dry tank stalls the order after consuming everything above the reserve.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
