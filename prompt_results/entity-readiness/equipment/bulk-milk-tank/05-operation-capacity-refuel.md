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

- The 2,000 L buffer is enforced in litres from unsold milk inventory plus herd buckets (`bulkTankOccupancyLitres`), so a sale frees space and pounds are never compared with litres.
- A 9 C tank dumps the load and the dumped volume leaves saleable inventory as a loss.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
