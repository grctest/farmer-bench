# Stage 5 — Rebinding

Re-running the same phase after a purchase must expand slots from the new state, not from a session-start snapshot.

## Intent (docs)

Suspected seam: "capacity resources may be computed from `DEFAULT_CAPACITY_RESOURCES` frozen at session creation."

## Source-verified rebuttal

- `runner/dispatcher.ts#createSession:366-390` receives a `capacityResources` base (default `DEFAULT_CAPACITY_RESOURCES`) and stores it at `:425`. It is **not** the derived result: the `phaseCapacity` call at `:387-389` computes from `capacityResourcesForState(sessionRun.state, capacityResources)` but discards the value.
- `engine/scheduler/index.ts#runScheduler:620-624` recomputes `effectiveResources = capacityResourcesForState(state, resources, equipment)` at the start of **every** scheduler tick from the current `state`.
- `tools/registry/scheduler.ts#get_action_capacity:183-188` and `engine/observe-views.ts:3080` perform the same recomputation on each read, so a purchase in phase N is visible to both dispatch and observation in phase N+1 (and to a later tool call in the same phase).
- `DEFAULT_CAPACITY_RESOURCES` (`capacity.ts:66-70`) is used only as the default `base` argument, i.e. a fallback/floor input, not a cached snapshot.

## Verdict

**The suspected seam does not exist in current source.** Rebinding is live. The residual caveats are the base floors/overrides in F1–F3, which are configuration issues rather than staleness.
