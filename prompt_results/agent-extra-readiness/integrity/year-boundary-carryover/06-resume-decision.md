# Stage 6 - Resume decision

## What this stage is for

Confirm that a scheduler tool really calls `autoResumeDecision` and that it passes a monotonic run-day coordinate (day plus year index), not a bare crop-year day, so the pause cap, window check and gates agree on both sides of day 365.

## Traced path

Tool callers (all through `resumeContextFor`):
- `activate_work_order` -> `autoResumeDecision` at `src/farmbench/tools/registry/scheduler.ts` line 407
- `get_work_order_resume` -> line 1225
- `resume_work_order` -> line 1388
- `get_night_resume_plan` -> `autoResumePlan` at line 1490

`resumeContextFor` (`scheduler.ts` lines 1545-1568) passes:
- `currentDay: state.clock.day`
- `currentYearIndex: state.clock.yearIndex`
- `windowOpen: resumeWindowOpen(order, state.clock.day, state.clock.yearIndex)`
- engine-derived `observed` conditions and the real `workWindowGate`

Night callers:
- weather/zone resume -> `autoResumeDecision` at `src/farmbench/engine/scheduler/index.ts` lines 1831-1844 (passes `currentDay`, `currentTick`, `currentYearIndex`)
- repaired-machine resume -> lines 1933-1947
- `autoResumePlan` -> lines 2466-2489 (passes `currentDay` and `currentYearIndex`)

`autoResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts` lines 638-743) computes `daysPaused = pausedDays(order, context.currentDay, context.currentYearIndex)`, then applies the cancel cap, the work-window hold, the window-closed cancel, the plow-obligation hold, the operator-pause hold, resume gates and operator availability, in that order.

## What works

- Every live caller found passes both a crop-year day and its year index; none passes an absolute day into `currentDay`. The doc's claim that `autoResumeDecision` is not orphaned holds.
- With a stamped pause, `daysPaused` is absolute-day based, so the 21-day cap is honoured across the boundary rather than restarting.
- `resumeWindowOpen` and `overdueDays` use the same coordinate when `dueYearIndex` is present.
- The decision order matches the documented one: past-cap or closed window cancels, operator pause holds, smoke/lightning/trafficability hold with an enabling tool, unmet gates or missing operator hold, otherwise resume.

## What is broken or missing for an agent

- **F-02 (Medium)**: a restored order without `pausedYearIndex` gets `daysPaused = max(0, currentDay - pausedDay)`, so the cap check passes at the boundary and the order can resume or linger well past 21 days. The resume tools inherit this because they share `pausedDays`.
- **F-05 (Medium)**: `windowOpen` is computed from `absoluteDueDay(order)`, which assumes year 0 when `dueYearIndex` is absent. A restored dated order can be cancelled as "window closed" during the day even though the Night pass would re-anchor it to the current year and keep it open.
- **F-12 (Low)**: every cancel decision returns `sunkCostCents: 0` (`carry-over.ts` lines 662 and 697), so the ledger branch in `applyResumeCancel` (lines 762-774) never posts and the tool's advertised `sunkCostCents` is always zero.
- **F-14 (Low)**: `predictedClearTick` (`carry-over.ts` lines 506-521) returns the forecast entry's `tick`, but `resumeForecastForOrder` builds those entries with `tick` equal to the 0-6 day offset (`scheduler.ts` lines 164-184). `get_action_capacity` surfaces it as `predictedClearTick` (line 256), which an agent will read as a simulation tick.
- `ResumeDecisionContext.cancelKind` (line 625) is never supplied by any caller; it always falls back to `cancelParityKindForOrder`.
- `canResumePausedOrder` (`src/farmbench/engine/commercial-helpers.ts` lines 84-116) is published through `src/farmbench/public/engine.ts` line 350 but has no production caller (tests only); **F-16 (Low)**.

## Fixes

- Reject or backfill unpaired pause stamps before the decision runs (F-02).
- Require `dueYearIndex` when `dueDay` is set, or compute it from the creation clock (F-05).
- Compute a real sunk cost (seed, fuel, wear already posted) or remove the field from the decision and tool output (F-12).
- Label the forecast value as a day offset, or return `currentTick + offset * PHASES_PER_DAY` (F-14).
- Wire `cancelKind` from the tool path or delete the option; give `canResumePausedOrder` a caller or stop publishing it.

## Cross-references

- `lat.md/scheduler.md#Carry-over and resume`
- `lat.md/tool-domains.md#Work-order tools`
- Findings: F-02, F-05, F-12, F-14, F-16
