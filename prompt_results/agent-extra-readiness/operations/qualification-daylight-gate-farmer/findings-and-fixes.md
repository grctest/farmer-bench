# Findings and fixes - qualification-daylight-gate farmer

Counts: **Critical 0, High 0, Medium 2, Low 1.**

All source-verified. Runtime was not re-probed.

## F14-1 - Night carry-over resume plan skips the daylight/work-window gate

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/index.ts#applyResumeDecisionPlan` (`2010-2067`); Night plan context (`2264-2289`); contrast `resumeWeatherPausedOrders` (`1537`) and `resumeContextFor` (`src/farmbench/tools/registry/scheduler.ts:1544`).
- **Live-caller chain:** `createSchedulerSystem` Night block -> `autoResumePlan` -> `applyResumeDecisionPlan` -> `availableOperatorIds(next, 1)` + `operatorQualifiedForOperation` -> `resumeWorkOrder`.
- **Why:** At Night with no night lights, field hours are zero and the scheduler's normal resume/ dispatch paths refuse to bind. The Night plan still evaluates with `operatorAvailable` from `availableOperatorIds(next, 1)` and no `workWindow`, so a daylight-only paused order can be resumed and hold an operator/machine overnight. The agent sees the order become active but it cannot progress until daylight.
- **Exact fix:** In the Night plan, pass the real `workWindow: workWindowGateForDispatch(working, order, field, completedClock)` and compute `operatorAvailable` from the phase's actual field hours (or skip the plan when `capacity.fieldHours === 0`), matching `resumeWeatherPausedOrders`.
- **Positive regression:** At a zero-field-hour Night a paused outdoor order stays paused; the same order resumes at the next daylight phase.
- **Negative regression:** A night-lights run or an indoor order still resumes at Night.

## F14-2 - Documented retired/deceased owner check is absent

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` owner branch (`285-301`); doc claim in `lat.md/scheduler.md#Scheduling loop`.
- **Live-caller chain:** All binding paths -> `operatorQualifiedForOperation(state, 'W-owner', ...)`.
- **Why:** `lat.md/scheduler.md` says the predicate "refuses an injured or exhausted owner (fatigue >= 90), retired/deceased owners". The code only checks fatigue and the haul CDL gate. If owner lifecycle state can mark retirement/death elsewhere, the scheduler would still bind the owner. This is either a stale doc or a missing gate; both are defects.
- **Exact fix:** Add the owner-lifecycle predicate (e.g. `state.owner?.retired === true || state.owner?.deceased === true`) to the owner branch, or correct the doc if retirement/death cannot occur in the scheduler's lifetime.
- **Positive regression:** A retired/deceased owner is refused and the order stays queued.
- **Negative regression:** An active, rested owner still binds.

## F14-3 - `plannedResumes` telemetry counts decisions that are never applied

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/index.ts:2296-2298` (count) vs `2020-2065` (apply).
- **Live-caller chain:** Night block -> `resumePlan.filter(decision.action === 'resume').length` -> `resumeTelemetry.plannedResumes`.
- **Why:** `applyResumeDecisionPlan` skips a resume when the machine is broken/grounded or no qualified operator is free. The plan's `operatorAvailable` is only "some operator is free", not "some operator qualified for this order", so the telemetry can report a planned resume that never happened. The agent is told work resumed when it did not.
- **Exact fix:** Count applied resumes (`applied.resumed.length`) for `plannedResumes`, or make the plan's `operatorAvailable` per-order by checking `operatorQualifiedForOperation`.
- **Positive regression:** A plan entry with no qualified operator is not counted as a resume.
- **Negative regression:** A successful resume is still counted once.
