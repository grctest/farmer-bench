# Stage 5 - Count reconciliation

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Work orders: `workOrderCountDelta = current.workOrderCount - previous.workOrderCount`
  while `changes.workOrders` is `{added, changed, removedIds}` from
  `src/farmbench/engine/observe-alerts.ts#recordChanges` (observe-alerts.ts:2834-2855)
  over the same `workOrders` array the count is taken from, so
  `workOrderCountDelta === added.length - removedIds.length` holds (a `changed`
  record does not move the count).
- Fields and herds use the same record diff, so their changes are exact.
- Nothing is emitted when both the count and the record list are unchanged
  (observe.ts:4785-4789; recordChanges returns undefined at 2851-2853).

## What is broken or missing

- **Notices do not reconcile:** `noticeCountDelta` is computed from
  `noticeCount`, the merged total including the 100-cap drops
  (observe.ts:4790-4792; source of the total: observe-views.ts:6015), while
  `changes.notices` diffs only the capped, id-sorted visible list
  (observe.ts:4764; cap at observe-views.ts:5179-5213). A new notice that pushes
  an old one out of the cap yields `noticeCountDelta: +1` but one added and one
  removed id - and a notice that was already dropped can appear as "added" when
  the slice rotates. The two numbers cannot be reconciled by the caller.
- `noticesDroppedDelta` is emitted only when both sides have `noticesDropped`
  (observe.ts:4793-4802), and `noticesDropped` is omitted when zero, so a transition 0 -> N is reported but N -> 0 is not.
- There is no `alertsCount`/`deadlinesCount` delta at all, though changes exist for both.

## Fix

- Derive `noticeCountDelta` from the visible list (or add a separate
  `noticeTotalDelta`) and always emit `noticesDroppedDelta` when either side has
  a value (treat absent as 0).
