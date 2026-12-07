# Findings and fixes

Ranked by severity. All findings are source-verified; no runtime probe was run.

## Summary
- Critical: 0
- High: 0
- Medium: 1
- Low: 4

---

## FB-07-01 — Generic cancel bypasses the resume decision's parity and sunk-cost booking
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/scheduler.ts#cancel_work_order` (`:487-529`); contrast `src/farmbench/engine/scheduler/carry-over.ts#applyResumeCancel` (`:759-805`)
- **Why:** `cancel_work_order` calls `cancelWorkOrder` directly on a paused order. It skips `autoResumeDecision`, the `WEATHER_WINDOW_CLOSED` parity notice, and the `losses`/`cash` sunk-cost posting that `applyResumeCancel` performs. The resume gates can therefore be bypassed by cancelling instead of resuming.
- **Exact fix:** If parity is intended, route paused-order cancels through `applyResumeCancel` (or a shared helper) so the reason and sunk cost are booked consistently; if an agent override is intended, document it and keep the transplant restoration. Add a test that cancelling a paused order matches the Night cancel's ledger outcome.
- **Regression scenario (positive):** cancelling a paused order with committed cost books the same sunk cost as the Night auto-cancel.
- **Regression scenario (negative):** cancelling a never-worked proposed order posts nothing.

## FB-07-02 — Overdue auto-cancel fires at 22 days, not 21
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/carry-over.ts#overdueCancelDue` (`:539-548`)
- **Why:** `overdueDays(...) > OVERDUE_AUTO_CANCEL_DAYS` is strict, while the doc says the order cancels at 21 days and the paused cap uses `>=`. At exactly 21 days it is held and bumped one more night.
- **Exact fix:** Use `>=` to match the documented horizon and the paused-order comparator, or update the doc/comment to say "more than 21".
- **Regression scenario (positive):** an order exactly 21 days overdue cancels on that Night.
- **Regression scenario (negative):** an order 20 days overdue is not cancelled.

## FB-07-03 — Night stale-cancel duplicates the "single" cap comparator
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/index.ts:2150-2151`; `src/farmbench/engine/scheduler/carry-over.ts#isPastAutoCancelThreshold` (`:105-107`); `lat.md/scheduler.md:69`
- **Why:** The doc claims `isPastAutoCancelThreshold` is shared by the Night stale-cancel path and `autoResumeDecision`. The Night path inlines `pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS`, so the two can drift independently.
- **Exact fix:** Replace the inline comparison with `isPastAutoCancelThreshold(pausedDays(...))`.
- **Regression scenario (positive):** changing the threshold constant changes both paths together.
- **Regression scenario (negative):** a 20-day pause is retained by both paths.

## FB-07-04 — `MACHINE_HOLD_DAYS` boundary is one day late
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/carry-over.ts#isStale` (`:396-405`)
- **Why:** `pausedDays > MACHINE_HOLD_DAYS` means the machine is released on day 6, while `CarryoverObservation` reports `machineHoldRemainingDays = 0` on day 5. The doc says the hold is 5 days.
- **Exact fix:** Use `>=` or change the observation to `max(0, MACHINE_HOLD_DAYS + 1 - age)` so the readout and the release agree.
- **Regression scenario (positive):** on day 5 the machine is released and the observation shows 0 remaining.
- **Regression scenario (negative):** on day 4 the machine is retained and the observation shows 1 remaining.

## FB-07-05 — A pause without `pausedYearIndex` never ages out
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/carry-over.ts#pausedDays` (`:376-393`)
- **Why:** When `pausedYearIndex` is null, `pausedDays` returns 0, so the auto-cancel and machine-hold checks never fire for such an order. `pauseWorkOrder` always sets it (`work-orders.ts:801`), so this only bites legacy/restored state that lacks the field.
- **Exact fix:** Fall back to `order.pausedDay` with a same-year assumption when `pausedYearIndex` is null, or migrate missing year indices on load.
- **Regression scenario (positive):** a restored order with `pausedDay` but no `pausedYearIndex` still ages and cancels.
- **Regression scenario (negative):** a freshly paused order behaves identically.
