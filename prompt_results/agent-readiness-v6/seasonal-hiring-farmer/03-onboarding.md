# Stage 3 — Onboarding

**Persona action:** hire ahead of peaks, honour the 14-day (+2 in planting/harvest/calving) onboarding ramp, recover after it, and re-hire repeatedly without corrupting the readout.

**Stage verdict:** **Fully functional (H-03 resolved).** The ramp is a real elapsed-day state machine, not a constant: it slows chore hours, feeds scheduler capacity, and is published by the hire tool, observation and task planning. The only caveat is that SH-02 lets a default hire start at skill 1.0 and therefore skip the ramp entirely.

## Gate table

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | `rampDaysRemaining` in `hire_worker` result (`registry/labor.ts:743-747`) and in `CrewReadinessObservation.payrollOverdueDays/rampDaysRemaining` (`observe.ts:1851`). |
| Reachable | Pass | Derived from persisted `hiredDay`/`hiredYearIndex` on `WorkerState`; no hidden status tool. |
| Executed | Pass | `engine/labour-ramp.ts#onboardingRampDays:55-65`, `#onboardingRampDaysRemaining:68-78`, `#onboardingHoursFactorForWorker:87-95`; `task-assignments.ts#planChore:1036-1050`; `scheduler/capacity.ts:353-358`. |
| Effective | Pass | Still-ramping hands are charged 1.25× hours (`ONBOARDING_HOURS_MULTIPLIER`), capped by the 1.5× shift cap (`:1053-1065`), and discounted in capacity (`1 / factor`). Skill ≥ 0.8 ends the ramp. |
| Observable and recoverable | Pass | `rampDaysRemaining` published in hire result, `readiness` (`observe-alerts.ts:4350`) and `plan` data (`task-assignments.ts:1117`); it decreases to 0 with elapsed days. |
| Settled and durable | Pass | `hiredDay`/`hiredYearIndex` persist on the worker; cross-year via `elapsedHireDays` absolute arithmetic (`labour-ramp.ts:49-51`); fatigue/pay effects post through the Night labour pass. |
| Repeatable and economical | Pass (caveat) | Repeats per worker (stamp per hire); a default hire starting at skill 1.0 skips the cost (SH-02). |

## Complete trace

- **Public tool / exact schema:** `hire_worker` (`registry/labor.ts:314`) reports `onboardingDays: onboardingRampDays(worker, clockDerivedSeasonPhase)` and `rampDaysRemaining: onboardingRampDaysRemaining(worker, clockDerivedSeasonPhase, state.clock)` (`:742-747`). `assign_task` (`registry/labor.ts:1116`) charges the ramp through `planChore`. `get_action_capacity` (`registry/scheduler.ts:194`) reports the discounted crew-hours budget.
- **Registration & availability predicate:** single `hire_worker` entry, `available: externalLaborAllowed`; ramp helpers are engine-only (not separate tools). `get_observation` is phase `*`.
- **Handler → engine mutation:** `planChore` computes `rampPhase = onboardingPhaseForDay(state.clock.day)`, `rampFactor = onboardingHoursFactorForWorker(...)`, `rampDays = onboardingRampDaysRemaining(...)` (`task-assignments.ts:1036-1047`), multiplies `effectiveHours *= rampFactor` (`:1050`), computes pay with 1.5× overtime (`:1066-1075`) and returns `onboarding` and `rampDaysRemaining` in the plan (`:1116-1117`). The chore is persisted with hours/fatigue/pay seams (`registry/labor.ts:1359-1484`).
- **Scheduler / Night caller:** `capacityResourcesForState` reduces effective worker crew by `1 / onboardingHoursFactorForWorker` (`scheduler/capacity.ts:353-358`); Night labour pass accrues fatigue/pay (`labor-system.ts:778-782`) and recovers 12 fatigue points nightly (`labor.ts#NIGHT_FATIGUE_RECOVERY_POINTS:371`).
- **Persisted state and invariants:** `worker.skill`, `worker.hiredDay`, `worker.hiredYearIndex`, `worker.fatigue`, `worker.payAccruedCents`, `workerSeams.choreHoursToday`; bounds enforced by `state/invariants.ts` and `state/invariants-extra.ts`.
- **Observation / alert:** `crewPayRampProjection` publishes `rampDaysRemaining` computed against `state.clock.phase` (`observe-alerts.ts:4342-4356`); hire result publishes it against the clock-derived phase. A hand at skill ≥ 0.8 reports 0.
- **Ledger / NAV settlement:** ramp hours raise payable wages (not cash until `pay_payroll`); the extra hours are a real cost, not a posted fee at hire. `wagesPayableCents` is an obligations-bucket NAV liability (`scoring.ts:1551-1583`).

## Evidence matrix

| Claim | Evidence class | Symbol |
|---|---|---|
| Ramp 14 days, +2 peak, skill 0.8 completion | source-verified | `labour-ramp.ts:6,21,24,27-31,55-65` |
| Elapsed-day interpolation across year boundary | source-verified | `labour-ramp.ts#elapsedHireDays:34-52` |
| 1.25× hours while ramping, published in plan | source-verified | `labour-ramp.ts#onboardingHoursFactorForWorker:87-95`; `task-assignments.ts:1036-1050,1116-1117` |
| Capacity discount from ramp | source-verified | `scheduler/capacity.ts:353-358` |
| Ramp published by hire tool and observation | source-verified | `registry/labor.ts:742-747`; `observe-alerts.ts:4350`; `observe.ts:1851,4630` |
| Default hire skips ramp | source-verified | SH-02; `registry/labor.ts:418-424`; `labour-ramp.ts:59-60` |

Runtime behavior was **not re-probed**.
