# Skill, qualification and training.

## Scope

Verify `SPECIALTY_FOR_OPERATION` maps till, plant, fertilize, harvest, haul, transport, roll, mulch, stone_pick, bale_straw, forage operations, irrigate and construct to `machine_operator`, and that no other specialty silently covers those operations. Check that `operatorQualifiedForOperation` verifies both the worker's specialty and minimum skill (0.6) before a work order binds, that coaching or training raises skill measurably, and that a low-skill operator behaves differently in loss and breakdown risk from a high-skill one. Note that unlike the spray hand, this role has no spray/WPS certification requirement — confirm no false gate is imposed.

## Gate assessment — Executed

| Stage | Handler / engine mutation | Evidence class | Result |
|---|---|---|---|
| 1 | `hire_worker` → `hireWorker` + `upsertWorkerSeam`; `setWorkerSpecialty` | source-verified | Pass |
| 2 | `machineCapabilityVerdict` + `operatorQualifiedForOperation` in activation/dispatch | source-verified | Pass |
| 3 | `attemptCertification` writes cert; `trainWorker` adds 0.1 skill | source-verified | Pass |
| 4 | Scheduler claims operator/machine, rolls attendance/no-show | source-verified | Partial |
| 5 | Dispatch re-checks qualification; `delegateWorkOrder` sets operator | source-verified | Pass |
| 6 | `createLaborSystem` settles pay; `pay_payroll` posts ledger once | source-verified | Pass |
| 7 | `rollInjury` uses `heatInjuryFactor`; `ppeHazardFactor` discounts breakdown | source-verified | Pass |
| 8 | `advanceWorkerPerformanceNight` scores tasks; coaching moves score | source-verified | Pass |
| 9 | `applyMachineWear` + `engineHours`; `runScheduledMaintenance` | source-verified | Pass |
| 10 | `COLD_START_REFUSED`/`MACHINE_LAID_UP`/`FUEL_EMPTY` shared gates | source-verified | Pass |
| 11 | `combineRotorLossPct`/`crackedGrainDockPct` + `combineLossFromSettings` | source-verified | Pass |
| 12 | `CAPACITY_SHORTFALL` notice; `bookContractor` manual | source-verified | Partial |
| 13 | Failure paths return rejection codes, not silent no-ops | source-verified | Pass |

## Trace

- Every synchronous action mutates persisted state (workers, seams, machines,
  lots, ledger) through the handler; work orders bind a qualified operator and a
  capable machine or queue with an actionable reason.
- Scheduler/Night systems run via `runTick` (`createSchedulerSystem`,
  `createLaborSystem`, `createMachinerySystem`); no helper or notice lacks a live
  caller.
- **Gap (F-02):** contractor fallback is executed only when the agent calls the
  contractor tool; the scheduler merely notifies.
- **Gap (F-03):** `advanceStandingDuties` runs at Night but cannot materialise a
  machinery duty because the roster grammar is care-only.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: executed (with F-02/F-03 gaps)
