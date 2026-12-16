# Stage 3 — Bulk fuel

Verdict: **partially functional**
Evidence: source-verified.

## Question
Does `refuel` with/without `machineId`, `source=yard|pump`, `grade=summer|winter` support bulk tiers, the 2,000 L yard capacity, reserve floor, delivery, cash posting and machine-tank limits?

## Trace

| Element | Value |
|---|---|
| Public tool | `refuel` (machinery, order 73) |
| Registration | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (line 822) |
| Schema | `litres` positive safe integer; `source` `yard|pump`; `grade` `summer|winter` (caller grade is echoed as `ignoredArgs` on yard draws) |
| Handler | `refuelToolEntry.tool.invoke` → `orderYardFuel` (yard restock, line 1360) / yard draw / pump path |
| Engine helpers | `src/farmbench/engine/machinery.ts#refuelTank`, `#YARD_TANK_CAPACITY_L` (2000), `#FUEL_TANK_RESERVE_L` (5), `#defaultFuelCapacityL`, `#dieselQuoteCentsPerL`, `#machineFuelBurnL`, `#machineWeightFuelUpliftPct`; `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` (1000 L → 5%, 500 L → 2%), `#fuelBulkDiscountRate`, `#fuelDeliveryCostCents` |
| Mutation | Yard restock schedules a delivery and posts fuel expense/cash; machine refuel moves litres from yard lots to the machine tank and stamps grade from the drawn lots |
| Refusal | `TANK_FULL`, `POWER_UNIT_REQUIRED` (implement has no tank), `UNKNOWN_ID`, `VALIDATION_ERROR`; an ungraded drawn lot is refused with a reason (lines 1062-1072) |
| Persisted state | yard tank lots with `fuelGrade`; machine `fuelTankL`, `fuelCapacityL`, winter stamp |
| Invariant | machinery/inventory bounds in `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective **partial** (see IB-1); Observable pass; Settled pass; Repeatable pass.

## Why partial
Opening diesel is a graded summer lot (`src/farmbench/engine/scenario.ts#OPENING_DIESEL_LOT`), but fuel delivered by `orderYardFuel` persists no grade (the handler itself notes "The delivery lot's grade is not persisted yet", line ~881). The draw path refuses ungraded lots rather than assuming summer or winter, so after the opening stock is gone the yard tank is unusable for machine refuelling. Reported as IB-1 (F-01), the prior audit's still-open High finding.
