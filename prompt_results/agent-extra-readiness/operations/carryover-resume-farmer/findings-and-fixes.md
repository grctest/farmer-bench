# Findings and fixes

Ranked by severity. All findings are source-verified; no runtime probe was run.

## Summary
- Critical: 0
- High: 0
- Medium: 1
- Low: 5

---

## FB-07-01 — Generic cancel bypasses the resume decision's parity and sunk-cost booking
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/scheduler.ts#cancel_work_order` (`:487-529`); contrast `src/farmbench/engine/scheduler/carry-over.ts#applyResumeCancel` (`:759-805`)
- **Why:** `cancel_work_order` calls `cancelWorkOrder` directly on a paused order. It skips `autoResumeDecision`, the `WEATHER_WINDOW_CLOSED` parity notice, and the `losses`/`cash` sunk-cost posting that `applyResumeCancel` performs. The resume gates can therefore be bypassed by cancelling instead of resuming.
- **Exact fix:** If parity is intended, route paused-order cancels through `applyResumeCancel` (or a shared helper) so the reason and sunk cost are booked consistently; if an agent override is intended, document it and keep the transplant restoration. Add a test that cancelling a paused order matches the Night cancel's ledger outcome.
- **Regression scenario (positive):** cancelling a paused order with committed cost books the same sunk cost as the Night auto-cancel.
- **Regression scenario (negative):** cancelling a never-worked proposed order posts nothing.
- Re-verified: the tool still calls `cancelWorkOrder(order, reason)` directly (`tools/registry/scheduler.ts:517`) and only restores transplant batches (`:518-521`); `applyResumeCancel` still posts the sunk cost (`carry-over.ts:771-783`) (source-verified). Fix assessment: valid; `applyResumeCancel` already performs the transplant restoration (`carry-over.ts:767-770`), so routing through it loses nothing.

## FB-07-02 — Overdue auto-cancel fires at 22 days, not 21
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/carry-over.ts#overdueCancelDue` (`:539-548`)
- **Why:** `overdueDays(...) > OVERDUE_AUTO_CANCEL_DAYS` is strict, while the doc says the order cancels at 21 days and the paused cap uses `>=`. At exactly 21 days it is held and bumped one more night.
- **Exact fix:** Use `>=` to match the documented horizon and the paused-order comparator, or update the doc/comment to say "more than 21".
- **Regression scenario (positive):** an order exactly 21 days overdue cancels on that Night.
- **Regression scenario (negative):** an order 20 days overdue is not cancelled.
- Re-verified: `overdueCancelDue` still uses strict `>` (`carry-over.ts:544-547`); `OVERDUE_AUTO_CANCEL_DAYS = 21` (`:114`); the paused cap uses `>=` (`scheduler/index.ts:2150-2151`) (source-verified).

## FB-07-03 — Night stale-cancel duplicates the "single" cap comparator
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/index.ts:2150-2151`; `src/farmbench/engine/scheduler/carry-over.ts#isPastAutoCancelThreshold` (`:105-107`); `lat.md/scheduler.md:69`
- **Why:** The doc claims `isPastAutoCancelThreshold` is shared by the Night stale-cancel path and `autoResumeDecision`. The Night path inlines `pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS`, so the two can drift independently.
- **Exact fix:** Replace the inline comparison with `isPastAutoCancelThreshold(pausedDays(...))`.
- **Regression scenario (positive):** changing the threshold constant changes both paths together.
- **Regression scenario (negative):** a 20-day pause is retained by both paths.
- Re-verified: the Night path still inlines the comparison (`scheduler/index.ts:2147-2152`); `automation.ts:559` is a third caller that already uses the helper (source-verified).

