# Stage 1 — Orientation (v4)

## Intended behavior

`lat.md/livestock.md#Livestock`, `lat.md/livestock-systems.md` and `prompts/02-cow-farmer.md` §3.1 require `get_herd_status`, `get_herd_health_status`, `get_advanced_reproduction_status`, `get_profit_levers` and forage status to expose calving dates, lactation stage and care-due reasons, with alerts reaching the agent.

## Current state

**Works.** `src/farmbench/tools/registry/foundation.ts#herdStatus:142-215` publishes `lactationDay`, `breeding`, `gestationDays` and `calvingDate`. `src/farmbench/engine/observe.ts` publishes tank-dump, dry-off, calving, attrition-risk and scheduled-parturition alerts (F10, fixed core). `src/farmbench/engine/profit-opportunities.ts` carries dairy / livestock_processing / bootstrap_herd / herd / health levers and `observe.ts` ranks them livestock-first when a herd is active (F11/N1 fixed). `LIVESTOCK_ONLY_TOOLS` gating in `src/farmbench/tools/registry.ts` hides mutation tools until a herd exists (F8 fixed, `src/farmbench/tools/registry/delegation.ts` not involved).

**Broken/missing.** L4 (Low, still-open): a bare `get_herd_health_status` defaults to the first herd, but targeting a specific herd still needs an explicit `herdId` that is not obvious from the advertised description. F10 residual: no dedicated feed-reserve or housing-capacity alert — `feedReserveKg` appears only in the herd-status payload. N5 is now FIXED with residual: `kind` is exposed in `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS:223` (only `task` and the `lot_id -> inventoryLotId` alias remain).

## Fix

Advertise `herdId`, `kind`/`task` in the relevant descriptions/schemas; add `feedReserveAlerts`/`housingAlerts` to `allAlerts` using `reserveCoverageDays` and `checkHousingCapacity`.

## Verdict

Cattle orientation is rich and truthful; the residuals are discoverability and two missing alert families.
