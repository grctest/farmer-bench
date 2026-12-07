# Stage 6 - Resume decision

Does `autoResumeDecision` follow bounded resume rules instead of a generic cancel?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | `get_resume`, `resume_work_order`, `activate_work_order`, plus the Night carry-over resume plan. |
| Registration/availability | `get_resume` (`src/farmbench/tools/registry/scheduler.ts:1160-1226`), resume handler (`1370-1403`), activation (`392-414`), Night plan (`src/farmbench/engine/scheduler/index.ts:2264-2298`), dispatch resume (`1646-1658`, `1750-1763`). |
| Handler | `autoResumeDecision` orders decisions: past cap / closed window -> cancel; work-window code -> hold; plow hold; operator pause -> hold; missing observations -> hold; unmet gates -> hold; no operator -> hold; else resume (`src/farmbench/engine/scheduler/carry-over.ts:640-749`). |
| Engine mutation | Cancels go through `applyResumeCancel` in tool and Night-plan paths; resumes rebind an operator (`applyResumeDecisionPlan`, `src/farmbench/engine/scheduler/index.ts:2010-2067`). |
| Scheduler/Night caller | Four live call sites, listed above. |
| Persisted state/invariants | Cancel books sunk cost and a notice; resume clears `pausedDay`/`pausedYearIndex` (`src/farmbench/engine/scheduler/work-orders.ts:806-831`). |
| Observation/alert | Tool returns `action`, `decisionCode`, `reason`, `sunkCostCents`. |
| Ledger/NAV | `applyResumeCancel` posts losses/cash when sunk cost > 0 (`src/farmbench/engine/scheduler/carry-over.ts:771-783`). |
| Source symbol | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`; `#applyResumeCancel`. |
| Evidence class | source-verified. |

## Trace

The decision function is the bounded rule set and is reachable from tools and from the Night plan. It never auto-resumes an operator pause (except the explicit repaired-machine path with `allowOperatorResume: true`, `src/farmbench/engine/scheduler/index.ts:1750-1763`), and it cancels before holding.

The documented plow-obligation hold is unreachable in production (finding F13-2): `plowObligationResumeDecision` runs only when `context.field` is supplied (`src/farmbench/engine/scheduler/carry-over.ts:706-713`), but none of the callers supply `field` - the Night plan (`src/farmbench/engine/scheduler/index.ts:2272-2289`), the dispatch resume (`1646-1658`) and the tool context (`src/farmbench/tools/registry/scheduler.ts:1527-1545`) omit it.

This stage is partially functional: the bounded rules execute, but one documented branch is dead.
