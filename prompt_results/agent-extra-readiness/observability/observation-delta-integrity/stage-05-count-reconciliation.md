# Stage 5 - Count reconciliation

Do `noticeCountDelta` / `workOrderCountDelta` match the added/removed ids in
`changes`?

## Contract

The delta must report counts that reconcile with the visible change sets, so a
suppressed change or a phantom count cannot drive an action
(`lat.md/tools.md#Observations`).

## What the source shows (verified)

**Work orders - reconciles.** `workOrderCount: workOrders.length` over the
non-terminal list (`src/farmbench/engine/observe.ts:3683`;
`src/farmbench/engine/observe-views.ts:4183-4190`), and `changes.workOrders`
is computed from the same list (`observe-alerts.ts:2611-2640`). A terminal
transition removes the order, so `workOrderCountDelta = added - removed`.

**Notices - does not reconcile.** `noticeCount = allNotices.length` (the full
merged list, `observe-views.ts:5142`) while `notices` is capped at
`MAX_OBSERVED_NOTICES = 100` (`:31,4567-4576`) and
`noticesDropped = allNotices.length - notices.length` (`:4576`).
`noticeCountDelta` is the difference of the full counts
(`observe.ts:4076-4078`) while `changes.notices` compares only the capped
arrays (`observe-alerts.ts:2619-2640`). The only bridge, `noticesDroppedDelta`
(`observe.ts:4082-4087`), is emitted only when **both** sides define
`noticesDropped` - and `noticesDropped` is omitted from the observation when it
is 0 (`observe.ts:3685`). Consequences:

- a notice added beyond the cap: `noticeCountDelta = +1` but no added id;
- a notice removed beyond the cap: `noticeCountDelta = -1` but no removed id;
- cap rotation: a non-empty `changes.notices` with `noticeCountDelta = 0`.

## Defect

- **OD-02 (Medium)** - the notice count delta is not reconcilable with the
  capped change set. Fix: always emit `noticesDropped` (including 0) and derive
  or assert `noticeCountDelta === added - removedIds + noticesDroppedDelta`.

## Verdict

**Work-order counts reconcile; notice counts do not.**