## FB-07-04 — `MACHINE_HOLD_DAYS` boundary is one day late
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/carry-over.ts#isStale` (`:396-405`)
- **Why:** `pausedDays > MACHINE_HOLD_DAYS` means the machine is released on day 6, while `CarryoverObservation` reports `machineHoldRemainingDays = 0` on day 5. The doc says the hold is 5 days.
- **Exact fix:** Use `>=` or change the observation to `max(0, MACHINE_HOLD_DAYS + 1 - age)` so the readout and the release agree.
- **Regression scenario (positive):** on day 5 the machine is released and the observation shows 0 remaining.
- **Regression scenario (negative):** on day 4 the machine is retained and the observation shows 1 remaining.
- Re-verified: `isStale` still uses `>` (`carry-over.ts:404`); `machineHoldRemainingDays = max(0, MACHINE_HOLD_DAYS - age)` (`observe.ts:2742-2745`) (source-verified).

## FB-07-05 — A pause without `pausedYearIndex` never ages out
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/carry-over.ts#pausedDays` (`:376-393`)
- **Why:** When `pausedYearIndex` is null, `pausedDays` returns 0, so the auto-cancel and machine-hold checks never fire for such an order. `pauseWorkOrder` always sets it (`work-orders.ts:801`), so this only bites legacy/restored state that lacks the field.
- **Exact fix:** Fall back to `order.pausedDay` with a same-year assumption when `pausedYearIndex` is null, or migrate missing year indices on load.
- **Regression scenario (positive):** a restored order with `pausedDay` but no `pausedYearIndex` still ages and cancels.
- **Regression scenario (negative):** a freshly paused order behaves identically.
- Re-verified: the null guard is still `carry-over.ts:384`; `pauseWorkOrder` still stamps both fields (`work-orders.ts:794-802`) (source-verified).

## New findings (enhancement pass)

## NEW-01 — Night stale-cancel pre-empts the resume decision's sunk-cost cancel
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/index.ts` (`:2147-2162` vs `:2272-2294`); `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` (`:660-670`), `#applyResumeCancel` (`:759-805`)
- **Why:** At Night the stale-pause pass cancels every order at `pausedDays >= AUTO_CANCEL_PAUSED_DAYS` with a plain `cancelWorkOrder` and no ledger posting (`scheduler/index.ts:2152-2161`). The resume plan runs afterwards on the remaining orders (`:2272-2294`), so `autoResumeDecision`'s own cap branch - which returns `action: 'cancel'` with `sunkCostCents` (`carry-over.ts:660-670`), booked by `applyResumeDecisionPlan` through `applyResumeCancel` (`scheduler/index.ts:2021-2029`) - can never fire for a paused order at Night. The same 21-day cap therefore produces different ledger outcomes depending on whether the agent's `activate_work_order`/`resume_work_order` call or the Night pass reaches the order first.
- **Exact fix:** Let one owner decide the cap cancel: route the Night stale-pause cancel through `autoResumeDecision` + `applyResumeCancel` (or call `applyResumeCancel` with the computed sunk cost) and keep the `STALE_PAUSED_ORDER` notice.
- **Regression scenario (positive):** an order at exactly 21 paused days is cancelled once, with the same sunk-cost posting whether the agent's resume call or the Night pass triggers it.
- **Regression scenario (negative):** an order paused 20 days is not cancelled and no ledger entry is posted.

## Enhancement pass summary

| Finding | Disposition | Evidence |
|---|---|---|
| FB-07-01 | Confirmed | `tools/registry/scheduler.ts:517-521` vs `carry-over.ts:759-805` (source-verified) |
| FB-07-02 | Confirmed | `carry-over.ts:544-547` (source-verified) |
| FB-07-03 | Confirmed | `scheduler/index.ts:2147-2152` (source-verified) |
| FB-07-04 | Confirmed | `carry-over.ts:404`; `observe.ts:2742-2745` (source-verified) |
| FB-07-05 | Confirmed | `carry-over.ts:384`; `work-orders.ts:794-802` (source-verified) |
| NEW-01 | New (Low) | `scheduler/index.ts:2147-2162,2021-2029,2272-2294`; `carry-over.ts:660-670` (source-verified) |

Counts: 5 confirmed / 0 corrected / 0 invalidated / 1 new. All claims are source-verified;
runtime was not re-probed (no dispatcher probe authorized).
