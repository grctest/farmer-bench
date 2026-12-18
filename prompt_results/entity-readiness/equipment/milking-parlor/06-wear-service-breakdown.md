# Stage 6 — Wear, service and breakdown

**Stage verdict: Fully functional**

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| `applyMachineWear` adds `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)`; cold wearFactor 4 vs 0.5 mild | `engine/machinery.ts#applyMachineWear` (lines 265–295), `#weatherWearMultiplier`, `#COLD_WEAR_MULTIPLIER = 4`; `collectLivestock` lines 1835–1842 | source-verified | Pass |
| Service due at 100 engine-hours or 500 km | `machinery.ts#machineHoursUntilService`, `#MACHINE_SERVICE_INTERVAL_HOURS = 100`, `#MACHINE_SERVICE_DISTANCE_KM = 500`, `#machineServiceOverdue`; `machinery-system.ts#runScheduledMaintenance` | source-verified | Pass |
| Service quote = condition-gain repair quote floored at NAV uplift | `machinery.ts#machineMaintenanceCostCents`; `machinery-system.ts` lines 2719–2723 | source-verified | Pass |
| `breakdownHazard = min(.25, .01 + .15 × ((100-c)/100) × min(1,hours/10))`, total capped 0.6 | `machinery.ts#breakdownHazard`, `#machineBreakdownProbability`; `collectLivestock` lines 1843–1858 | source-verified | Pass |
| `machineWorkRateFactor` 1 at ≥70, 0.8–0.9 at 40–69, 0 below `GROUNDED_CONDITION = 40`, and it changes real Night milk yield | `machinery.ts#machineWorkRateFactor`, `#machineGrounded`; `livestock-tick-helpers.ts#productUnitsPerHead` line 560–562 | source-verified | Pass |
| Odometer runs in every ruleset | `machinery-system.ts#applyMachineOdometer` (unconditional Night pass) | source-verified | Pass (resolved) |

## Complete trace

- **Tool/action/schema.** Wear has no direct tool; it is a consequence of `manage_livestock action:collect` (parlor) and of activated work orders (other machines). `schedule_maintenance` books the 100 h/500 km service; `repair_machine` handles failures (stage 7).
- **Registration/availability.** `get_machinery_status` exposes `hoursUntilService`, `dueInHours`, `odometerKm`, `dueInKm`, `grounded`, `maintenanceScheduled`, `condition`; `schedule_maintenance` names `manage_livestock action:collect` as the parlor enabling hint when not due (`machinery.ts` lines 1644–1661).
- **Handler/mutation.** Parlor collect wear: `applyMachineWear(parlorMachine, { hours: milkingHours, wearFactor: freezing ? COLD_WEAR_MULTIPLIER : 0.5, weather: milkingWeather })`; `weatherWearMultiplier` reads `temperatureC`, `freezing`, `trafficOverride` (mud seam absent — MP-MUD-WEAR). `withRecomputedResale` stamps the same `fullConditionValueCents` basis with the new condition. Hazard: `breakdownHazard(wornParlor, milkingHours)`; `rollBreakdown(seed, day, phase, machineId, hazard, yearIndex)`; on a hit and not already out of service, `outOfService: true`, `readyTick + 2 days`. `linerHours += milkingHours`.
- **Scheduler/Night.** `machinery-system.ts#createMachinerySystem` runs the fleet pass for work-order hours: wear, breakdown, fuel draw, fire ignition, structural breaks, grounded-order stop, `applyMachineOdometer`, `runScheduledMaintenance` (100 h/500 km; `SERVICE_DUE` notice; deferred when cash short). The parlor's wear/breakdown happens in the collect handler, not this pass; service and cold exposure do run here.
- **Persisted state/invariants.** `MachineState.condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `resaleValueCents`, `fullConditionValueCents`, `outOfService`, `readyTick`, `linerHours`, `mudWorkHours`, `weatherWearDeltaPct`; invariants via dispatcher.
- **Observation/alert.** `SERVICE_DUE`, `MACHINE_COLD_EXPOSURE`, `MACHINE_LAID_UP` notices; `get_machinery_status` publishes all clocks and `grounded`; `Observation.parlourCrew` publishes qualified crew/cadence.
- **Ledger/NAV.** Routine service posts `repairs` debit / `cash` credit at `machineMaintenanceCostCents`; breakdown repair posts via stage 7. Wear changes NAV through `withRecomputedResale` without cash.
- **Repeat/economical.** Repeated milking cycles accumulate bounded wear; a grounded/serviced parlor stops yield (condition 60 yields ~13% less than 90). No runtime probe; no profitability claim.

## Resolved since prior audit

- F-EQ-02 (odometer realism-only) and "odom-drift" are resolved: `applyMachineOdometer` is in the unconditional Night pass.

Back to [pack index](README.md).
