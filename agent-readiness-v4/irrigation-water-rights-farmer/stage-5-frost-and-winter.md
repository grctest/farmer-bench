# Stage 5 — Frost and winter (v4)

## Intended behavior

`prompts/27-irrigation-water-rights-farmer.md` §3.5 asks for frost protection armed on freeze nights, frost-tender planting gates, winterisation before the deadline and burst-pipe bills.

## Current state

**Works (source-verified, runtime not re-probed).** IW-02 is FIXED: `armFrostProtection` targets its own Night (`src/farmbench/engine/water-operations.ts:119-165`), `advanceWaterOpsNight` resolves that night and stamps `frostGuardOrdinal` + `frostGuardSurvivalFactor` (`:167-213`), and agronomy consumes both as a real buffer and survival factor, preventing a hard kill and multiplying quality (`src/farmbench/engine/agronomy.ts:1001-1026,1167`). IW-01 is FIXED: `createWinteriseIrrigationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1305-1399`) calls `applyWinteriseCompletion` directly when no machine is bound, `winterise_irrigation` is a catalog capability (`src/farmbench/catalog/equipment.ts:16`), a named deadline with `enablingTool` is published (`src/farmbench/engine/observe-alerts.ts:653-654`), and `repair_burst_pipe` recovers a burst (`src/farmbench/tools/registry/infrastructure.ts:364-383`). Frost-tender planting gates and `setDrainageOutlet`'s `install_tile` hint (IW-11; `water-operations.ts:319-334`) are live.

**Broken/missing.** No blocker remains. The v3 "unavoidable $650 bill" and "frost one day late" conclusions are obsolete.

## Fix

None required.

## Verdict

Frost and winterisation are now live, correctly timed, observable and recoverable — the largest v4 improvement.
