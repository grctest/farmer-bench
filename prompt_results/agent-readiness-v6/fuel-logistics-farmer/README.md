# Fuel-logistics farmer — agent-readiness audit (v6)

Overall verdict: **Partially functional**. Technical support: **partially functional** — `refuel`, bulk tiers, yard capacity with incoming orders, scheduled delivery, burn/weight uplift and shock pricing are live; but work-order burn uses a different price formula than purchase, rationing does not apply to `refuel`, and the yard order sets cash outside the ledger authority. Economic viability: **Not verifiable** without a fixed-seed season.

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

Scope: fuel supply, price and burn only. Machine repair, work scheduling and non-fuel inputs are out of scope except where a fuel decision changes them.

## Stages
| # | Stage | File | Technical verdict |
|---|---|---|---|
| 1 | Orientation | stage-1-orientation.md | Fully functional |
| 2 | Bulk tiers and purchase | stage-2-bulk-tiers-and-purchase.md | Partially functional |
| 3 | Yard and machine reserves | stage-3-yard-and-machine-reserves.md | Partially functional |
| 4 | Delivery | stage-4-delivery.md | Partially functional |
| 5 | Burn accounting | stage-5-burn-accounting.md | Partially functional |
| 6 | Shock cover | stage-6-shock-cover.md | Partially functional |
| 7 | Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

Supporting: findings-and-fixes.md, verification.md.

## Current symbol owners
`engine/fuel-pricing.ts`: `FUEL_BULK_DISCOUNT_TIERS:4`, `fuelBulkDiscountRate:15`, `fuelDeliveryCostCents:31` (NOT `machinery.ts`). `engine/machinery.ts`: `refuelTank:495`, `machineWeightFuelUpliftPct:1048`, `YARD_TANK_CAPACITY_L:1115`, `FUEL_TANK_RESERVE_L:1121`, `fuelBurnAgainstReserve:1221`, `lowFuelReserveObservation:1198`, `machineFuelBurnL:1280`, `dieselQuoteCentsPerL:1152`. `tools/registry/machinery-logistics.ts#refuelToolEntry:484`. `engine/machinery-system.ts#createMachinerySystem:217`, `#deliverDueFuel:844`. `engine/scheduler/index.ts#postWorkOrderCosts:1691`. `engine/supply-shocks.ts#supplyShockPriceMultiplier`, `#rationedSupplyQuantity:180`.
