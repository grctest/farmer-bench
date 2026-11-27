# Findings and fixes — mud-trafficability machine-wear farmer

Severity order: Critical / High / Medium / Low. Probe labels used only where a probe was run.

## F-01 — High — Profit lens is a 1-day compaction/condition proxy, not a trafficability season

**Evidence:** `lifecycle-drivers-environmental.ts#fieldLens` (`:425-439`) backs id `mud-trafficability-machine-wear-farmer` (`:965-971`) with `compaction` + `SOUND`/`WORN` patches (`:674-685`), no scheduler/soil/wear step. `scenario-library.ts#runLensCounterfactual` (`:788`) uses `days = 1`; `runAllLensCounterfactuals` (`:830-838`) omits it.
**Fix:** add a 365-day `trafficability` driver comparing respect-pause vs forced-work arms on completed work, fuel, repairs, downtime and NAV.

## F-02 — Medium — Scheduler gates on a persisted boolean, not live soil truth

**Evidence:** `scheduler/index.ts:824-849` checks `!field.trafficable && !trafficOverrideFor(order)`; `field.trafficable` is written by `agronomy.ts:1050-1058` and defaults true in `scenario.ts:501`. `soil.ts#isTrafficable` (`:630-632`) is not called by `runScheduler`.
**Fix:** recompute `soilTrafficabilityReason(field.soil)` + flood + drainage reopen at activation; use the boolean only as a cache.

## F-03 — Medium — Work windows close only `outdoor`, not spray/harvest, for trafficability

**Evidence:** `work-windows.ts#assessWorkWindow` (`:122-175`) computes spray/harvest from lightning/smoke alone (`:136-153`) and adds `TRAFFICABILITY` only to `outdoor` (`:141-147,157-174`). `observe-views.ts:1435-1438` aggregates with `fields.some(field => field.trafficable)`.
**Fix:** pass field trafficability to all three verdicts and publish per-field blocked field ids.

## F-04 — Medium — `machineFuelBurnL` has no weather term

**Evidence:** `machinery.ts#machineFuelBurnL` (`:1280-1304`) accepts only calibration/terrain uplift; the weather term is `terrainFuelUplift` (`:178-197`) applied by `machinery-system.ts:332-351`. Runtime-probed: muddy uplift `0.15`, frozen `0.05`, forced `+0.1`.
**Fix:** add a weather-aware wrapper that folds `terrainFuelUplift` internally and publish the applied uplift in results.

## F-05 — Low — Docs/source mismatch on the wet threshold and hidden `trafficOverride`

**Evidence:** `lat.md/weather.md#Work windows` says "~95% field-capacity wet threshold"; source uses `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` and `TRAFFICABILITY_MAX_WFPS = 0.75` (`soil.ts:400,408`). `trafficOverride` is read via a cast in `agronomy.ts:969-970`, not a tool argument.
**Fix:** align docs and expose a priced `trafficOverride` argument on work-order tools.

## Confirmed working (not findings)

- Reason-specific block (`frozen`/`saturated`/`trafficable`) from `soil.ts:462-472`, shared with contractor bookings (`coop-system.ts:789,1019-1026`).
- Real order pauses with `WORK_ORDER_PAUSED` + `advance_one_day` enabling tool and auto-resume (`scheduler/index.ts:824-849,1328+`).
- Muddy/frozen wear 2.5×/1.6× and forced ×1.5 (`machinery.ts:152-175`), real condition/resale writes via `withRecomputedResale` (`:244`).
- `mudWorkHours` observation + enabling alert (`observe.ts:1947`; `observe-alerts.ts:1120-1126`).

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05.
