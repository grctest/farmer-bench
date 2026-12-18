# Stage 3 — Condition check: does `resumeConditionsMet` gate on real state?

**Verdict: WORKS.** Every resumed order is re-validated against engine-derived field/weather and
the cached work-window seam; caller-supplied observations are explicitly refused.

## Design intent

`lat.md/scheduler.md#Carry-over and resume` calls `resumeConditionsMet` the encoder of "why an
order can restart" and says `lat.md/scheduler.md#Economy, information and capacity` that "resume
conditions are enforced in every path". `lat.md/tools.md#Agent tools#Tool contracts and perception`
requires engine authority over caller values.

## What works (source-verified)

- `carry-over.ts#resumeConditionsMet` (222–266) checks each attached gate against
  `ObservedConditions`: soil temperature, soil moisture, wind, seven-tick rain sum, smoke index
  and lightning window. An order with no gates passes. `requireObserved` (865–882) rejects
  non-finite observations.
- `scheduler/index.ts#observedConditionsForOrder` (543–585) derives those values from the
  persisted `field.soil`, seeded `dailyWeather(seed, day)` for wind and the next seven days'
  precipitation, and `state.extendedSystems.workWindow.today` for smoke/lightning (with a
  `wildfire_smoke` event bump). Its comment records that a fresh per-day draw used to disagree
  with the work-window gate and was replaced by the same cached seam — so the check and dispatch
  gate share one source.
- Live caller chains:
  - Night: `createSchedulerSystem#run` → `autoResumePlan` (scheduler/index.ts:2466) →
    `autoResumeDecision` → `resumeConditionsMet` (carry-over.ts:727).
  - Dispatch/tick: `resumeWeatherPausedOrders` → `autoResumeDecision` (1831, 1933) with
    `observed: observedConditionsForOrder(...)` (1842, 1945).
  - Agent reads/mutations: `registry/scheduler.ts#resumeContextFor` (1545–1568) supplies
    `observed: {...observedConditionsForOrder, ...observedWorkWindow}` to
    `get_work_order_resume` (1225), `resume_work_order` (1388), `activate_work_order` (407) and
    `get_night_resume_plan` (1490).
  - Advisory forecast: `predictedClearTick` (carry-over.ts:506–521) →
    `registry/scheduler.ts#get_action_capacity` (256) and `get_work_order_resume` (256–263).
- `resume_work_order` refuses caller-supplied observations (`hasCallerObserved`,
  registry/scheduler.ts:1345–1355), so an agent cannot forge a passing condition.

## What is broken or missing

- **F2 (high, cross-stage):** `machinery-system.ts#completeReadyRepairs` (1049–1098) resumes
  `paused_operator` orders with `resumeWorkOrder` and **never calls `resumeConditionsMet`**. See
  stage 7. This is the one path where real gates do not gate the resume.
- **F10 (low):** when a gate fails, `autoResumeDecision` returns the generic
  `FIELD_NOT_TRAFFICABLE` code (carry-over.ts:731) without naming which condition failed; only
  the free-text `reason: 'resume conditions are not met'` distinguishes it from a trafficability
  hold. The agent cannot target the gate it must wait for.
- **F6 (medium):** the observation's `machineHoldRemainingDays` countdown is derived from a
  different boundary than `isStale`, so an agent timing its gate-setting can misread readiness.

## How to fix

- Route the repair-completion path through `autoResumeDecision` (F2).
- Add `failedCondition?: keyof ResumeConditions` to the `hold` decision and a distinct
  `RESUME_GATES_UNMET` code (F10).
- Keep `observedConditionsForOrder` as the single observation authority; do not add caller
  overrides.

## Evidence labels

source-verified for all helpers and live caller chains; no runtime probe.
