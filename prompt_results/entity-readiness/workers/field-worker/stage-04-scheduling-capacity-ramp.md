# Stage 4 — Scheduling, capacity and fatigue: the 14-day ramp

The ramp is live and state-derived: a still-ramping hand counts 1.25× hours and reduces crew capacity by the reciprocal, vague instructions further reduce it by the clarity factor, and hire stamps persist across ticks.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Ramp window | `ONBOARDING_RAMP_DAYS = 14`, +2 in planting/harvest/calving (`labour-ramp.ts:4-30`, `53-64`) |
| Ramp hours multiplier | `ONBOARDING_HOURS_MULTIPLIER = 1.25` (`labour-ramp.ts:20`), `onboardingHoursFactorForWorker` (`87-95`) |
| Capacity consumption | `effectiveWorkerCrew = Σ 1/onboardingHoursFactorForWorker(...)`; `crewHours = windowHours × ((crew−1)×factor + fatigue)` (`scheduler/capacity.ts:373-379`, `487-507`) |
| Vague-instruction factor | `clarityFactor = 1/(1 + vagueShare × (VAGUE_HOURS_MULTIPLIER − 1))` (`capacity.ts:380-390`) |
| Ramp persistence | driven by `hiredYearIndex`/`hiredDay` (`labour-ramp.ts:33-51`), persisted on `WorkerState` |
| Fatigue | `5 × max(0, hours − 8)` (`labor.ts:163-168`); Night −12 (`labor.ts:336-339`) |
| Night pass | `runNightDomainPasses` (`labor-system.ts:533-572`), `advanceWorkerPerformanceNight` etc. |
| Capacity counts worker | `capacityResourcesForState` crew `1 + employed` (`capacity.ts:354-420`) |

## Trace

- Public action: `hire_worker`, `get_action_capacity`, `end_day`.
- Handler/engine: labour; capacity.
- Engine mutation: `hiredDay`, `fatigue`, hours seams.
- Scheduler/Night: capacity derivation and Night recovery.
- Persisted state/invariants: `WorkerState`, `workerSeams`.
- Observation/alert: capacity readout, ramp status.
- Ledger/NAV: ramp inefficiency shows up as fewer effective crew-hours, not a cash line.
- Evidence: source-verified.

## Findings

None. The ramp is a real capacity reduction, not a label.

## Verdict

**Fully functional.**
