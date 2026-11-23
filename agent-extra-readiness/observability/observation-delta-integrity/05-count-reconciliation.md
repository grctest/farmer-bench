# Stage 5 — Count reconciliation

## Question

Do `noticeCountDelta` and `workOrderCountDelta` match the added/removed ids in `changes.notices` and `changes.workOrders`?

## Intended contract (docs)

`lat.md/tools.md#Observations` states that notice volume is capped and terminal work orders are filtered. The audit lens requires the emitted count deltas to reconcile to the visible change sets so a suppressed or invented change can never drive an action.

## What works

Happy path (`delta-reconcile.ts`, seed 1, day 1 morning):

| Count | Before → After | Delta | `changes` set | Reconciles |
|---|---|---|---|---|
| Notices | `0 → 1` | `noticeCountDelta: 1` | `notices.added: ['NOTICE-INC-0-1-816000']`, `removedIds: []` | yes |
| Work orders | `0 → 1` | `workOrderCountDelta: 1` | `workOrders.added: ['WO-001']`, `removedIds: []` | yes |

Both count deltas are computed from the same `count` fields the observation publishes (`src/farmbench/engine/observe.ts#observationDelta:1447-1454`), and `changes` comes from `recordChanges`/`optionalChanges` (lines 2133-2162). Work-order counts are self-consistent because both `workOrderCount` and `changes.workOrders` derive from the same filtered list (lines 166-170, 858-859, 1230).

## What is broken or missing for an AI agent

- **Cap/count asymmetry produces a phantom removal.** `seam-defects.ts` built a seed-1 state with 150 notices, then added one: `noticeCountDelta:1`, but `changes.notices.added:['N-0150']` **and** `changes.notices.removedIds:['N-0050']`. `N-0050` is still in `state.notices` (`removedStillInState:true`), so a naive `added − removed = 0` reconciliation disagrees with the count delta of `1`. The cause: `noticeCount` uses full `state.notices.length` (line 1231) while `notices` uses `slice(-100)` (lines 1006-1021).
- **This is reachable in normal play.** The 365-day seed-1 probe recorded `noticeCount:113` with 100 observed notices at tick 365 (day 92), and `noticeCount:205` with 100 observed at tick 730 (day 183). Every new notice after the cap shifts the 100-item window and emits a bogus `removedId`.
- A work order completing is filtered from the view and appears as a `removedId` with `workOrderCountDelta:-1`; this is a view removal, not a farm deletion, and the delta has no field to say so.

## Fix

1. Compute `noticeCountDelta` from the same visible slice that feeds `changes.notices` (e.g. `added.length − removedIds.length`), and add explicit `noticeCountTotal`/`noticeViewWindow` metadata for the full state.
2. Rename `changes.notices.removedIds` to `droppedFromViewIds` (or add a `reason:'cap'|'removed'` qualifier) so agents do not infer a farm-state deletion.
3. Apply the same "view vs state" annotation to `changes.workOrders.removedIds` for terminal-status filtering.
4. Add a regression test with >100 notices asserting count/change reconciliation.

## Evidence citations

`src/farmbench/engine/observe.ts#observationDelta:1426,1452-1454`, `#buildObservation:1006-1021,1230-1232`, `#recordChanges:2141-2162`, `#MAX_OBSERVED_NOTICES:41-42`; `lat.md/tools.md#Observations`; seed-1 probes `delta-reconcile.ts` (`reconciliation`), `seam-defects.ts` (`A`), `season.ts` (`maxNoticesInState`, samples).
