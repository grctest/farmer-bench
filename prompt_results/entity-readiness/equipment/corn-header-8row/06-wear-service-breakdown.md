# 06 — Wear, service and breakdown

## Scope

The header starts at condition 60 and degrades with use; `applyMachineWear`
reduces condition from actual hours/acres; `breakdownHazard` (and the header
curve) consults condition; `machineGrounded` removes a broken header from
available capacity; `machineFuelBurnL` reflects combine+header load; service
is reachable with cost and time; observation publishes condition and an
imminent-service alert before failure.

## Evidence matrix

| Gate | Tool / action | Source symbol | Evidence | Result |
|---|---|---|---|---|
| Condition starts at 60 | scenario | `src/farmbench/engine/scenario.ts#buildStartingState` | source-verified; committed-artifact F-01 | Pass |
| Header wears from work hours | Night pass | `src/farmbench/engine/machinery-system.ts` (order match via `workingHeaderMachineId`), `applyMachineWear` | source-verified; committed-artifact F-11 | Pass — worked header loses condition (0.5 factor → 0.1/pt per hour) and engineHours accrue |
| Header-only breakage curve | Night pass | `src/farmbench/engine/machinery.ts#isHeaderMachine`, `#headerBreakageHazard` | source-verified | Pass — `headerBreakageHazard(machine, hours)` used for header rows; condition-scaled and capped 0.25 |
| Condition-scaled hazard | Night pass | `breakdownHazard` (general) and `machineBreakdownProbability` (neglect/cold uplift, cap 0.6) | source-verified | Pass |
| Grounded header removed from capacity | scheduler / activation | `machineGrounded` (< 40), `scheduler/capacity.ts` counts grounded machines | source-verified; committed-artifact F-11 | Pass — grounded header blocks combine harvest at activation and is excluded from capacity |
| Base breakdown / pause | Night pass | machinery-system `broken` set → `pauseWorkOrder` ("machine breakdown") | source-verified | Pass — order pauses; machine `outOfService` with readyTick |
| Fuel burn includes header load | Night pass | `machineFuelBurnL`, `fuelRateLPerHour` uses combine `fuel_l_per_hour` only | source-verified | **Finding CH-06 (Low)** — header has no mass/fuel rate and does not change the computed burn |
| Service reachable with cost | `schedule_maintenance` | `src/farmbench/tools/registry/machinery.ts#schedule_maintenance`; `machineServiceOverdue` (100 h / 500 km) | source-verified | Pass (with note CH-08) — requires 100 h on the header clock; Night debits `machineMaintenanceCostCents` and restores condition |
| Condition alert before failure | `buildObservation` | `src/farmbench/engine/observe-alerts.ts` `machine:condition_service:<id>` when condition < 70, enabling `repair_machine` | source-verified; committed-artifact F-12 | Pass — published at 45 (medium) / <50 (high) before 40 grounding |
| Condition observable | `get_machinery_status` / `buildObservation` | `machinery.ts#get_machinery_status`; observation machines | source-verified | Pass |

## Trace

The machinery Night pass matches the header to a harvest order through
`workingHeaderMachineId` (reads `effectData.headerId`/`configuredHeaderId`).
The matched header takes `applyMachineWear` with the same `hours` and a
`wearFactor` of `0.5` (or `COLD_WEAR_MULTIPLIER = 4` in freezing), so 20 h of
cutting costs ~1 condition point. Breakdown uses `headerBreakageHazard` instead
of the general `breakdownHazard`: `0.015 + 0.18 * (100−condition)/100 *
min(1, hours/6)`, capped 0.25, then `machineBreakdownProbability` adds neglect
and cold uplift. A hit sets `outOfService`, `readyTick`, a repair quote and
pauses the order. `machineGrounded` returns true below 40 and blocks activation
and capacity. The observation layer raises `machine:condition_service` before
grounding.

## Defects

- **CH-06 (Low)** — fuel burn is combine-only; mounting a 6.1 m header does not
  alter `machineFuelBurnL` (no header mass in the catalog or weight uplift).
- **CH-08 (Low)** — routine `schedule_maintenance` is a Night action gated on
  the 100 h / 500 km clock, not a scheduler work order with calendar delay; for
  a header the clock only starts advancing once wear changes `engineHours` from
  null.

## Runtime status

Not re-probed.
