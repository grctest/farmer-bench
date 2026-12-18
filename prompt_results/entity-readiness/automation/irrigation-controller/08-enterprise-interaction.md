# Stage 8: Interaction with the enterprise it serves

**Stage verdict: Fully functional (with a caveat)** - evidence class **source-verified** unless a row says otherwise.

Reasoning basis: fixed seed `entity-irrigation-1`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour is **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | The controller competes with water rights, well capacity and the pivot uniformity seam through existing engine fields, not a private channel. |
| Reachable | PASS | Water rights are acquired with `buy_water_right`; well capacity is `wellCapacityMm`; pivot state is `field.pivotUniformityPct`; the pivot machine is `irrigation_pivot`. |
| Executed | PASS | Tuning writes the uniformity field; the rule creates an `irrigate_run` order that, once activated, draws well/right capacity in `applyIrrigateCompletion` (unzoned) or writes zone soil water (zoned). |
| Effective | PARTIAL | The named downstream read `pivotUniformityFactor(field.pivotUniformityPct)` is consumed by irrigation settlement and observation. The zoned completion path delivers water without drawing the right or posting energy (IC-H1). |
| Observable and recoverable | PASS | `get_water_status`/field decision projection publish rights, used ML, well capacity, window advice, pivot uniformity and next rejection code; `get_power_status` publishes outage and load; `get_automation_status` publishes rule and asset state. |
| Settled and durable | PASS | `state.water.rights[].usedMl`, irrigation events and zone soil water persist; the annual right is reset once per crop year by `normalizeWater`. |
| Repeatable and economical | N/A | Stage 12. |

## Control Night

Reasoned on the fixed basis above with no asset, no power seam and no automation input:

1. `advanceInfrastructureNight` with no infrastructure assets applies `applyPumpDependentOrderExposure` (no active irrigation orders => no change) and the storage tail (no drying/storage state => no change).
2. `advanceDrainageNight` returns the input when no field carries `drainage` (`changed` stays false).
3. `advanceWasteInspectionNight` returns immediately without a waste seam.
4. `chargeAutomationAnnualMaintenance` and `chargeAutomationLabourNight` return immediately with zero assets (`assetCount === 0`).
5. The rule and asset loops are empty; no protected structures; `advancePowerNight` returns `applyPowerAvailabilityBucket(state)`, a no-op without the opt-in flag.

Result: state unchanged. This is source-verified reasoning, not a runtime probe.

## Named downstream reads

- **Tuning:** `field.pivotUniformityPct` -> `pivotUniformityFactor` in `water-rights.ts#applyIrrigateCompletion` (`deliveryFactor`) and in `observe-alerts.ts#fieldDecisionProjection`.
- **Work order:** `zoneSoils[zoneId].waterMm` (zoned) or `field.soil.waterMm` plus `water.rights[].usedMl` and an `IrrigationEventState` (unzoned).
- **Labour:** `automationLabourHoursForState().netHoursSavedPerDay` -> `overheadReserveHoursForState` (capacity), and `hoursStillRequiredPerDay * 1,800` posted nightly.

## Served-or-silent check

- Worn-out controller: the tuning silently stops, but the condition alert and the status tool disclose it; the rule's irrigate proposal still runs. Not silently unserved, though the execution log says `no_enabled_rule` rather than worn out (IC-L1).
- Unpowered controller: the rule path emits `IRRIGATION_POWER_UNAVAILABLE` and `get_power_status` names the reserve and refuel tool. Not silent.
- No controller at all: the rule still proposes the work order, but nothing advises buying the controller (IC-L4).

## Findings

- **IC-H1** - zoned irrigation completion bypasses permit/energy settlement.
- **IC-M6** - the labour-saving capacity credit is granted for unbound or worn-out assets while the residual-labour charge still posts.
