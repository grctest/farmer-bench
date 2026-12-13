# Stage 3 - Condition check

Does `resumeConditionsMet` gate auto-resume on real state?

## What works

- `resumeConditionsMet` (`src/farmbench/engine/scheduler/carry-over.ts:228-272`) compares each attached gate against observed values: soil temperature, moisture, wind, rain forecast, smoke index, lightning window. An order with no gates passes; gates without observed conditions are refused by `requireObserved` (`:234`).
- `autoResumeDecision` calls it whenever the order carries gates and observed state is supplied (`:749-765`), and holds (`FIELD_NOT_TRAFFICABLE`, "resume conditions are not met") otherwise.
- Live callers supply observed state from engine truth, not caller answers: the Night resume loops pass `observedConditionsForOrder(state, order, completedClock, seed)` (`src/farmbench/engine/scheduler/index.ts:1745-1760,1848-1860`), and the tool resume path passes `resumeContextFor(...)` which builds it the same way (`src/farmbench/tools/registry/scheduler.ts:1530-1545`). The resume tool rejects caller-supplied observed keys (`hasCallerObserved`, `:1508-1518,1330-1345`).
- `predictedClearTick` (`carry-over.ts:520-535`) reuses the same predicate over a forecast; `get_night_resume_plan` and `resume_work_order` expose the resulting decision.

## What is broken or missing

- If an order carries gates but a caller omits `observed`, the decision holds with code `FIELD_NOT_TRAFFICABLE` and **no enabling tool**, so the agent is told nothing about how to obtain a re-validation. The live paths do supply observed, so this is a latent message-quality gap.
- `smoke_index_max` and `lightning_clear` are checked against optional observed fields defaulting to 0/false (`:259-270`), so a caller that omits smoke/lightning observed data passes those gates - fail-open for those two gates only.

## How to fix

- In the missing-observed branch, return `enablingTool: 'get_work_order_resume'` or `end_phase`.
- Require smoke/lightning observed fields when the corresponding gate is set (fail closed), or document the defaults.

## Evidence

- `src/farmbench/engine/scheduler/carry-over.ts:228-272,520-535,749-765`; `src/farmbench/engine/scheduler/index.ts:1745-1760,1848-1860`; `src/farmbench/tools/registry/scheduler.ts:1330-1345,1508-1545`.
- `lat.md/scheduler.md#Carry-over and resume`.
- Runtime: not re-probed.
