# 07 — Wear, service and breakdown

## Scope

Verify `applyMachineWear` formula, 100 h / 500 km service due, `machineHoursUntilService`,
`runScheduledMaintenance` debit (condition-gain quote floored at the NAV recorded), the
`breakdownHazard` formula/caps and a disclosed alert on a live tick.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Wear = `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` per period | Pass | source-verified | `applyMachineWear` `machinery.ts:252–286` (`Math.min(5, baseWear * weatherMultiplier * (1 + overloadUplift))`) |
| Persists hours and condition | Pass | source-verified | same function returns `withRecomputedResale(machine, condition)` + `engineHours` + `mudWorkHours` |
| Service due at 100 engine-hours | Pass | source-verified | `MACHINE_SERVICE_INTERVAL_HOURS = 100` (`machinery.ts:224`); `machineHoursUntilService` `machinery.ts:227–238`; `machineServiceOverdue` `machinery.ts:792–805` |
| Service due at 500 km | Pass | source-verified | `MACHINE_SERVICE_DISTANCE_KM = 500` (`machinery.ts:652`); odometer check in `machineServiceOverdue`; `applyMachineOdometer` runs every phase (`machinery-system.ts:2518`, called at 723) |
| `runScheduledMaintenance` debits the condition-gain quote floored at NAV gain | Pass | source-verified | `machinery-system.ts:2829–2900`; `machineMaintenanceCostCents` = `max(dealerRepairQuoteCents(100−condition), navGain)` (`machinery.ts:240–249`) |
| Service restores 100 condition and resets clocks | Pass | source-verified | `repairMachine(machine, 100 − condition, 0)` + `lastServiceEngineHours = engineHours`, `odometerKm = 0` (`machinery-system.ts:2880–2890`) |
| `breakdownHazard` formula (`min(0.25, 0.01 + 0.15 × ((100−c)/100) × min(1, h/10))`) | Pass | source-verified | `machinery.ts:288–302` |
| Capped at 0.6 with neglect/cold uplifts | Pass | source-verified | `machineBreakdownProbability` `machinery.ts:304–323` |
| Fires on a live tick with a disclosed alert | Pass | source-verified | `createMachinerySystem` rolls per machine (`machinery-system.ts:434–520`), sets `outOfService`, `readyTick`, `repairTimeDays`, pauses the order with `'machine breakdown'`; `MACHINE_GROUNDED`/`SERVICE_DUE` notices (`machinery-system.ts:2880+`) |
| Grounded at condition < 40 pauses order | Pass | source-verified | `machineGrounded`; machinery system pauses with `'machine grounded — service required'` and `MACHINE_GROUNDED` notice |
| Service booking/route exists | Pass | source-verified | `schedule_maintenance` tool (`tools/registry/machinery.ts:1733`); `DUES_SERVICE` refusal names `schedule_maintenance` |

## End-to-end trace

- **Exposed:** `get_machinery_status` (condition, hours, hours-until-service, odometer,
  km-until-service); `schedule_maintenance`; `repair_machine`.
- **Reachable:** `get_action_capacity` / `machineCapabilityVerdict` refuse binding with
  `DUE_SERVICE` (naming `schedule_maintenance`) or `MACHINE_OUT_OF_SERVICE` when grounded.
- **Executed:** `createMachinerySystem` runs every phase; at Night it calls
  `runScheduledMaintenance`, which processes both `maintenanceScheduled === true` and
  `machineServiceOverdue`.
- **Effective:** wear lowers `condition` and recomputes resale; hours accrue; odometer
  accrues; service heals to 100 and resets clocks; breakdown takes the machine out of
  service for the quoted days.
- **Observable:** `SERVICE_DUE`, `MAINTENANCE_COMPLETED`, `MAINTENANCE_DEFERRED`,
  `MACHINE_GROUNDED`; the paused order carries a `machine breakdown` reason.
- **Settled / durable:** `repairs`/`cash` balanced post through `applyEffects`; state
  survives ticks.
- **Repeatable:** the 100 h/500 km clocks reset after service.

## Findings

None specific to wear/service.

## Outcome

Wear, service, breakdown and grounding are wired and disclosed. **Functional.**
