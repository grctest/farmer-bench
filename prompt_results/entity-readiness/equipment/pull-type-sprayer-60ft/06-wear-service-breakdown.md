# 06 — Wear, service and breakdown

## Verdict

**Mostly functional (source-verified).** Wear, cold/mild wear factors, weather
multipliers, 100 h/500 km service, breakdown hazard and grounding are live. The
one gap is that the sprayer implement's condition is not included in the field
work-rate calculation (PTS-60-06).

## Evidence matrix

| Requirement | Source | Result | Evidence |
|---|---|---|---|
| Wear formula | `machinery.ts#applyMachineWear` | `condition − min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1+overload))` | source-verified |
| °C/mud/frozen/forced | `#weatherWearMultiplier` | mud 2.5, frozen 1.6, forced ×1.5 | source-verified |
| Wear factors | `machinery-system.ts` `wearFactor = (freezing ? 4 : 0.5) × ...` | cold 4 vs mild 0.5 | source-verified |
| Fuel-quality / fouling uplift | same | applied to `wearFactor` | source-verified |
| Service interval 100 h | `MACHINE_SERVICE_INTERVAL_HOURS`, `#machineHoursUntilService` | hours since `lastServiceEngineHours` | source-verified |
| Service interval 500 km | `MACHINE_SERVICE_DISTANCE_KM`, `#machineServiceOverdue`, `#recordMachineDistanceKm` | odometer Night pass runs in every ruleset | source-verified |
| Service overdue blocks work | `machineCapabilityVerdict` → `DUE_SERVICE` (`schedule_maintenance`) | active | source-verified |
| Night service cost | `machinery-system.ts#runScheduledMaintenance`, `machinery.ts#machineMaintenanceCostCents` | dealer quote for restored condition, floored at restored NAV | source-verified |
| Breakdown hazard | `#breakdownHazard` | `min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))` | source-verified |
| Combined probability cap | `#machineBreakdownProbability` | capping at 0.6 after neglect + cold | source-verified |
| Breakdown roll | `#rollBreakdown` with `'machinery'` RNG stream | seeded per machine/phase/day | source-verified |
| Grounding | `#machineGrounded` `< GROUNDED_CONDITION (40)`, `machineWorkRateFactor` returns 0 below 40 | order paused with `MACHINE_GROUNDED` | source-verified |
| Work-rate degradation | `#machineWorkRateFactor` | 1 at ≥70, 0.8–0.9 at 40–69, 0 below 40 | source-verified |
| Implement condition in the spray rate | `scheduler/index.ts` `conditionScalingAttachment` (till/weed only) | **not applied to spray** | source-verified (PTS-60-06) |
| Breakdown pauses the order | `machinery-system.ts` (`broken` set) → `pauseWorkOrder` | active | source-verified |
| Wear reaches resale/NAV | `#withRecomputedResale` | recomputed on every condition write | source-verified |

## Trace

Night `createMachinerySystem`: for each machine that had a progressed order,
`workOrderFuelBurnL` / `burnL` → `weather = workWeatherContext` →
`probability = machineBreakdownProbability(breakdownHazard(...), {inRegime,
neglectUplift, coldRisk})` → `rollBreakdown` → if broken: `recordMachineSpill`
then `applyMachineWear(...)`, `outOfService: true`, `readyTick` from
`machineRepairQuote`, pause order. Else `applyMachineWear(machine, {hours,
wearFactor, weather})`.

`machineGrounded` is checked in `machineCapabilityVerdict` (activation and
dispatch) and again in the Night loop (a machine that crosses 40 mid-order
pauses the order and takes no further wear).

## Findings

- **PTS-60-06 (Medium)** — Pull-type sprayer condition never scales the 7 ac/h
  rate. Tractor condition (65 in the opening fleet → 0.8833) does scale
  productive hours.

## Regression scenarios

- Positive: condition 60 sprayer, 5.714 field hours on a mild day →
  `condition` falls by `min(5, 5.714 × 0.5 × 0.1) = 0.2857`, engineHours +5.714.
- Negative: condition 39 sprayer → activation `MACHINE_OUT_OF_SERVICE` with
  `repair_machine`; Night `machineWorkRateFactor(39) = 0` and the order pauses.

