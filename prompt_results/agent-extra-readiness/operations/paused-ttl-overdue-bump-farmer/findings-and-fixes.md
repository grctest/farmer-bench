# Findings and fixes - paused-TTL-overdue-bump farmer

Counts: **Critical 0, High 0, Medium 2, Low 3.**

All findings are source-verified unless stated. Runtime was not re-probed.

## F13-1 - Night TTL cancel bypasses the shared resume-cancel path

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/index.ts` Night carry-over block (`2145-2162`); `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` (`640-670`), `#applyResumeCancel` (`759-805`), `#cancelParityKindForOrder` (`345-354`).
- **Live-caller chain:** `createSchedulerSystem` -> Night carry-over block -> `cancelWorkOrder(carried, 'stale_paused_order')`. The resume path is `get_resume`/`resume_work_order`/Night plan -> `autoResumeDecision` -> `applyResumeCancel`.
- **Why:** The Night TTL uses the same 21-day comparator but a different cancel implementation. It books no sunk cost, emits `STALE_PAUSED_ORDER` instead of `WEATHER_WINDOW_CLOSED`, and ignores the documented single `cancelParityKindForOrder` authority. The agent sees two different settlement outcomes for the same "past cap" event.
- **Exact fix:** In the Night block, replace the direct `cancelWorkOrder` with the decision path: build the same `ResumeDecisionContext` already built for the resume plan, call `autoResumeDecision`, and for `action === 'cancel'` call `applyResumeCancel(working, carried, decision.reason, completedClock, decision.sunkCostCents)`. Keep the notice text but use the decision's code.
- **Positive regression:** An order paused 21 days with `sunkCostPerAcre > 0` cancels at Night with a `losses` debit and a `WEATHER_WINDOW_CLOSED` notice, identical to cancelling through `get_resume`.
- **Negative regression:** An order paused 20 days is untouched; a zero-cost order posts no ledger entry (bit-identical standard run).
- **Re-verified:** `index.ts:2147-2162` still calls `cancelWorkOrder(carried, 'stale_paused_order')` directly; `carry-over.ts:759-805` is still the only path that posts sunk cost. (source-verified)
- **Improved fix:** The Night plan context (`index.ts:2272-2289`) carries no `sunkCostPerAcre`, so routing through `autoResumeDecision` alone would still book 0 and would not match `get_resume`. Add a state-derived committed-cost figure to the Night context, and let `applyResumeCancel` own the notice (it emits `WEATHER_WINDOW_CLOSED` at `carry-over.ts:790-803`) instead of also pushing `STALE_PAUSED_ORDER` for the same order - otherwise the fix produces two notices per cancel.

## F13-2 - Plow-obligation resume hold has no production caller

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/carry-over.ts#plowObligationResumeDecision` (`76-90`, consumed at `706-713`); callers `src/farmbench/engine/scheduler/index.ts:1646-1658` and `2272-2289`; `src/farmbench/tools/registry/scheduler.ts#resumeContextFor` (`1527-1545`).
- **Live-caller chain:** `autoResumeDecision` is live, but the branch requires `context.field !== undefined && context.currentYearIndex !== undefined`; no caller supplies `field`.
- **Why:** The documented advisory that holds a paused follower planting while a plow obligation is unmet never executes in a real run. `lat.md/scheduler.md` describes resume as re-validated against the order and field; the field is missing.
- **Exact fix:** Add `field: state.fields.find((f) => f.id === order.fieldId)` to the three contexts (Night plan, dispatch resume, `resumeContextFor`), or document explicitly that the hold is tool-only and wire it there.
- **Positive regression:** A paused `plant` order whose field still carries an unharvested root-crop marker returns `hold/FIELD_NOT_TRAFFICABLE` with `enablingTool: 'start_work_order'`.
- **Negative regression:** A field with no plow obligation resumes unchanged; a non-plant or non-paused order returns `null`.
- **Re-verified:** `carry-over.ts:76-90,706-713`; no `field` in `index.ts:1646-1658`, `:1750-1763`, `:2272-2289` or `registry/scheduler.ts:1527-1545`. (source-verified)

## F13-3 - Overdue cancel horizon is one day later than the paused TTL it mirrors

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/carry-over.ts#overdueCancelDue` (`539-548`) vs `#isPastAutoCancelThreshold` (`105-107`); `src/farmbench/engine/scheduler/index.ts:2204-2214`.
- **Live-caller chain:** Night block -> `overdueCancelDue` -> `overdueDays > OVERDUE_AUTO_CANCEL_DAYS`.
- **Why:** The comment says it mirrors `AUTO_CANCEL_PAUSED_DAYS`, but `>` cancels on day 22 while the paused path cancels on day 21. The same-day bound promised for pauses does not hold for overdue work.
- **Exact fix:** Change `>` to `>=` in `overdueCancelDue` (or document the intentional one-day grace in both the constant comment and `lat.md/scheduler.md`).
- **Positive regression:** An order exactly 21 days overdue cancels on that Night.
- **Negative regression:** An order 20 days overdue still bumps and stays queued.
- **Re-verified:** `overdueCancelDue` uses `>` (`carry-over.ts:539-548`) while `isPastAutoCancelThreshold` uses `>=` (`:105-107`); Night consumers at `index.ts:2204-2222`. (source-verified)

