# Stage 6 - Cost posting

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`
  (scheduler/index.ts:2131-2208) prices burn litres with
  `dieselQuoteCentsPerL` (catalog base, supply shocks, macro) and
  `deliveredFuelPriceCentsPerL` (bulk tier), then posts:
  - `fuel` debit and `inventory` credit when the machine has a tank and a
    regime posting exists (machinery.ts:1329-1358);
  - otherwise `fuel` debit and `cash` credit (scheduler/index.ts:2154-2162,
    2184-2200);
  - plus `repairs` debit for wear (scheduler/index.ts:2163-2182).
- A zero-litre pass posts nothing (scheduler/index.ts:2149-2162, 2202).
- The posting is a balanced double entry through `applyEffects`.

## What is broken or missing

- **Double expense / double inventory credit**: the yard refuel already debited
  `fuel_expense` and credited `inventory` for those litres
  (`src/farmbench/tools/registry/machinery-logistics.ts`,
  machinery-logistics.ts:1116-1135); the burn then debits `fuel` and credits
  `inventory` again (machinery.ts:1329-1358 via scheduler/index.ts:2150-2193).
  For pump-bought fuel there was no inventory debit at all, yet the burn still
  credits it. Inventory is credited twice (or without a matching debit) for the
  same litres, and two expense accounts are charged.
- The burn posting uses the requested `burnLitres`, not the applied litres
  (stage 3).

## Fix

- Choose one book: either fuel is an inventory asset until burned (refuel:
  inventory -> tank asset; burn: tank asset -> `fuel` expense), or refuel
  expenses it and burn posts no inventory leg. Never credit `inventory` at both
  seams. Add a unit test that sums `fuel`+`fuel_expense` debits against litres
  consumed for one machine over a scripted run.
