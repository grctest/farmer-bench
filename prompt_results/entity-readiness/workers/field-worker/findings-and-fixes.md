# Findings and fixes — `field` Field worker

Ranking: Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

All findings are **source-verified** unless noted; no runtime probe was performed, so no finding claims a live dispatcher outcome.

| ID | Severity | Title | Stages | Gates hit |
|---|---|---|---|---|
| `FW-01` | High | Field wage band not enforced at hire | 1, 6, 12 | Effective, Repeatable+economical |
| `FW-02` | Critical | No nightly −12 fatigue recovery for ordinary workers | 2, 4, 7, 10, 12 | Effective, Observable+recoverable, Repeatable |
| `FW-03` | High | Onboarding ramp absent from capacity and work-order cost | 4, 6, 12 | Effective, Repeatable+economical |
| `FW-04` | High | Worker-bound chores do not change crop/soil state | 9, 12 | Executed, Effective |
| `FW-05` | High | Seeded hire-market wage ask ignored at hire | 1, 6 | Effective |
| `FW-06` | Medium | Observation misreports ramp and pay, omits wage/no-show/hours | 4, 10, 11 | Observable+recoverable |
| `FW-07` | Medium | Injured worker on approved leave never clears injury days | 7, 10 | Effective, Repeatable |
| `FW-08` | Medium | Autonomy policy does not gate manual foreman verification | 5, 8 | Effective |
| `FW-09` | High | Chore fatigue uses generic `effectiveHours × 2`, not `5 × max(0, h−8)` | 2, 4, 12 | Effective, Repeatable |
| `FW-10` | Low | Field skill floors duplicate literal 0.5 instead of `FIELD_WORK_MIN_SKILL` | 3 | Effective (drift) |

---

## FW-01 — Field wage band not enforced at hire (High)

- **Evidence.** `src/farmbench/tools/registry/labor.ts:175-189` validates `wage` against `min = Math.min(...bands)` and `max = Math.max(...bands)` over all catalog bands; `src/farmbench/catalog/data/labour/labour.json:9-13` defines the field band as 1500–2600 while machinery reaches 3200. A `role: 'field'` hire at 3200 is accepted and the rate flows into `planChore` and nightly `updateWorkerDay` pay.
- **Exact fix.** In `laborToolEntries.hire_worker.invoke` (`src/farmbench/tools/registry/labor.ts:170-189`), replace the global min/max with `bands.find((band) => band.skill === role)`, defaulting safely when no band matches: reject with `WAGE_OUT_OF_BAND` if `wage < band.min_cents_per_hour || wage > band.max_cents_per_hour`. Keep the no-catalog fallback but bound it by role (e.g., reuse a published per-role constant table). Apply the same role band to a market-candidate wage in `FW-05`.
- **Positive regression.** Hire `role:'field', hourlyWageCents:2600` → `OK`, worker wage 2600; hire `role:'field', hourlyWageCents:2601` → `WAGE_OUT_OF_BAND` with field min/max echoed; hire `role:'operator', hourlyWageCents:3200` still `OK`.
- **Negative regression.** Before fix, `role:'field', hourlyWageCents:3200` returns `OK` and a following `assign_task` accrues pay at 3200¢/hr, exceeding the advertised ceiling by 23%.

## FW-02 — No nightly −12 fatigue recovery for ordinary workers (Critical)

- **Evidence.** `src/farmbench/engine/labor.ts:93-96` only adds fatigue; `src/farmbench/engine/labor-system.ts:734-740` calls `updateWorkerDay` with `hoursWorked = 0` at night, which leaves fatigue unchanged. The sole `-12` is the `timeOffDays` early-return branch at `src/farmbench/engine/labor-system.ts:713-725`. `workerAvailable` (`src/farmbench/engine/labor.ts:191-198`) blocks at fatigue ≥ 90.
- **Exact fix.** In `createLaborSystem.run` (`src/farmbench/engine/labor-system.ts:708-886`), after the injury decrement and before constructing `next`, apply for `isNight && injury === undefined && (worker.timeOffDays ?? 0) === 0`: `fatigue: Math.max(0, updated.fatigue - 12)` (use a published `NIGHT_FATIGUE_RECOVERY_POINTS = 12` constant in `src/farmbench/engine/labor.ts`). Keep the time-off branch's existing −12 and make it use the same constant.
- **Positive regression.** Worker at fatigue 80 survives Night → fatigue 68; a worker at 8 → 0; `workerAvailable` returns true after a rest night.
- **Negative regression.** Before fix, worker at 80 remains 80 after Night; after repeated `assign_task` days fatigue reaches ≥90 and both `assign_task` and `delegate_work_order` return `OPERATOR_EXHAUSTED` permanently.

## FW-03 — Onboarding ramp absent from capacity and work-order cost (High)

