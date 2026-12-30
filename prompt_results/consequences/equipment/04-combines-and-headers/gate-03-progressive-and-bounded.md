# Gate 3 — Progressive and bounded

**Verdict: Functional (source-verified).** Loss, wear, fuel, dockage, downtime, spoilage
and debt all use explicit clamps and integer rounding.

## Required proof

| Field | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | `harvest_field` (settings, header, lodging), `configure_machine` (settings/header), `calibrate_equipment`, `unload_grain`, `repair_machine`, `lay_up_machine`, `manage_storage` (`dry_batch`, `aerate`), `manage_shop`. |
| Handler | `registry-work-order-harvest.ts#parseHarvestSettingFields` (bounds: concave 0-30, fan 400-1500, speed 2-12, rotor/sieve non-negative finite; error `COMBINE_SETTINGS_OUT_OF_BOUNDS` / `COMBINE_SETUP_OUT_OF_BOUNDS`); `configureMachineToolEntry` applies the same bounds; `unloadGrainToolEntry` clamps to `min(requested, onboardBu)`; `calibrateToolEntry`; `repairToolEntries`. |
| Engine mutation | `combineLossFromSettings`: rotor loss capped 25%; cracked grain capped 0.5 (50%); `crackedGrainDockPct` from `machinery.ts` capped 4% (`0.04`) and `combineRotorLossPct` capped 12% in the Night fallback; `applyMachineWear` caps wear at 5 condition points per pass; `breakdownHazard` caps 0.25 (combined `machineBreakdownProbability` caps 0.6); `headerBreakageHazard` caps 0.25; `tillageImplementBreakageHazard` caps 0.12; `fuelBurnAgainstReserve` never below `FUEL_TANK_RESERVE_L` (5 L); `calibrationFuelUpliftPct` caps combined uplift at 1.0; `machineColdExposureLossPct` caps 8%/night with `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`; `rockIngestionOutcome` = 25,000c + 2 days; `headerMismatchOutcome` = 18% loss + 5% dockage. |
| Scheduler / Night caller | `createSchedulerSystem` dispatches; `createMachinerySystem` applies the Night wear/cold/calibration/combine fallback; `applyCalibrationConsequences` applies overdue spray/planter/irrigation/mower/baler debits; `advanceWetHoldingClocks`/`siloHeatingRisk`/`applyCoStoredRiskIndexesNight` price wet storage. |
| Persisted state | Per-machine condition, engineHours, `mudWorkHours`, `coldStartRiskPct`, `spill.litres`, `combineSettings`, `calibrationDays`; per-lot `moisturePct`, `valueCents`, `wetHoldingHours`, `grainTemperatureC`, `combineLossApplied`. |
| Observation / alert | `environmentalReadinessAlerts` (cold-start >=25%, mud >=2h, condition <70, lodging >=30%); lot-level alerts (`WET_HOLDING_LIMIT`, `SILO_HEATING`, `storage:aeration:<lot>`); notices `CALIBRATION_STATUS`, `TYRES_UNCALIBRATED`, `COMBINE_UNCALIBRATED`, `COMBINE_SETTINGS_LOSS`. |
| Recovery action | `calibrate_equipment` (worker hours), `configure_machine` (switch hour), `unload_grain` (to bin with capacity), `repair_machine`/`schedule_maintenance`, `dry_batch`/`aerate`, `stone_pick`, `lay_up_machine`. |
| Buyer / disposal gate | `effectiveGradeForLot` caps grade from persisted moisture, DON, germination, bruise, refusal; `settledLotPriceCents` applies grade discounts without accepting caller labels. |
| Ledger / NAV settlement | Integer rounding in `repairQuoteCents`, `combineLossFromSettings` (`dockageCentsPerBu`), `harvestToInventory` (`valueCents`), `postHarvestLedger` (25,000c), fire/spill quotes. Overdue calibration fuel uplift raises `machineFuelBurnL` and fuel cost/ledger. |
| Exact source symbol(s) | `src/farmbench/engine/harvest.ts#combineLossFromSettings`, `#combineSettingsInBounds`, `#rockIngestionOutcome`, `#applyHarvestDowntime`; `src/farmbench/engine/machinery.ts#combineRotorLossPct`, `#crackedGrainDockPct`, `#COMBINE_SETTING_WINDOWS`, `#applyMachineWear`, `#breakdownHazard`, `#headerBreakageHazard`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`; `src/farmbench/engine/calibration.ts#calibrationOverdue`, `#UNCALIBRATED_COMBINE_FUEL_UPLIFT_PCT`, `#calibrationFuelUpliftPct`; `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct`, `#stoneDamageProbability`. |
| Evidence class | `source-verified`. |

## Notes

- Overdue calibration adds a base 2% rotor loss on the completion path
  (`crop-completion-harvest.ts` `baseRotorLossPct`) in addition to the 5% fuel uplift
  (`UNCALIBRATED_COMBINE_FUEL_UPLIFT_PCT`). The maximum combined `rotorLossPct` is clamped
  to 25% (`Math.min(25, ...)` in `applyHarvestCompletion`).
- Wrong settings can also downgrade grade to `sample` when `crackedGrainPct > 0.08`
  (`crackedDowngrade` in `applyHarvestCompletion`), giving a second bounded value channel.
