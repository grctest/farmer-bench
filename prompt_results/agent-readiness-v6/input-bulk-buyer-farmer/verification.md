# Verification

## Evidence basis
- Ruleset `realism_v1`; 365-day/1,460-tick horizon; documented `--seed 1`; default opening.
- Runtime probing: **none** (no operator authorization) → no `runtime-probed` claim.

## What was checked
- `src/farmbench/engine/input-market.ts` (pricing, fills, caps, shocks, macro, delivery, refuge).
- `src/farmbench/engine/fuel-pricing.ts` (tiers, delivery cost, lot exit gate).
- `src/farmbench/engine/machinery.ts` fuel symbols (`YARD_TANK_CAPACITY_L`, `FUEL_TANK_RESERVE_L`, `refuelTank`, `machineFuelBurnL`, `machineWeightFuelUpliftPct`, `dieselQuoteCentsPerL`, `persistedFuelGrade`).
- `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (yard restock, draw refusal, pump path).
- `src/farmbench/engine/finance-system.ts` inventory carry charge; `src/farmbench/engine/finance/obligations-night.ts` payable kinds.
- Caller searches for `supplierOrderFill`, `supplierQuotedUnitPriceCents`, `bulkDiscountCents`, `macroCouplingReadout`, `energyMovePct`, `inventoryCarryChargeNight`.

## Evidence classes
- source-verified: all stage/finding claims.
- committed-artifact: catalog JSON supplier tiers; unit test for `supplierOrderFill`.
- historical: prior finding ids quoted from the prompt.
- runtime-probed: none.

## Limits
No test suite, check chain, live provider or dispatcher probe was run. Economic viability is not concluded. Frontend docs treated as out of scope.
