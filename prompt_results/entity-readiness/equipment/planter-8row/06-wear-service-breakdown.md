# Stage 6 — Wear, service and breakdown

**Stage verdict: Fully functional** (source-verified — the mechanics are live and
consumed; see F-06 for the one rate caveat).

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| wear = min(5, h × wearFactor × 0.1 × weatherMult) | `machinery.ts#applyMachineWear` | source-verified | Pass |
| mild 0.5, cold 4 | `createMachinerySystem` `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER : 0.5) * …` | source-verified | Pass |
| mud 2.5 / frozen 1.6 / forced 1.5 | `weatherWearMultiplier` | source-verified | Pass |
| planter takes its own wear when working | `workingMachineId` + loop over `next.machinery.machines` | source-verified | Pass |
| fouling uplift on plant | `foulingWearUpliftPct`/`implementFoulingPct` | source-verified | Pass |
| service due at 100 h / 500 km | `machineHoursUntilService`, `machineServiceOverdue`, `MACHINE_SERVICE_DISTANCE_KM` | source-verified | Pass |
| service runs at Night at condition-gain quote | `runScheduledMaintenance` → `machineMaintenanceCostCents` | source-verified | Pass |
| service cost floored at NAV uplift | `machineMaintenanceCostCents` max(quote, navGain) | source-verified | Pass |
| `breakdownHazard` formula + cap | `machinery.ts#breakdownHazard` min .25, 0.01+0.15×… | source-verified | Pass |
| total breakdown cap 0.6 | `machineBreakdownProbability` | source-verified | Pass |
| breakdown pauses the order | scheduler/machinery `pauseWorkOrder`, `outOfService`, `readyTick` | source-verified | Pass |
| `machineWorkRateFactor` reduces acres (tractor) | scheduler `productiveHours` | source-verified | Pass |
| implement condition reduces planting rate | scheduler `conditionScalingAttachment` (till/weed only) | source-verified | Gap (F-06) |
| grounded below 40 | `machineGrounded`; `GROUNDED_CONDITION`; Night pause + `MACHINE_GROUNDED` | source-verified | Pass |

## Complete trace

- **Public tool / schema:** `get_machinery_status`, `schedule_maintenance`
  (optional booking), `repair_machine`; machine read is always available.
- **Registration / availability:** machinery domain; `M/A/E`.
- **Handler / engine mutation:** machinery tick maps every machine; for
  machines with an operating order: `hours = lastProgressHours`,
  `weather = workWeatherContext(...)`, `coldRisk`,
  `foulingUplift` (plant/till implements), `wearFactor`,
  `probability = machineBreakdownProbability(breakdownHazard(...), {inRegime, neglectUplift, coldRisk})`.
  On `rollBreakdown` hit: `outOfService: true`, `readyTick` from
  `machineRepairQuote(...).days`, `workshopJobId`, `partsStatus`, plus a
  bounded spill; the order is paused (`machine breakdown`) in the same tick.
  On success: `applyMachineWear(state, {hours, wearFactor, weather})` recomputes
  resale (`withRecomputedResale`) and increments `engineHours`.
- **Scheduler / Night:** the machinery tick runs each phase; the wear loop runs
  every phase (Night included). `runScheduledMaintenance` runs at Night for
  `maintenanceScheduled` or `machineServiceOverdue` machines, charges
  `machineMaintenanceCostCents` and heals to condition 100 with
  `lastServiceEngineHours`; `SERVICE_DUE` / `MAINTENANCE_DEFERRED` notices.
- **Persisted state:** `condition`, `engineHours`, `lastServiceEngineHours`,
  `resaleValueCents`, `fullConditionValueCents`, `outOfService`, `readyTick`,
  `repairTimeDays`, `partsStatus`, `workshopJobId`, `mudWorkHours`,
  `weatherWearDeltaPct`, `appliedWearMultiplier`, `coldStartRiskPct`.
- **Observation / alert:** `get_machinery_status` condition, `grounded`,
  `hoursUntilService`, `dueInHours`, `dueInKm`, `odometerKm`,
  `outOfService`, `readyTick`, `partsStatus`, `maintenanceScheduled`. Alerts
  `MACHINE_BREAKDOWN`, `MACHINE_GROUNDED`, `SERVICE_DUE` mapped to
  `repair_machine` / `schedule_maintenance`.
- **Ledger / NAV:** service posts `repairs` debit / `cash` credit (cost floored
  at NAV meaning); wear lowers `resaleValueCents` in NAV immediately.
- **Invariants:** condition bounds, `resaleValueCents` recomputed via the one
  write site; `assertStateInvariants` post-invoke.

## Findings touching this stage

- F-06 (Low): planter implement condition does not scale planting rate, only
  tractor condition does.