- **Evidence.** `src/farmbench/engine/task-assignments.ts:788-798` applies `ONBOARDING_HOURS_MULTIPLIER = 1.25` and `VAGUE_HOURS_MULTIPLIER = 1.5` only in `planChore`. `src/farmbench/engine/scheduler/capacity.ts:80-109` derives `crew: 1 + employed` with no ramp term; all consumers (scheduler `src/farmbench/engine/scheduler/index.ts:390`, activation `src/farmbench/tools/registry-work-order-activation.ts:80`, dispatcher `src/farmbench/runner/dispatcher.ts:377`, `get_action_capacity` `src/farmbench/tools/registry/scheduler.ts:177`) share that function.
- **Exact fix.** Add a state-derived `effectiveCrewHoursFactor` to `capacityResourcesForState` that divides each ramping worker's contribution by 1.25 (and exposes the factor), have `phaseCapacity` multiply `crewHours` by it, and make `src/farmbench/engine/task-assignments.ts:788-798` consume the same helper instead of its local multiplier. If the design intentionally scopes the ramp to chores only, instead remove the claim from `plan-prompt`/`lat.md` and `crewPayRampProjection` — do not ship both stories.
- **Positive regression.** A farm with one newly hired `field` worker reports ~20% fewer schedulable crew hours than the same farm with a skilled worker, and a work-order binding consumes more hours for the new hand.
- **Negative regression.** Before fix, `get_action_capacity` reports the same slots before and after hire-day 1, so a plan that ignores the ramp is not visibly short.

## FW-04 — Worker-bound chores do not change crop/soil state (High)

- **Evidence.** `src/farmbench/tools/registry/labor.ts:821-1048` writes only task/audit/worker state. `scout_field` (`src/farmbench/tools/registry/field-work.ts:388-627`) and `soil_test` (`:631-819`) are direct cash/owner actions with no worker binding. `appendScoutingRecord` (`src/farmbench/engine/scouting.ts:262-280`) is never called from `assign_task`.
- **Exact fix.** In `assign_task.invoke` (`src/farmbench/tools/registry/labor.ts:886-944`), branch on `kind`: for `scouting_transect` with a valid `fieldId`, call `appendScoutingRecord` with noisy seeded `scoutingObservation` and persist to `field.scoutingHistory`, charging the chore's hours/pay to the worker; for `harvest_support` on a crop-ready field, credit a priced harvest-support work-order effect through `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; for `soil_test` add an optional `workerId` binding that deducts worker hours/fatigue instead of owner hours. Keep the direct actions working for solo runs.
- **Positive regression.** Assigning `scouting_transect` to a `field` worker on field F-1 grows `field.scoutingHistory` and changes the scouting recommendation the agent reads; `harvest_support` produces a graded lot.
- **Negative regression.** Before fix, the same assignment returns `OK` with `workQuality`, `effectiveHours` and pay, but `field.scoutingHistory`, `cropStand` and inventory are byte-identical.

## FW-05 — Seeded hire-market wage ask ignored at hire (High)

- **Evidence.** `get_hire_market.invoke` publishes `wageAskCents` (`src/farmbench/tools/registry/labor.ts:550-573`) from `hireMarketCandidate` (`src/farmbench/engine/labour-management.ts:672-725`), but `hire_worker.invoke` always sets `wage` from `hourlyWageCents`/`hourly_wage_cents` or default 2000 (`:170-174`); the candidate's ask is never read.
- **Exact fix.** In `hire_worker.invoke`, when `marketIndex !== undefined` and the caller supplied neither wage alias, set `wage = marketCandidate.wageAskCents`, then run the role-band validation from `FW-01`; echo `wageBasis: 'market'|'caller'` and any ignored caller value in result data.
- **Positive regression.** Hire candidate `index:0` with no wage → worker wage equals that candidate's published `wageAskCents` (bounded to the field band).
- **Negative regression.** Before fix, two candidates with different asks both produce a worker at 2000¢/hr, so the peak/off-peak wage signal is dead.

## FW-06 — Observation misreports ramp and pay, omits wage/no-show/hours (Medium)

- **Evidence.** `src/farmbench/engine/observe-alerts.ts:1487-1492` sets `payAccruedCents: worker.withheldPayCents ?? 0` and `rampDaysRemaining: onboardingRampDays(worker, phase)` (full window), not `onboardingRampDaysRemaining(...)`. `src/farmbench/engine/observe-views.ts:1920-1935` omits `hourlyWageCents`, `shiftHours` and `noShowProb`.
- **Exact fix.** In `crewPayRampProjection`, return `payAccruedCents: worker.payAccruedCents`, `withheldPayCents: worker.withheldPayCents ?? 0`, and `rampDaysRemaining: onboardingRampDaysRemaining(worker, state.clock.phase, state.clock)`. Extend `CrewReadinessObservation`/builder with `hourlyWageCents`, `shiftHours`, `noShowProb: noShowProbFor(state, worker.id)`, and `injury`.
- **Positive regression.** A worker hired 10 days ago shows `rampDaysRemaining: 4`, not 14; after full ramp it shows 0, and withheld pay no longer masquerades as accrued pay.
- **Negative regression.** Before fix, an agent budgeting a 14-day ramp for an already-ramped hand over-reserves capacity, and sees 0 accrued pay while a wage bill is pending.

