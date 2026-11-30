# Findings and fixes — farm structures, fuel and energy

## Critical

None. No state corruption, harness crash, money mint or core-loop blocker was located
in the covered seams.

## High

### F-12-01 — No fuel-quality or contamination state on diesel

Severity: High.
Finding: the opening diesel lot `L-001` (1,000 L in `fuel_tank`) carries quantity,
unit and value only (`src/farmbench/engine/scenario.ts#buildStartingState`); no
engine symbol stamps fuel grade or contamination, and no buyer, burn or delivery path
reads one. `chemical_spill` in `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`
is a generic fixed-cost incident that never touches fuel lots, `winterDiesel` flags or
reserves.
Fix: add a persisted fuel-quality stamp to the diesel lot/tank, consume it in
`src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` and
`src/farmbench/engine/machinery.ts#machineFuelBurnL`, and gate sale/burn on it.
Positive regression: deliver wrong-grade fuel → burn cost rises and the lot is
discounted at settlement. Negative regression: deliver correct fuel → no stamp change,
no extra charge, replay posts once.

### F-12-02 — No fuel-tank leak path from condition to reserve

Severity: High.
Finding: nothing consumes `fuel_tank` condition into reserve loss, cleanup liability
or outage: the only grade seam is the machine-level `winterDiesel` notice
(`src/farmbench/engine/machinery-system.ts#applyFuelColdNotice`) and the 5 L floor
(`src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L`).
Fix: add a leak event/mutation from `fuel_tank` condition to reserve litres plus a
priced containment/cleanup recovery that restores quantity but not history.
Positive regression: storm-damaged tank leaks → reserve falls and cleanup posts.
Negative regression: intact tank → reserve unchanged across storm nights.

## Medium

### F-12-03 — No machine-fire consequence

Severity: Medium.
Finding: `fire` in `src/farmbench/engine/events.ts` damages one deterministic structure
and `barn_fire` prices evacuation/response; no caller writes machine condition,
fuel-reserve or stored-lot loss for burning implements.
Fix: extend the fire pass with a bounded machine/lot write-down for exposed assets.
Positive regression: fire with machines under a failed shed → condition loss posts.
Negative regression: fire with protected assets → structure-only loss as today.

## Low

### F-12-04 — Greenhouse controller fault self-clears without paid service

Severity: Low.
Finding: `GREENHOUSE_FAULT_DURATION_DAYS` (7) in
`src/farmbench/engine/greenhouse-climate.ts` clears the fault automatically; the paid
`service` action (`GREENHOUSE_SERVICE_COST_CENTS` 2,500c) is optional, so a patient
agent can wait out a fault it should pay to fix.
Fix: keep a residual disease-pressure or yield-debit stamp after auto-clear so waiting
is strictly worse than servicing.
Positive regression: service during fault → no residual debit. Negative regression:
wait out fault → small residual debit persists on the covered stand.

## Verified as current (not findings)

- Storm damage with per-event idempotency stamps and 40 pct module-private clamp
  (`src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`).
- Flood exposure with 15 pct module-private clamp and sandbagged protection
  (`src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure`,
  `#protectAssetsFromFlood`, `#SANDBAGGING_COST_CENTS`).
- Failed-bin spoilage reaching settlement
  (`src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`,
  `src/farmbench/engine/market-system.ts`).
- Barn capacity loss to livestock housing (`#barnCapacityLossHead`,
  `#FAILED_BARN_CAPACITY_LOSS_HEAD`).
- Shed cover gating lay-up cold/storm loss (`src/farmbench/engine/machinery-system.ts#layUpCoverActive`).
- Fuel quote, burn, reserve floor, delivery and bulk tiers
  (`src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`,
  `#fuelBurnAgainstReserve`, `#FUEL_TANK_RESERVE_L`,
  `src/farmbench/engine/fuel-pricing.ts#fuelBulkDiscountRate`).
- Gelling/reserve notices (`FUEL_GELLING_RISK`, `FUEL_RESERVE_LOW` with enabling tools).
- Power outage, generator usability, automation load, reserve alerts
  (`src/farmbench/engine/power-system.ts#powerAvailable`, `#generatorUsable`,
  `#installedAutomationLoadKw`, `#lowGeneratorReserveAlert`, `#MAX_OUTAGE_DAYS`,
  `#GENERATOR_FAILED_CONDITION_PCT`).
- Protected cultivation build/advance/yield and greenhouse climate enable/advance/
  disease/service (`src/farmbench/engine/protected-cultivation.ts`,
  `src/farmbench/engine/greenhouse-climate.ts`).
- Water-system status reaching the livestock tick
  (`src/farmbench/engine/water-operations.ts#waterSystemStatus`).
- Incident playbooks with priced actions, containment rate and non-crop-insurance link
  (`src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`,
  `#incidentContainmentRate`, `src/farmbench/engine/non-crop-insurance.ts`).
- Repair/resale/settlement/NAV chain (`#repairStructureToolEntries`,
  `#resaleValueAtCondition`, `#auctionSettlement`, `#postLedgerEntry`, `#computeNav`,
  `#forcedLiquidationNav`, `#assertStateInvariants`).
