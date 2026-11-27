# Dead-end check

No owned-machine operation was found to be unreachable solely because the farm owns no machines, but several services are deliberately two-step and the capacity dashboard hides the alternate path.

- **S** `hire_contractor` immediate path executes `combine_harvest`, `spraying`, `till`, `baling`, `hauling`, `trucking` through shared handlers (`machinery.ts:2521–2533`); `plant`/`drill` immediate calls are rejected with `enablingTool:'plant_field'` (`:2066`) and a future booking can be consumed by `plant_field({contractorBookingId})` (`registry-work-order-planting.ts:119`). `spraying` immediate needs `productId` plus positive `rateLPerAcre` (description at `:2010`); `bookOnly` spraying writes no crop effect until `spray_field`.
- **S** `get_action_capacity` and `runScheduler` still require owned machines to expose binding slots (`scheduler/capacity.ts#capacityResourcesForState`); a zero-machine farm reports `machines:0` there (with `DEFAULT_CAPACITY_RESOURCES.machines` floor only when no state is supplied). The earlier audit's `machines:1` floor is **STALE** for a state-derived call.
- **S** `src/farmbench/tools/tool-codes.ts:288` registers `ENABLING_TOOL_REQUIRED`, so the enabling-tool rejection no longer degenerates into `HARNESS_ERROR` (**STALE** finding CG-2 from the earlier set).
- **R** bookings for `combine_harvest` succeeded on the canonical opening farm (which *does* own 10 machines); a true zero-machine probe was not run in this audit, so zero-machine reachability of `plant_field`/`spray_field` is source-verified only (via the contractor-booking seam), not runtime-probed. This is labelled explicitly rather than claimed as measured.

Verdict: no evidence of an unworkable dead end in code; the observed gaps are observability (CG-1) and window accounting (CG-3). Per scope guardrail, no machinery was bought.
