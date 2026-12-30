# Stage 4 — Scheduling, capacity, queue wait and fuel

## Scope

`capacityResourcesForState` budgets driver hours; `updateWorkerDay` accrues
fatigue; elevator queue wait consumes real time/cost; 5 L fuel reserve can strand
a load; Night recovery persists; multi-stop day cannot silently exceed shift.

## Trace

- `scheduler/capacity.ts#capacityResourcesForState` — `crew = 1 + employed`,
  `bindableCrew` filters `workerAvailable`, `effectiveCrewHoursFactor` from
  onboarding and instruction clarity, `trucks` from serviceable trucks.
- `scheduler/index.ts#runTick` — `recordOperatorHoursWorked` per progressed
  order; `workerWithinDailyShiftCap` uses the 1.5× shift band
  (`DAILY_SHIFT_CAP_MULTIPLIER`); multi-stop checked at binding (commit-artifact
  test LOG-008 "five two-hour stops fill the band but a sixth booking is refused").
- `labor-system.ts` — per-tick `orderHoursByOperator` = 2 h per active order
  (`HOURS_PER_ORDER_PHASE_TICK`); Night `updateWorkerDay` + `dailyLaborCycle`
  (overtime premium) + `nightFatigueAfterRecovery` + `NIGHT_FATIGUE_RECOVERY_POINTS = 12`.
- Queue: `elevatorQueueThroughput` computes unloading capacity; a deferred load
  returns `DELIVERY_DEFERRED`; queue idle cost is charged at `settle_elevator`
  (`Elevator queue idle` ledger entry); queue wait hours are reported.
- Fuel: `FUEL_TANK_RESERVE_L = 5`; `fuelBurnAgainstReserve` clamps tank to the
  reserve; `machineCapabilityVerdict` `FUEL_EMPTY` at ≤ 5 L; activation
  `FUEL_RESERVE_INSUFFICIENT` if the first session burn exceeds usable litres;
  road haul burn via `roadHaulBurnL` (`fuel_l_per_km`).

## Evidence matrix

| Check | Source | Evidence | Result |
|---|---|---|---|
| Crew/truck budget from state | `capacityResourcesForState` | source-verified | Pass |
| Daily shift cap across order split | `workerWithinDailyShiftCap` | source-verified | Pass |
| Fatigue accrual and recovery | `updateWorkerDay`, `nightFatigueAfterRecovery` | source-verified | Pass |
| Queue capacity gate | `DELIVERY_DEFERRED` | source-verified | Pass |
| Queue idle cost charged | `settle_elevator` ledger | source-verified | Pass |
| Fuel reserve enforced | `fuelBurnAgainstReserve`, activation gate | source-verified | Pass |
| Multi-stop day | shift cap | source-verified | Pass |
| Queue wait visible on active load | not in `activeLoad` | source-verified | **Gap — LOG-08** |

**Stage verdict: Fully functional (static), with observation gap LOG-08.**
