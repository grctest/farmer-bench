# Findings and fixes - fuel reserve gating and cost posting

**Verdict: READY-WITH-GAPS.** Reserve gating and tank draw are real; the fuel
book double-expenses and double-credits inventory across refuel and burn.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - Same litres expensed twice and inventory credited twice

- Evidence: yard refuel posts `fuel_expense` debit / `inventory` credit
  (`src/farmbench/tools/registry/machinery-logistics.ts`,
  machinery-logistics.ts:1116-1135); pump refuel posts `fuel_expense`/cash
  (machinery-logistics.ts:959-975); work-order burn posts `fuel` debit /
  `inventory` credit (`src/farmbench/engine/machinery.ts#fuelConsumptionPosting`,
  machinery.ts:1329-1358) via
  `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`
  (scheduler/index.ts:2150-2200).
- Impact: two expense accounts charged for one litre, and inventory credited
  twice (or without a debit for pump fuel), so the inventory and fuel accounts
  drift from physical stock; deterministic, so hashes never catch it.
- Fix: pick one book. Recommended: refuel moves diesel from `inventory` to a
  machine-tank asset (or expenses once), burn debits `fuel` from the tank with no
  `inventory` leg. Add the reconciliation test in stage 8.

## Medium

### F2 - Burn cost uses requested litres, not applied litres

- Evidence: `fuelBurnAgainstReserve` returns `appliedBurnL`/`dry`
  (machinery.ts:1477-1497); `postWorkOrderCosts` prices `burnLitres`
  (scheduler/index.ts:2131-2162).
- Impact: a dry partial burn is charged in full.
- Fix: thread applied litres into the posting.

### F3 - Bulk tier re-derived per event

- Evidence: `deliveredFuelPriceCentsPerL` on purchase shortfall
  (machinery-logistics.ts:1046) and again on burn
  (scheduler/index.ts:2159); tiers in
  `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`.
- Impact: the discount is not conserved from purchase to consumption.
- Fix: carry the acquired lot's delivered price through FIFO consumption.

### F4 - Blocked-on-fuel state is not persisted on the order

- Evidence: `machineCapabilityVerdict` returns `FUEL_EMPTY`
  (machine-capability.ts:290-305) to dispatch (scheduler/index.ts:1222-1240) but
  the order keeps only queued status.
- Fix: stamp `lastGateCode`/`lastGateTick`.

## Low

### F5 - Fixed 5 L reserve for every tank size

- Evidence: `FUEL_TANK_RESERVE_L = 5` (machinery.ts:1384) used by gate, burn and
  readouts (machine-capability.ts:290-305; machinery.ts:1477-1497).
- Fix: proportional reserve with a 5 L floor, or document the choice.

### F6 - No burn forecast in the observation

- Evidence: machinery rows carry tank/capacity but no phases-remaining estimate
  (observe-views.ts machinery projection).
- Fix: add a bounded estimate.

## Verified working (not findings)

- Reserve gates dispatch (`FUEL_EMPTY`, enabling `refuel`)
  (machine-capability.ts:290-305).
- Tank draw never crosses the reserve and a dry burn stalls
  (machinery.ts:1477-1497; machinery-system.ts:504-510).
- Fuel cost uses catalog diesel, shocks, macro and delivery price
  (scheduler/index.ts:2139-2162; machinery.ts:1361-1370).
- Zero-litre passes post nothing (scheduler/index.ts:2149-2162, 2202).
