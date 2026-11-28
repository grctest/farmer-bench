# Stage 6 — Same-tick dependency

**Status: BROKEN.** No code path gives the scheduler the freshly produced value.
*Evidence: source-verified.*

Constructed case: field soil crosses from untrafficable to trafficable during agronomy's
pass in tick T (`agronomy.ts:956-970,1058`). Scheduler already ran earlier in that tick
and consulted `field.trafficable` (`scheduler/index.ts:827`) while it was still false, so
the order is paused. `resumeWeatherPausedOrders` re-checks the same raw flag through
`observedConditionsForOrder` (`index.ts:1454,1536`) and also sees `V[T-1]`, so it cannot
self-heal in T. *source-verified.*

Fix: export a pure `trafficabilityForField(state, field, clock, seed)` from
`agronomy.ts` (factor lines 956-970) and call it from all four scheduler gate sites with
`completedClock`. This preserves slot order and golden hashes and makes the consumer
fresh. Do not reorder slots without regenerating `docs/reference/*` hashes.
