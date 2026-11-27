# Stage 1 — Orientation

The agent should see current capacity resources, dispatch slots and idle capacity before investing.

## Intent (docs)

`lat.md/scheduler.md#Capacity` says capacity resources are computed and bound to dispatch slots each phase.

## Source-verified

- `get_action_capacity` is registered at `src/farmbench/tools/registry/scheduler.ts:176-188`; it recomputes `capacityResourcesForState(state, context?.capacityResources ?? DEFAULT_CAPACITY_RESOURCES, context?.catalog?.equipment)` and `phaseCapacity(state.clock, resources)` on every call, then subtracts reserve/bound machines so idle capacity is visible (`:189-210`).
- `src/farmbench/engine/observe.ts#buildObservation` publishes a `capacity` view (`observe.ts:2442`) built in `engine/observe-views.ts#...:3080` from `capacityResourcesForState(state)` plus `phaseCapacity` (`:1341`), so the provider prompt also carries live capacity.
- `dispatcher.ts#createSession:387-390` computes `phaseCapacity` once at session creation, but only as a validation call; the result is discarded and the session stores the *base* resources (`:425`), which are recomputed against live state on each tick (F5).

## Verdict

**Works.** Both the explicit tool and the ambient observation show live, recomputed capacity; no stale session snapshot is displayed.
