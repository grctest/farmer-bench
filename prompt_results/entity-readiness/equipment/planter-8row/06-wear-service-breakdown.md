# Stage 6 — Wear, service and breakdown (`planter_8row`)

**Stage verdict: Partially functional.** (Wear/service/breakdown wired; implement-condition work-rate nuance open.)

## Complete trace

| Layer | What the source does | Exact symbol | Evidence class |
|---|---|---|---|
| Exposed | `schedule_maintenance`, `repair_machine`, `get_machinery_status` (condition, hours until service, odometer, repair state, cold-start risk). | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `#get_machinery_status`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | source-verified |
| Reachable | Service due observable at 100 h / 500 km; `SERVICE_DUE` notice names `schedule_maintenance`; repair names `repair_machine`. | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance:2697–2711` | source-verified |
| Executed | `applyMachineWear` adds `min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1+overloadUplift))`; wear factor 4 in freeze, 0.5 mild; breakdown hazard `min(.25, .01 + .15×((100-condition)/100)×min(1,hours/10))`, layered neglect/cold uplift capped at 0.6; `rollBreakdown` is seeded. `machineWorkRateFactor`: 1 at ≥70, 0.8–0.9 at 40–69, 0 below 40. | `src/farmbench/engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard`, `#machineBreakdownProbability`, `#machineWorkRateFactor`, `#rollBreakdown`, `#COLD_WEAR_MULTIPLIER`, `#GROUNDED_CONDITION`; `src/farmbench/engine/machinery-system.ts:438–528` | source-verified |
| Effective | `machineWorkRateFactor(machine.condition)` multiplies productive hours (fewer acres) in `runScheduler`; attachment factor applies only for `till`/`weed` (PL8-IMPL-WEIGHT-RATE); grounded machine pauses its order via `machineGrounded`/`machineCapabilityVerdict`. | `src/farmbench/engine/scheduler/index.ts:1014–1023, 1109–1115`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict:185–197` | source-verified |
| Service | `machineHoursUntilService` uses 100 h; `machineServiceOverdue` also checks 500 km odometer; `runScheduledMaintenance` charges `machineMaintenanceCostCents` = max(condition-gain repair quote, NAV uplift), restores condition to 100 and resets hour/km clocks, defers with `MAINTENANCE_DEFERRED` if cash short. | `src/farmbench/engine/machinery.ts#machineHoursUntilService`, `#machineServiceOverdue`, `#machineMaintenanceCostCents`, `#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM`; `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance:2713–2801` | source-verified |
| Observable | `mudWorkHours`, `weatherWearDeltaPct`, `appliedWearMultiplier`, `coldStartRiskPct`, `hoursUntilService`, service/grounded notices with enabling tools. | `src/farmbench/tools/registry/machinery.ts#get_machinery_status`; `src/farmbench/engine/machinery-system.ts:638–661` | source-verified |
| Settled | Wear does not post cash directly; breakdown sets `outOfService`/`readyTick`/downtime from `machineRepairQuote`; service posts one balanced `repairs`/`cash` line. | `src/farmbench/engine/machinery-system.ts:484–509, 2763–2780` | source-verified |
| Durable | Odometer runs in the unconditional per-phase pass (`applyMachineOdometer`) in all rulesets (F-EQ-02 resolved); invariants validate condition and ledger. | `src/farmbench/engine/machinery-system.ts:669–671`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| Wear min(5, hours×wearFactor×0.1×weather) | `machinery.ts#applyMachineWear` | source-verified | Pass |
| Cold wear 4 vs 0.5 mild | `COLD_WEAR_MULTIPLIER`, `machinery-system.ts:438–440` | source-verified | Pass |
| Service 100 h / 500 km, quote floored at NAV gain | `machineHoursUntilService`, `machineServiceOverdue`, `machineMaintenanceCostCents` | source-verified | Pass |
| Breakdown formula and 0.6 cap | `breakdownHazard`, `machineBreakdownProbability` | source-verified | Pass |
| `machineWorkRateFactor` reduces real acres | `scheduler/index.ts:1109–1115` | source-verified | Pass for the bound machine |
| Bound **implement** condition reduces planted acres | `scheduler/index.ts:1014–1023` (till/weed only) | source-verified | **Fail — PL8-IMPL-WEIGHT-RATE (Medium)** |

## Stage findings

- **PL8-IMPL-WEIGHT-RATE (Medium):** a tractor-bound planter in condition 40–69 does not slow acres; fix by adding `plant` to `conditionScalingAttachment` in `runScheduler`.
- No Critical/High defect. Wear, service and breakdown otherwise reach state and ledger.

Runtime behavior not re-probed.
