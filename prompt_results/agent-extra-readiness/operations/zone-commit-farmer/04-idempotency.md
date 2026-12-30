# 04 Idempotency

## Scope

Is a repeated completion of the same zone a no-op?

## Implementation

`src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` checks
`order.committedZones?.includes(zoneId) === true` *before* any state mutation
and returns `{state, order, committed: false, event: null}`. It returns the
identical `state` and `order` references.

`src/farmbench/engine/scheduler/work-orders.ts#commitZone` repeats the same
guard and returns the identical order reference when the zone is already
committed. The scheduler also re-derives newly completed zones from
`newlyCompletedZones(prev, next)`, so a normal re-tick never re-enters the
commit branch for an already-committed zone (`newlyCompletedZones` only yields
zones that were incomplete in the previous snapshot).

## Retry path

The public tool surface does not expose a direct commit/retry call; commits
are performed inside `runScheduler`. A retry is therefore either:

- a repeated scheduler pass (blocked by `newlyCompletedZones`), or
- an engine-level repeat of `applyZoneCompletion` on the committed order.

## Probe evidence

`probes/probe-zone-commit-engine.seed1.ts`:

```
first commit: committed: true, event: ZONE_COMPLETE, committedZones ["Z-01"]
replay:       committed: false, event: null,
              stateSameReference: true, orderSameReference: true,
              commitZoneReturnsSameReference: true
```

`probes/probe-zone-commit-live.seed1.ts` (after the order completed):

```
retryAfterCompletion: { committed: false, event: null,
  stateSameReference: true, orderSameReference: true }
```

`tests/unit/engine/work-orders-zones.test.ts` also asserts the replay is a
no-op with identical state.

## Result

**Works.** A repeated completion of the same zone cannot double-apply a zone
factor; the retry returns the identical state/order and emits no event.
