# Findings and fixes

Severity-ranked. Every finding cites a file/symbol pair with its live-caller chain. Runtime probes were not run in this batch (see [verification.md](verification.md)).

## Summary

| ID | Severity | Finding |
| --- | --- | --- |
| F5 | Medium | Repair-downtime auto-resume bypasses `autoResumeDecision` gates |
| F1 | Low | Night TTL path re-implements the shared comparator |
| F2 | Low | Overdue cancel uses strict `>` at the documented 21-day horizon |
| F3 | Low | `autoCancelDays` observation always reports the pause TTL |
| F4 | Low | `absoluteDueDay` treats a missing due year as year 0 |
| F6 | Low | A paused order with `pausedDay === null` never expires |

Counts: Critical 0, High 0, Medium 1, Low 5.

---

## F5 - Repair auto-resume skips the bounded resume rules (Medium)

**Evidence.** `completeReadyRepairs` in `src/farmbench/engine/machinery-system.ts:1066-1140` resumes persisted repair orders directly with `resumeWorkOrder(order, order.operatorId, clock.ticks)` (`:1119`). It checks status `paused_operator`, machine/operator presence, `operatorCanResumeRepair` (`:1055-1065`) and field trafficability, but never calls `autoResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts:665-774`), so it skips the agronomic-window cancel (`:723-730`), the smoke/lightning/wind work-window hold (`:696-722`), the `resumeConditions` gates (`:749-765`) and the pause-TTL cap (`:685-695`). The repair tool records only orders it paused (`src/farmbench/tools/registry/machinery-repair.ts:300-315`, `:382-384`).

**Impact.** A repair completing during a closed window or a smoke/lightning restriction reactivates an operator-paused order, and a resumed-then-re-paused order gets a fresh `pausedDay` (`work-orders.ts:799-822`), resetting its TTL clock. The documented "operator pauses are never resumed automatically" rule is intentionally relaxed for repairs (`lat.md/scheduler.md#Crew capacity caveat`), but the gate/window checks are not.

**Fix.** Route the resume through `autoResumeDecision(order, { ...resumeContextFor(...), allowOperatorResume: true })` and apply hold/cancel like the Night plan; keep the repair-specific operator usability check in front of it.

## F1 - Night TTL path does not use the shared comparator (Low)

**Evidence.** `src/farmbench/engine/scheduler/index.ts:2284-2285` compares `pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS` inline, while `isPastAutoCancelThreshold` (`carry-over.ts:105-107`) is documented as "the single auto-cancel threshold comparator" shared by the Night path and `autoResumeDecision` (`lat.md/scheduler.md#Carry-over and resume`). `autoResumeDecision` does use the helper (`:686`).

**Impact.** Numerically identical today; a future boundary change could make the mutate and read paths disagree by a day - exactly what the helper was created to prevent.

**Fix.** Call `isPastAutoCancelThreshold(pausedDays(...))` at `index.ts:2284`.

## F2 - Overdue cancel boundary is off by one day (Low)

**Evidence.** `overdueCancelDue` uses `overdueDays(...) > OVERDUE_AUTO_CANCEL_DAYS` (`carry-over.ts:564-573`), while the constant's comment says "an order this many days past its due day is auto-cancelled" (`:110-113`) and `lat.md/scheduler.md#Carry-over and resume` says overdue orders "cancel at `OVERDUE_AUTO_CANCEL_DAYS` days". The paused TTL uses `>=` at the same 21-day value.

**Impact.** An order exactly 21 days overdue survives one more Night and is cancelled at 22.

**Fix.** Use `>=`, or document the intentional strict comparison.

## F3 - Observation mislabels the overdue horizon (Low)

**Evidence.** `carryoverObservation` sets `autoCancelDays: AUTO_CANCEL_PAUSED_DAYS` for every row (`observe.ts:3154`), including rows included only because `overdueDays > 0` (`:3134-3140`). The overdue horizon is `OVERDUE_AUTO_CANCEL_DAYS` (`carry-over.ts:114`).

**Impact.** Both constants are 21 today, so the readout is accidentally right; if either cap changes, the agent-facing countdown becomes wrong.

**Fix.** Publish `pausedAutoCancelDays` and `overdueAutoCancelDays` separately.

## F4 - Missing due year is read as year 0 (Low)

**Evidence.** `absoluteDueDay` returns `absoluteRunDay(order.dueYearIndex ?? 0, order.dueDay)` (`work-orders.ts:1571-1574`), so before the Night pass anchors `dueYearIndex` (`index.ts:2306-2317`) a dated order in year > 0 is evaluated as due in year 0. The anchor itself uses the same helper, so it fires only once the year-0 interpretation is already past.

**Impact.** In multi-year runs the observation can report a huge `overdueDays` and the first Night can anchor or cancel an order that was not actually overdue. In the first season (year 0) the fallback is correct.

**Fix.** Treat a missing due year as "unknown" and anchor at creation from the order's own year, or default to the current year consistently in both read and anchor paths.

## F6 - Paused order without a stamp never expires (Low)

**Evidence.** `pausedDays` returns 0 when `pausedDay == null` (`carry-over.ts:386`) and the Night TTL guard requires `pausedDay !== null` (`index.ts:2283`). `pauseWorkOrder` always stamps both (`work-orders.ts:818-820`), so only restored/legacy orders are affected.

**Impact.** Such an order can stay paused forever and block a machine/operator slot.

**Fix.** At restore, backfill `pausedDay`/`pausedYearIndex` from the persisted clock, or have the Night path treat a null stamp as day 0 of the current year.
