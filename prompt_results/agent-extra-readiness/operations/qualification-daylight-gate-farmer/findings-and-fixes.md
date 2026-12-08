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
- **Re-verified:** the Night plan context (`index.ts:2272-2289`) still passes no `workWindow` and no `field`; `applyResumeDecisionPlan` still calls `availableOperatorIds(next, 1)` (`:2050`) with a synthetic one-hour budget, while `phaseCapacity` returns `fieldHours: 0` at Night without night lights (`capacity.ts:461-465`) and `resumeWeatherPausedOrders` returns early at zero hours (`index.ts:1537`). (source-verified)
- **Improved fix:** Also replace the synthetic `1` hour with the phase's real `fieldHours` when choosing `availableOperatorIds`, and clear `resumeAfterTick` on any Night resume (see NEW-01).

## F14-2 (Medium -> Low) - Documented retired/deceased owner check is absent

- **Severity:** Low (was Medium)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` owner branch (`285-301`); doc claim in `lat.md/scheduler.md#Scheduling loop` (`:61`).
- **Live-caller chain:** All binding paths -> `operatorQualifiedForOperation(state, 'W-owner', ...)`.
- **Why:** `lat.md/scheduler.md:61` says the predicate "refuses an injured or exhausted owner (fatigue >= 90), retired/deceased owners". The code only checks fatigue and the haul CDL gate (`index.ts:285-301`). A sweep of `src/farmbench` finds no owner retirement/death lifecycle state at all - `retired` appears only on herd, lease, co-op and similar records, and `deceased` appears nowhere - and post-death succession is explicitly out of scope for this audit. The defect is therefore stale documentation, not a missing live gate.
- **Exact fix:** Correct `lat.md/scheduler.md:61` to describe the two checks that exist (fatigue >= 90 and the haul CDL gate). If owner lifecycle state is ever added, add the predicate to the owner branch at the same time.
- **Positive regression:** The doc lists exactly the checks the owner branch performs.
- **Negative regression:** An active, rested owner still binds; a fatigued owner is still refused.

## F14-3 - `plannedResumes` telemetry counts decisions that are never applied

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/index.ts:2296-2298` (count) vs `2020-2065` (apply).
- **Live-caller chain:** Night block -> `resumePlan.filter(decision.action === 'resume').length` -> `resumeTelemetry.plannedResumes`.
- **Why:** `applyResumeDecisionPlan` skips a resume when the machine is broken/grounded or no qualified operator is free. The plan's `operatorAvailable` is only "some operator is free", not "some operator qualified for this order", so the telemetry can report a planned resume that never happened. The agent is told work resumed when it did not.
- **Exact fix:** Count applied resumes (`applied.resumed.length`) for `plannedResumes`, or make the plan's `operatorAvailable` per-order by checking `operatorQualifiedForOperation`.
- **Positive regression:** A plan entry with no qualified operator is not counted as a resume.
- **Negative regression:** A successful resume is still counted once.
- **Re-verified:** `plannedResumes` still counts plan decisions (`index.ts:2296-2298`) while `applyResumeDecisionPlan` skips broken machines and missing qualified operators (`:2031-2056`). (source-verified)
- **Improved fix:** Prefer counting applied resumes (`applied.resumed.length`) and, if the planned number is still useful, publish it under a distinct name - the current write at `:2312-2314` also overwrites the previous value instead of accumulating it, so the field is a last-Night snapshot, not a running count.

## New findings (enhancement pass)

## NEW-01 - Night resume plan ignores the persisted restart-delay hold
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/index.ts#applyResumeDecisionPlan` (`:2010-2067`); `GatedWorkOrder.resumeAfterTick` (`:603-605`); contrast dispatch resume (`:1642-1644`) and repaired-machine resume (`:1746-1748`); `clearResumeAfterTick` (`:621-625`)
- **Why:** When a resume is held for a smoke/lightning/trafficability restart delay, `resumeAfterTick` is persisted on the order. Both dispatch resume paths skip an order while `completedClock.ticks < resumeAfterTick` and clear the field on resume. The Night plan never reads it and never clears it, so it can flip a held order to `active` and rebind an operator/machine before the delay expires - the same class of gate bypass as F14-1, for a different gate.
- **Exact fix:** In `applyResumeDecisionPlan`, skip entries whose `(order as GatedWorkOrder).resumeAfterTick` is greater than `clock.ticks`, and wrap the resumed order in `clearResumeAfterTick`.
- **Regression scenario (positive):** An order held until tick N+8 stays paused on a Night at tick N and resumes on the first Night/tick at or after N+8.
- **Regression scenario (negative):** An order with no hold resumes exactly as today, and a resumed order carries no stale `resumeAfterTick`.

## Enhancement pass summary
- **Verdict:** Partially functional -> Partially functional (unchanged).
- **Confirmed:** F14-1 (fix improved), F14-3 (fix improved).
- **Corrected:** F14-2 (Medium -> Low; stale doc, no owner lifecycle state exists).
- **Invalidated:** none.
- **New:** NEW-01 (Medium).
- **Runtime:** not re-probed (seed 42, current ruleset, standard diversified farm, 365 days).
