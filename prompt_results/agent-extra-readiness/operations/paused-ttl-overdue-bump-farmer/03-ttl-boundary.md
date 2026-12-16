# Stage 3 — TTL boundary

Question: at `AUTO_CANCEL_PAUSED_DAYS`, does a paused order cancel at the bound and not before?

## What works

- **source-verified** `AUTO_CANCEL_PAUSED_DAYS = 21` (carry-over.ts:90) and
  `isPastAutoCancelThreshold(days) = days >= 21` (:99-101) is the documented single comparator.
- **source-verified** the Night pass cancels a paused order once
  `pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS` (`scheduler/index.ts:2354-2374`), setting status
  `cancelled` with reason `stale_paused_order` and a `STALE_PAUSED_ORDER` notice; at 20 days it does not.
- **source-verified** `autoResumeDecision` also cancels at the cap for pausable kinds
  (carry-over.ts:655-667), so a resume attempt at the cap cannot backfill coverage.

## Gaps

- The Night pass compares inline instead of calling `isPastAutoCancelThreshold`
  (`scheduler/index.ts:2360-2361`), contradicting that helper's doc ("Both the night
  stale-cancel path and `autoResumeDecision` call this helper").
- The Night pass cancels every paused kind, while `autoResumeDecision` cancels only
  `isPausableCancelKind(cancelKind)` orders; the kinds therefore differ between the two paths.

## Fix

- Call the shared comparator in the Night pass and route both paths through one
  `pausedOrderCancelDecision`.
