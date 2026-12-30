# Wear, service and breakdown

## Scope

Verify `applyMachineWear` adds `min(5, hours × wearFactor × 0.1 ×
weatherWearMultiplier)` per milking cycle (cold wearFactor 4, mild 0.5), service
is due at 100 engine-hours or 500 km through `machineHoursUntilService` and
`runScheduledMaintenance` at the condition-gain quote, `breakdownHazard` is
`min(.25, .01 + .15 × ((100-condition)/100) × min(1, hours/10))` capped at 0.6,
and `machineWorkRateFactor` (1 ≥70, 0.8–0.9 at 40–69, 0 below 40) slows or stops
real milking throughput.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `applyMachineWear`, `weatherWearMultiplier`, `machineWorkRateFactor`, `machineGrounded`, `GROUNDED_CONDITION`, `machineHoursUntilService`, `breakdownHazard`, `machineBreakdownProbability`, `machineServiceOverdue` are exported from `engine/machinery.ts`. `schedule_maintenance` is a provider-visible tool. Evidence: source-verified. |
| Reachable | Pass | Collect invokes `applyMachineWear` with `wearFactor = freezing ? COLD_WEAR_MULTIPLIER (4) : 0.5`; `breakdownHazard(wornParlor, milkingHours)` then `rollBreakdown`; `outOfService = true`, `readyTick = readyTickAfterDays(..., 2)`. `schedule_maintenance` is gated by `machineServiceOverdue` (100 h or 500 km). Evidence: source-verified. |
| Executed | Pass | Night: `createMachinerySystem` runs `applyMachineOdometer` every tick, `runScheduledMaintenance` and `applyMachineLayUp`/`applyMachineColdExposure` at Night. Wear persists `condition`, `engineHours`, `resaleValueCents`, `mudWorkHours`. Evidence: source-verified. |
| Effective | Partial | `machineWorkRateFactor` is applied to real yield at Night via `herd.milkingParlorMachineId` → `productUnitsPerHead` (condition 60 lowers yield ~13%; <40 → 0 and collect refuses `MACHINE_OUT_OF_SERVICE`). Breakdown from collect uses `breakdownHazard` only (no `machineBreakdownProbability` cold/neglect uplift) and `hours` is one round's session time, so overdue service does not raise a collect's odds. Evidence: source-verified. |
| Observable & recoverable | Pass | `SERVICE_DUE` notice names `schedule_maintenance`; `MACHINE_GROUNDED` notice names `repair_machine`/`schedule_maintenance`; observation publishes condition, `grounded`, `readyTick`, `enablingTool`. Evidence: source-verified. |
| Settled & durable | Pass | `runScheduledMaintenance` debits one `repairs`/`cash` entry at `machineMaintenanceCostCents` (condition-gain quote floored at the restored NAV), resets `lastServiceEngineHours` and `odometerKm`. Evidence: source-verified. |
| Repeatable | Pass (source) | Repeats every Night; deterministic seeded `rollBreakdown` on the `machinery` stream. Evidence: source-verified. |

## Trace

Collect: `applyMachineWear` → `breakdownHazard` → `rollBreakdown` → if broke,
`outOfService` + `readyTick` (2 days) → observation + next collect refuses.

Night: `createMachinerySystem` → `machineServiceOverdue` → `SERVICE_DUE` notice
→ `runScheduledMaintenance` → `machineMaintenanceCostCents` → `repairMachine(…,
100-condition, 0)` → ledger debit → `lastServiceEngineHours`/`odometerKm`
reset; `machineWorkRateFactor` feeds `productUnitsPerHead`.

## Verdict

**Partially functional** (source-verified): the wear, service, grounding and
work-rate seams are exact and live; breakdown odds in collect omit the
cold/neglect uplift and the collect weather ignores the year.

## Findings

- **MP-F12 (Low)**: collect breakdown bypasses `machineBreakdownProbability`
  (neglect/cold uplift) and uses year-independent weather.
- **MP-F01/MP-F02**: cold-start and winter approach conditions are not enforced
  before milking (see stages 3 and 8).

