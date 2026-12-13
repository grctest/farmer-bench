# Stage 6 - Overdue cancel

Is `OVERDUE_AUTO_CANCEL_DAYS` honored before an overdue order cancels?

## What works

- `OVERDUE_AUTO_CANCEL_DAYS = 21` (`src/farmbench/engine/scheduler/carry-over.ts:114`), `OVERDUE_BUMP_CAP = 7` (`:123`).
- `overdueCancelDue` requires `isOverdue` and `overdueDays > OVERDUE_AUTO_CANCEL_DAYS` (`:564-573`), and `overdueDays` uses absolute run days when the year index is supplied (`:543-558`), so the horizon survives the year boundary.
- The Night pass anchors `dueYearIndex` the first time an order is seen overdue (`src/farmbench/engine/scheduler/index.ts:2310-2325`), bumps priority by one per night while `bumps < OVERDUE_BUMP_CAP`, and cancels via `cancelWorkOrder(carried, 'overdue_window_closed')` once `overdueCancelDue`, emitting an `OVERDUE_ORDER` notice each night (`:2330-2365`).
- A separate, stricter check: `resumeWindowOpen` returns false past the due day (`:579-589`), so a resume attempt after the window closes cancels immediately through `autoResumeDecision`, before the 21-day horizon. That is consistent with "the agronomic window closed", not a contradiction.

## What is broken or missing

- Boundary asymmetry: the pause cap cancels at `>= 21` (`isPastAutoCancelThreshold`, `:105-107`) while the overdue cap cancels at `> 21` (`:571`); an order paused 21 days cancels a day earlier than an order overdue 21 days. Both are documented as "past/at" in prose, so the doc does not pin the boundary.
- The overdue cancel path books no sunk cost and emits a different notice id than the resume-decision cancel (`OVERDUE_ORDER` vs `RESUME-CANCEL-...`), so the books differ by path (stage 7, `FB-07-01`/`FB-07-02`).
- `overdueDays` in the observation is computed with `order.dueYearIndex ?? yearIndex` in the carryover view (`observe.ts:3138-3139`), while `overdueDays()` anchors via `absoluteDueDay` (year 0 when unanchored). Before the Night anchors it, the observation and the engine can disagree about overdue-ness for a dated order carried into a later year. The Night anchors on the same tick it checks, so the disagreement window is one observation.

## How to fix

- Use one comparator convention (`>=`) for both caps and document it.
- Share the cancel helper (notice + optional sunk cost) between the Night pass and the resume path.
- Pass the current year index in the observation's overdue computation.

## Evidence

- `src/farmbench/engine/scheduler/carry-over.ts:105-123,543-589`; `src/farmbench/engine/scheduler/index.ts:2283-2365`; `src/farmbench/engine/observe.ts:3138-3155`.
- `lat.md/scheduler.md#Carry-over and resume`.
- Runtime: not re-probed.
