# 59 Findings and fixes

Proposals only; regressions proposed, not run.

## C59-1 High (CT-01, still open) — no single shared trafficability gate
Evidence: booking blocks only spray/harvest (`field-work.ts:166-198`); `plant_field` has none (:281-342); scheduler pauses on persisted `field.trafficable` at 4 sites; machinery-system pauses separately on frozen. Same intent, four implementations — a new operation can silently skip all of them.
Fix: one `trafficabilityGateFor(state,field,operation,{override})` in `engine/soil.ts` (or work-windows) returning the persisted/cached verdict, called by `closedWindowBlock`, `createPlantingWorkOrder`, `createOperationWorkOrder`, and scheduler dispatch; delete per-site checks.
+/−: (+) frozen field → plant/spray/harvest/till all refuse/pause with same code+enabling. (−) trafficable field → all four book normally.

## C59-2 Medium (CT-02 portion) — `trafficOverride:true` needs no prerequisite; tile design is caller-sized at fixed price
Evidence: override = boolean (`scheduler/index.ts:612-616`); only priced afterwards (`machinery.ts:214,236`). Tile: coefficient ≤50 mm/d + `wetSpotFraction` caller-set, price fixed 95,000¢/ac (`field-work.ts:1299-1338`).
Fix: require an accountable prerequisite for override (e.g. operator with machinery certification or a state-issued variance record, else `OVERRIDE_NOT_AUTHORISED`); price tile by design: `installCostCentsPerAcre` scaled by coefficient/spacing from `TILE_DESIGN_BOUNDS` tiers, and derive `wetSpotFraction` from soil/zone truth when omitted.
+/−: (+) authorised override on saturated field → books, wear ×2.5×1.5 posted once. (−) unauthorised override → refusal, no order; 50 mm/d tile quote > 12 mm/d quote.

## C59-3 Medium — work-window reads default trafficable=true; spray verdict ignores it
Evidence: `assessWorkWindow` `sprayTrafficable ?? true` (`work-windows.ts:200`); reads pass only positional (`tools/registry/work-windows.ts:48`, `observe-views.ts:1790`); booking passes options (`field-work.ts:175`).
Fix: make `trafficable` positional also set `sprayTrafficable` when options omit it; require `fieldId` for field-scoped reads (or label `trafficabilityAssumed:true` in the read).
+/−: (+) untrafficable field read → spray closed `TRAFFICABILITY`. (−) no fieldId → explicit assumed-trafficable flag, not silent open.

## C59-4 Medium — compaction docs say advisory-only; completions persist it
Evidence: comment `soil-grading.ts:126-132` ("never a settlement input") vs `crop-completion.ts:1165-1197` and `crop-operations.ts:1809` writing `field.compaction += uplift(+0.15 wet)` feeding `compactionYieldFactor`.
Fix: correct the comment to the implemented contract (uplift persists via completion; per-tick projections in observe remain advisory), or stop persisting uplift if advisory was intended. Pick one and pin with a test.
+/−: (+) wet heavy plant → persisted compaction rises by uplift (+0.15), yield factor drops. (−) lane-confined pass → half uplift, order-independent.

## C59-5 Low — `install_tile` frozen threshold (≤0 °C) differs from trafficability (<2 °C)
Evidence: `field-work.ts:1292` vs `soil.ts:465`.
Fix: share one frozen predicate (`soilTrafficabilityReason === 'frozen'`).
+/−: (+) 1 °C field → both refuse with same code. (−) 5 °C → install allowed if cash covers.

## C59-6 Low — `manage_water_ops` block/unblock is free and instant
Evidence: `water-operations.ts:271-309` (no charge); blocked outlet only throttles coefficient ×0.25.
Fix: none required for correctness; disclose `effectiveDrainageCoefficientMmPerDay` in block/unblock response so the agent sees the throttle it just bought. (+/− proposed: block → response shows coefficient quartered; unblock restores.)