## F13-4 (Low, corrected) - Overdue bump budget is lifetime and never resets

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts:500-506`; `src/farmbench/engine/scheduler/index.ts:2224-2231`.
- **Live-caller chain:** Night block -> `carried.overdueBumps`.
- **Why (corrected):** After seven bumps an order can never be boosted again, even in a later overdue episode after it dispatched and was paused anew. The lifetime semantics are explicitly documented on the field - `work-orders.ts:500-506` says "Reset is unnecessary: the budget is lifetime per order" - and the Night notice already says "bump budget spent" (`index.ts:2241`). So this is a design limitation, not the doc/code mismatch originally claimed. The remaining agent-facing gap is that `carryoverObservation` publishes `overdueBumps` and `bumpCap` but no exhausted marker.
- **Exact fix:** Either reset `overdueBumps` when the order resumes/dispatches, or rename/document the field as a lifetime budget and make the observation show "budget exhausted".
- **Improved fix:** Keep the documented lifetime budget unless product decides otherwise; add `overdueBumpsRemaining: max(0, bumpCap - overdueBumps)` to `carryoverObservation` (`observe.ts:2739-2751`) so the agent can see exhaustion before the next Night.
- **Positive regression:** A re-paused order gets a fresh seven-night boost window (only if the reset option is chosen).
- **Negative regression:** Within one episode the eighth night still holds priority.

## F13-5 - Legacy paused rows with a null pause year never age

- **Severity:** Low
- **Evidence class:** source-verified (historical/legacy shape)
- **File/symbol:** `src/farmbench/engine/scheduler/carry-over.ts#pausedDays` (`376-393`).
- **Live-caller chain:** Night TTL check and `autoResumeDecision`.
- **Why:** `pausedDay !== null && pausedYearIndex === null` returns 0, so a migrated order never reaches the cap. `pauseWorkOrder` always writes both, so this affects only legacy/migrated state.
- **Exact fix:** Treat a null `pausedYearIndex` as the current year (or stamp it on first read) instead of returning 0.
- **Positive regression:** A legacy paused order ages normally and cancels at 21 days.
- **Negative regression:** A correctly stamped order's day count is unchanged.
- **Re-verified:** `pausedDays` still returns 0 when either stamp is null (`carry-over.ts:376-393`); `pauseWorkOrder` always writes both (`work-orders.ts:780-803`). (source-verified)

## New findings (enhancement pass)

## NEW-01 - Carry-over observation labels the paused TTL on overdue rows
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe.ts#carryoverObservation` (`:2749`); `src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_AUTO_CANCEL_DAYS` (`:114`); `src/farmbench/tools/registry/scheduler.ts` `get_work_order_resume` (`:1194`, `:1223`)
- **Why:** Every row publishes `autoCancelDays: AUTO_CANCEL_PAUSED_DAYS`, including overdue orders whose horizon is `OVERDUE_AUTO_CANCEL_DAYS`. Both are 21 today, so the number is right by coincidence; if either constant is retuned (the F13-3 fix already proposes changing the comparator), the observation and the resume tool would report the wrong horizon for overdue work.
- **Exact fix:** Publish both horizons per row (e.g. `pausedAutoCancelDays` and `overdueAutoCancelDays`), or select by row kind: `isPaused(order) ? AUTO_CANCEL_PAUSED_DAYS : OVERDUE_AUTO_CANCEL_DAYS`. Do the same in `get_work_order_resume`.
- **Regression scenario (positive):** an overdue row reports the overdue horizon and a paused row reports the pause horizon when the constants differ.
- **Regression scenario (negative):** while both constants are 21 the payload is numerically unchanged.

## Enhancement pass summary
- **Verdict:** Partially functional -> Partially functional (unchanged).
- **Confirmed:** F13-1 (fix improved), F13-2, F13-3, F13-5.
- **Corrected:** F13-4 (Low; lifetime budget is explicitly documented, so it is a design limitation, not a doc/code mismatch).
- **Invalidated:** none.
- **New:** NEW-01 (Low).
- **Runtime:** not re-probed (seed 42, current ruleset, standard diversified farm, 365 days).
