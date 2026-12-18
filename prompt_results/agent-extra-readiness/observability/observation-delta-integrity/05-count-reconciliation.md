# Stage 5 - Count reconciliation

**Question:** does `noticeCountDelta`/`workOrderCountDelta` match the
added/removed ids in `changes`?

## Contract (what the docs promise)

- `lat.md/tools.md#Observations`: notice volume is "capped by one bounded,
  actionable-first slice ... `noticeCount` and `noticesDropped` are computed from
  the same merged list, so the published notice ids are fully sorted and the cap
  is never exceeded."
- `lat.md/runner-internals.md#Observation and result caching`: the session keeps
  "the last projected view ... so `mode:'delta'` returns only changes".
- The prompt requires that an agent can reconcile every count against the
  `changes` sets and that a suppressed or phantom change can never drive an
  action.

## Implementation

`src/farmbench/engine/observe-views.ts` builds the notice view:

- `allNotices = mergeNoticesById(state.notices + coldExposureNotices)`
  (5184-5199);
- `notices` = actionable-first slice, at most `MAX_OBSERVED_NOTICES = 100`
  (30, 5200-5233);
- `noticesDropped = allNotices.length - notices.length` (5234);
- `noticeCount: allNotices.length` (6036-6037).

`src/farmbench/engine/observe.ts#observationDelta` then computes
(4760-4769):

```
noticesDroppedDelta = (current.noticesDropped ?? 0) - (previous.noticesDropped ?? 0)
noticeCountDelta    = added - removed + noticesDroppedDelta
```

where `added`/`removed` are from `optionalChanges('notices', previous.notices, current.notices)`
(`src/farmbench/engine/observe-alerts.ts#optionalChanges`, 2826-2855).

Work orders are simpler: `workOrderCount = workOrders.length` over the
non-terminal list (observe-views.ts 4820-4821, observe.ts 4381), and
`changes.workOrders` diffs that same list, so
`workOrderCountDelta === added - removed` exactly (changed records do not affect
the count).

## What works

- **Work orders reconcile.** `added - removed` always equals
  `workOrderCountDelta`, because both derive from the identical filtered array.
- **The notice count arithmetic is internally consistent with the full total.**
  Since `full = visible + dropped`, `Δfull = Δvisible + Δdropped`, and
  `Δvisible = added - removed` when ids are unique. So `noticeCountDelta` does
  equal the change in `noticeCount`.
- Duplicate notice ids are merged once (`mergeNoticesById`, observe-alerts.ts
  4707-4715), so the count is over unique ids, matching the changes diff.

## What is broken or missing

1. **`noticeCountDelta` does not match the added/removed ids.** It only matches
   after adding the third term. A consumer that checks
   `noticeCountDelta === added - removed` gets a false alarm (or a false pass)
   depending on cap rotation. The existing tests encode the workaround instead of
   requiring the identity:
   `tests/unit/engine/wave5-alert-fan-in-notice-delta.test.ts` (53-115) asserts
   `noticeCountDelta === added - removed + noticesDroppedDelta`.
2. **`changes.notices.removedIds` mixes real removals with cap evictions.**
   Real removals do exist - e.g. complaint mitigation removes the complaint
   notice (`src/farmbench/tools/registry/community.ts`, 1863-1884) - but most
   notices are appended and never removed (`grep` over `src/farmbench/engine`
   shows mostly `[...state.notices, ...]` appends). Once the farm holds more
   than 100 merged notices (the cap the existing tests exercise with 100/101/120
   notice fixtures), every new notice pushes an older one out of the view, and
   that older notice is reported in `removedIds` even though it still exists in
   state. The delta gives no way to tell a consumed notice from an evicted one.
   An agent that reads `removedIds` as "the notice was resolved/deleted" is
   wrong whenever the cap rotates.
3. **Evicted notices can reappear as `added`.** Because the eviction is a view
   rotation, a notice that fell out can re-enter the top-100 when the priority mix
   changes (e.g., an actionable notice is resolved or a pond notice arrives). The
   delta then reports it as newly added, although the agent has seen it before.
   This is a phantom addition.
4. **The `changes.notices` diff is against the capped slice, not the full set.**
   A real new notice can be added while `changes.notices` shows nothing (when it
   is dropped immediately). `noticeCountDelta` then still reports +1, with no id
   to act on - a count without a target. Conversely a dropped notice can rotate
   out with an id in `removedIds` but no change in the full count.
5. **Observability transforms break the identity the arithmetic assumes.**
   `src/farmbench/runner/observability.ts#applyObservability`:
   - `delayed` filters current-day notices out of `notices` but leaves
     `noticeCount` and `noticesDropped` untouched (213-240);
   - `missing` filters notices and recomputes `noticeCount = notices.length`
     but leaves `noticesDropped` stale (242-265).
   Under `delayed` a new notice can raise `noticeCount` with no `changes.notices`
   entry, and later become visible and be reported as `added` although the count
   did not move. Under `missing` a rotation can move `noticesDroppedDelta` while
   `noticeCount` was recomputed from the filtered list, so `noticeCountDelta`
   double-counts the drop. Both levels are live under `hard`/`stress`
   difficulty (`lat.md/runner-scripts.md#Difficulty, conduct, and stewardship`)
   and under explicit run config.
6. **No count deltas for the other changed families.** `changes` reports
   `alerts`, `deadlines`, `fields` and `herds` but the delta publishes no
   corresponding count deltas, so an agent cannot cross-check those sets.

Worked example (arithmetic, not a probe): with a saturated 100-notice view, one
new notice gives `added = 1`, `removedIds = 1` (the evicted survivor),
`noticesDroppedDelta = +1`, so `noticeCountDelta = 1`. An agent reconciling
against `added - removed` sees 0 and concludes nothing changed, while the count
says +1 and the removed id looks resolved.

## Fixes

- Diff notices over the **full** merged set, and publish the visible slice
  separately: `changes.notices = { added, changed, removedIds }` over
  `allNotices`, plus `noticesEvictedIds` for cap rotation.
- Or keep the slice diff but rename to `visibleAdded`/`visibleRemovedIds` and add
  `noticeTotalDelta` (the true count) and `noticesDroppedDelta`; document the
  identity `noticeTotalDelta = visibleAdded - visibleRemoved + droppedDelta` in
  the `ObservationDelta` type.
- Include the dropped notice ids (or a bounded sample plus count) so a count
  delta always has a target.
- Recompute `noticeCount` and `noticesDropped` together after any observability
  transform, or run the delta on the untransformed observation and apply
  observability only to the displayed values.
- Add count deltas for alerts/deadlines/fields/herds, or state they are not
  reported.

## Evidence

Source-verified: `src/farmbench/engine/observe-views.ts` (`MAX_OBSERVED_NOTICES`,
notice slice, tail return), `src/farmbench/engine/observe.ts#observationDelta`,
`src/farmbench/engine/observe-alerts.ts#optionalChanges`,
`src/farmbench/runner/observability.ts#applyObservability`,
`src/farmbench/tools/registry/community.ts` (a real notice-removal writer).
Test-pinned: `tests/unit/engine/wave5-alert-fan-in-notice-delta.test.ts` (53-115),
`tests/unit/engine/wave4-observation-fixes.test.ts` (179-225).
Runtime-probed: none.