## FW-07 — Injured worker on approved leave never clears injury days (Medium)

- **Evidence.** `src/farmbench/engine/labor-system.ts:713-726` returns early when `timeOffDays > 0`, before the injury decrement at `:727-733`.
- **Exact fix.** Move the `isNight && injury !== undefined` decrement (`src/farmbench/engine/labor-system.ts:727-733`) above the time-off branch, or perform the same decrement inside the time-off branch before returning. Preserve the existing −12 fatigue and +5 morale for time off.
- **Positive regression.** Worker with a 2-day strain and `timeOffDays: 2` recovers to no injury after two Night ticks.
- **Negative regression.** Before fix, `injury.daysRemaining` stays 2 indefinitely while `timeOffDays > 0`, so `workerAvailable` never returns true.

## FW-08 — Autonomy policy does not gate manual foreman verification (Medium)

- **Evidence.** `setAutonomyPolicy` writes `reviewThreshold`/`autoVerify` (`src/farmbench/engine/worker-performance.ts:190-229`) consumed only by `advanceDelegationNight` (`src/farmbench/engine/delegation.ts:258-269`). `verifyTask` (`:191-234`) checks only `canSupervise` and manager ownership.
- **Exact fix.** In `verifyTask` (`src/farmbench/engine/delegation.ts:191-234`), when `reviewerId !== ORG_OWNER_ID`, require the reviewer seam's `autoVerify === true` and `taskReviewScore(state, task) >= (seam.reviewThreshold ?? 0)`, otherwise return `AUTONOMY_POLICY_BLOCKED` with `enablingTool: 'set_autonomy_policy'` or an owner-review hint. Leave owner review unconditional.
- **Positive regression.** A foreman with `autoVerify: false` cannot verify a critical field task; the same foreman with `autoVerify: true` and a sufficient review floor can.
- **Negative regression.** Before fix, `set_autonomy_policy` has no observable effect on manual `verify_task`, contradicting the advertised governance.

## FW-09 — Chore fatigue uses a generic rate, not the documented formula (High)

- **Evidence.** `src/farmbench/engine/task-assignments.ts:804` computes `fatigueGain = Math.round(effectiveHours * 2)`; the handler applies it directly at `src/farmbench/tools/registry/labor.ts:960-970`. The documented rule is in `src/farmbench/engine/labor.ts:93-96` (`5 × max(0, hours − 8)`, cap 100) and is used only by `updateWorkerDay`.
- **Exact fix.** Export `fatigueGainForHours(hours: number)` from `src/farmbench/engine/labor.ts` implementing `Math.min(100, 5 * Math.max(0, hours - 8))` as a gain relative to current fatigue; call it from both `updateWorkerDay` and `planChore` (`:804`). Delete the `effectiveHours * 2` constant path. Combine with `FW-02` so night recovery uses the same published constant.
- **Positive regression.** A 6-hour chore adds 0 fatigue; a 10-hour chore adds 10; an 8-hour chore adds 0 — matching the documented threshold.
- **Negative regression.** Before fix, a 6-hour chore adds 12 fatigue and a 2-hour chore adds 4, so field hands fatigue on ordinary short assignments without ever crossing the 8-hour threshold.

## FW-10 — Field skill floors duplicate the literal 0.5 (Low)

- **Evidence.** `FIELD_WORK_MIN_SKILL = 0.5` at `src/farmbench/engine/scheduler/index.ts:205-206`; `TASK_KIND_SPECS` repeats `minSkill: 0.5` for `scouting_transect`, `parts_run`, `forage_cut_check`, `spray_guard`, `harvest_support` at `src/farmbench/engine/task-assignments.ts:40-127`.
- **Exact fix.** Import `FIELD_WORK_MIN_SKILL` from `src/farmbench/engine/scheduler/index.ts` (or move the constant to a dependency-free module such as `labour-ramp.ts` and re-export from both) and use it for the field chore specs; keep other chores' distinct floors (0.3/0.4/0.6) unchanged.
- **Positive regression.** Changing `FIELD_WORK_MIN_SKILL` to 0.6 changes both work-order binding and scouting/harvest-support chore gating with one edit.
- **Negative regression.** Before fix, a policy change to the published constant leaves `assign_task` admitting 0.5-skill hands for field chores while work orders reject them.
