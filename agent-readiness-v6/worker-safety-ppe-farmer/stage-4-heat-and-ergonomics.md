# Stage 4 — Heat and ergonomics

## Stage verdict

Partially functional. `set_worker_schedule`, task assignment and `rest_until_fit` are live, and Night heat/ergonomic injury rolls use live weather and fatigue; ergonomic strain ignores PPE/cert discounts and rotation effects were not runtime-verified (source-verified; runtime not re-probed).

## Scope

Verify `set_worker_schedule`, task assignment and `rest_until_fit`: live-temperature heat factors, repetitive-hour/fatigue strain, shift bounds, rest/recovery, blocked capabilities and whether rotation reduces exposure.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `set_worker_schedule`/`rest_until_fit` in `src/farmbench/tools/registry/labor.ts#laborToolEntries`; task assignment in `task-assignments.ts`. | source-verified |
| Provider schema / fallback / aliases | `workerId`, `shiftHours`, `taskId` keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | Labor invokes. | source-verified |
| Engine mutation | `src/farmbench/engine/safety-system.ts#heatInjuryFactor`, `#ergonomicInjuryRate`; `src/farmbench/engine/labor-system.ts#rollInjury` (:102-135, heat at :714); `src/farmbench/engine/wellbeing-system.ts#ownerInjuryProbability`; `src/farmbench/engine/owner-exposure.ts#ownerExposureHazard`; `advanceOwnerWellbeingTick`. | source-verified |
| Scheduler / Night caller | `runNightDomainPasses` applies heat/ergonomic rolls. | source-verified |
| Persisted state / invariants | Worker fatigue/injury, owner exposure; `assertStateInvariants`. | source-verified |
| Observation | `get_wellbeing_status`, `buildObservation`. | source-verified |
| Ledger / NAV / scoring | Sick pay/claims via `postLedgerEntry`; `scoreFarmRun`. | source-verified |

## Positive path

The agent rotates workers out of hot shifts, rests an exhausted worker and reduces fatigue; Night rolls apply lower heat/strain factors.

## Negative / guard path

An injured/exhausted worker is refused at activation; `ergonomicInjuryRate(hoursWorked, fatigue)` ignores PPE and certification (WSP-4). No rotation-delta proof without runtime.

## Citations

`src/farmbench/engine/safety-system.ts#heatInjuryFactor`, `#ergonomicInjuryRate`; `src/farmbench/engine/labor-system.ts#rollInjury` (:102-135, :714); `src/farmbench/engine/wellbeing-system.ts#ownerInjuryProbability`; `src/farmbench/engine/owner-exposure.ts#ownerExposureHazard`.

## Stage findings

- **WSP-4 (Medium):** ergonomic strain ignores PPE/cert; see findings-and-fixes.md.
