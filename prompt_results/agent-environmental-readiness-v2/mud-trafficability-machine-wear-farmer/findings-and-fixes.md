# Findings and fixes — mud-trafficability machine-wear farmer (re-run)

Severity order: Critical / High / Medium / Low. All findings re-verified this pass.

## F-01 — High — Profit lens is a 1-day compaction/condition proxy, not a trafficability season

**Evidence (source-verified):** `fieldLens` (`lifecycle-drivers-environmental.ts:425-439`) backs id `mud-trafficability-machine-wear-farmer` (`:965-971`) with `compaction` + `SOUND`/`WORN` patches; no scheduler/soil/wear step. `scenario-library.ts#runLensCounterfactual` defaults `days = 1` (`:791`); `runAllLensCounterfactuals` (`:830-838`) omits it.
**Fix:** add a 365-day `trafficability` driver comparing respect-pause vs forced-work arms on completed work, fuel, repairs, downtime and NAV.

## F-02 — Medium — Scheduler gates on a persisted boolean, not live soil truth

**Evidence (source-verified):** `scheduler/index.ts:827,1072,1432,1490` check `!field.trafficable && !trafficOverrideFor(order)`. `field.trafficable` is written by the agronomy soil update and defaults true in `scenario.ts`; `soil.ts#soilTrafficabilityReason` (`:630-632` via the shared helper at `:462`) is **not** called by `runScheduler`. A separate frozen check exists only in `machinery-system.ts:262` for a distinct pause.
**Fix:** recompute `soilTrafficabilityReason(field.soil)` plus flood/drainage reopen at order activation; use the boolean as a cache only.

## F-03 — Medium — Work windows close only `outdoor`, not spray/harvest, for trafficability

**Evidence (source-verified):** `work-windows.ts#assessWorkWindow` (`:122-175`) computes spray/harvest from lightning/smoke alone (`:136-153`) and adds `TRAFFICABILITY` only to `outdoor` (`:141-147,157-174`).
**Fix:** pass field trafficability to all three verdicts and publish blocked field ids.

## F-04 — Medium — `machineFuelBurnL` has no weather term

**Evidence (source-verified):** `machinery.ts#machineFuelBurnL` (`:1280-1304`) accepts only `calibrationUplift`/`terrainUplift` arguments; the weather uplift is `terrainFuelUplift` (`:178-197`) applied externally by `machinery-system.ts:333`. **Runtime-probed:** muddy uplift 0.15, frozen 0.05, forced +0.1.
**Fix:** add a weather-aware wrapper that folds `terrainFuelUplift` internally and publish the applied uplift in results.

## F-05 — Low — Docs/source mismatch on the wet threshold and hidden `trafficOverride`

**Evidence (source-verified):** `lat.md/weather.md` describes a ~95% field-capacity wet threshold; source uses `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` (`soil.ts:400`) and `TRAFFICABILITY_MAX_WFPS = 0.75` (`:408`). `trafficOverride` is read via a cast (`machinery-system.ts:305-309`), not a priced tool argument.
**Fix:** align docs with the two published constants and expose a priced `trafficOverride` argument on work-order tools.

## Confirmed working (not findings)

- Reason-specific block `frozen`/`saturated`/`trafficable` (`soil.ts:462-472`), shared with contractor bookings (source-verified).
- Real order pauses with enabling tool and auto-resume (`scheduler/index.ts:749-849`) (source-verified).
- Muddy/frozen wear 2.5×/1.6× and forced ×1.5, with real resale writes (source-verified + **runtime-probed**).
- `mudWorkHours` observation + enabling alert (source-verified).

## Previously-reported items that no longer reproduce

None; all five prior findings still reproduce. Note: `machinery-system.ts:262` now calls `soilTrafficabilityReason` for a frozen pause, but this does not reach `runScheduler`, so F-02 stands.

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05.
