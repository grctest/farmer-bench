# Stage 1 — Orientation (v4)

## Intended behavior

`lat.md/crops.md#Greenhouse climate and IPM` and `prompts/07-greenhouse-specialty-crop-farmer.md` §3.1 require `get_protected_structure_status`, `manage_greenhouse status`, `get_field_status`, climate history and observation/alerts that reach a protected-field agent.

## Current state

**Works (source-verified, runtime not re-probed).** `src/farmbench/tools/registry/crop-animal-expansion.ts` registers `get_protected_structure_status`; `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` exposes `status`; `src/farmbench/engine/observe.ts#buildObservation:1110` now publishes structured `protected`, `postharvest` and `transplants` views (`:999-1007`, `:1292-1294`) — **G11 FIXED**. Protected levers (`protected_structure`/`greenhouse`/`postharvest_line`) are in `src/farmbench/engine/profit-opportunities.ts` and green house alerts are in `allAlerts`. `src/farmbench/providers/prompt.ts#visibleToolNames` promotes the eight protected tools into the visible text slice (G15 fixed).

**Broken/missing.** G16 (Low, still-open): `lat.md/crops.md#Greenhouse climate and IPM` still describes the pre-fix owner-only night bug, and `lat.md/crop-operations.md:51` still says "`processHarvestLot` still leaves a zero-quantity graded lot that no sale tool accepts" — false since G2. `lat.md/validity-evidence.md` has been corrected to record seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks, so only those two passages remain stale.

## Fix

Parent-agent edit to `lat.md/crops.md` and `lat.md/crop-operations.md:51` to cite `runNightDomainPasses` and the minted graded lot. Out of write scope here.

## Verdict

Protected orientation is complete with structured views; only documentation prose drifts.
