# Gate 1 - Triggerable and reachable

Public irrigation/winterization/maintenance/infrastructure/Night paths reach
every missed run, wrong rate, freeze, burst, right expiry and pump/structural
failure.

## Reachable (source-verified)

- **Pivot:** catalog id `irrigation_pivot` with `irrigate_run`,
  `winterise_irrigation`, 12 L/h, 100 L tank, 28-day lead, 12,000,000c
  (`equipment.json`, pivot row). Orders via `irrigate_field`
  (`tools/registry/field-work.ts:469-490` -> `createIrrigateWorkOrder`,
  `registry-work-orders.ts:2179`) and `winterise_irrigation`
  (`createWinteriseIrrigationWorkOrder`, `:2310+`).
- **Gates:** `assertIrrigationOrderGates`
  (`tools/registry/field-work-irrigation-gates.ts`) -> `checkIrrigationFeasibility`
  (`water-rights.ts`) with `NO_WATER_RIGHT_CODE`, `WATER_RIGHT_EXPIRED_CODE`,
  well capacity and parcel support.
- **Settlement:** `applyIrrigateCompletion` (`water-rights.ts:1670+`) enforces
  permit/well, posts electricity, applies stage weight and pivot uniformity,
  writes soil water and notices.
- **Winterisation/burst:** `applyWinteriseCompletion` (`:1169`),
  `winterisationStatus`, `burstPipeOutcome`, `applyBurstToField`,
  `pipeBurstIrrigationGate`.
- **Water system structure:** `scenario.ts` STRUCTURES `water_system`
  (condition 70, 500,000c); `waterSystemStatus`, stock water, freeze state.
- **Well/pump:** infrastructure asset kinds; `inspect/repair_infrastructure_asset`;
  `pumpDependentOrdersGate` (`infrastructure-assets.ts:2711`).
- **Stock water/frost:** `checkStockWater`, `armFrostProtection`,
  `advanceWaterOpsNight`, `servicePivot`, `setDrainageOutlet`.
- **Fire:** pivot fire exposure through `settlePivotFireExposure` on the fleet
  fire path.

## Gap

`resolveDroughtOutlets` is reachable but advisory at every outlet (F1); no
failure class is unreachable.

## Verdict

All required triggers are reachable. The drought refusal is not settled.
