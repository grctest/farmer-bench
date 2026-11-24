# Findings and fixes — compaction-and-trafficability farmer (v4)

All findings re-derived from current source; v1/v2 had no folder, v3 was the baseline. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed).** Status: `FIXED`, `still-open`, with residual noted.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| CT-01 | Critical | FIXED (partial) | Compaction settles from machine physics/lanes; wet branch still static saturation. |
| CT-02 | High | FIXED (partial) | Live WFPS drains waterlogging; daily dewatering helpers still dead. |
| CT-03 | High | still-open | Window gating/spray refusal gaps; new override seam is not a gate. |
| CT-04 | Medium | FIXED | Observation/field status show structure fields and trafficability reason. |
| CT-06 | Medium | FIXED (partial) | Repair still proposed; recovery alert now names `repair_tile`. |
| CT-05 | Medium | still-open | Freeze-driven non-trafficability on seed 1. |
| CT-07 | Low | FIXED (partial) | Helper called; window seed flag residual. |
| CT-08 | Info | PARTIAL | Published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no patience band. |

---

## CT-01 (Critical) — FIXED (partial): compaction is causal

`completeWorkOrder` nulling `machineId` is no longer fatal: planting completion builds uplift from `effectData.implementWeightKg/tyrePressureKpa/trafficLaneId` or `machinePhysicsForOrder` fallback (`src/farmbench/engine/crop-completion.ts:685-713`) and writes `field.compaction` (`:714-742`); till settlement does the same (`src/farmbench/engine/crop-operations.ts:1092-1105`). `compactionUplift` (`src/farmbench/engine/soil-grading.ts:93-119`) now accepts an optional live `waterFilledPoreSpace`, and the settled value feeds physical quality (`src/farmbench/engine/agronomy.ts:940-942`) and NAV (`src/farmbench/engine/scoring.ts:290-300`). Residual: both settlement call sites still pass `saturation: field.soil.saturation` (`crop-completion.ts:712,717`; `crop-operations.ts:1097,1100`) — a texture constant below 0.85 — so the wet-smear branch still cannot fire. **Fix (residual):** pass live water-filled pore space at both sites.

## CT-02 (High) — FIXED (partial): drainage reaches quality and trafficability

`drainedWaterloggingFactor` is now fed live WFPS (`src/farmbench/engine/agronomy.ts:934-939`) and `tileReopensField` is called with live water (`:667-677`), so drained fields reopen sooner and score better; `waterwaySedimentLossKgHa` now feeds erosion (`agronomy.ts:716-729`). Controlled-outlet math is live (`src/farmbench/engine/tile-drainage.ts:117-132`). Residual: `dailyTileDrainageMm`/`tileDrainageForSoilWater`, `pondDepthMmForField`/`drainageTrafficabilityGain`, `decayTileCondition`, annual-maintenance and `yardRunoffRouting` helpers still have no callers in `src/`. **Fix (residual):** wire those helpers into the night soil/upkeep passes.

## CT-03 (High) — still-open: windows advisory, spray ungated

`assessWorkWindow` is now surfaced in field reads (`src/farmbench/tools/registry/observability.ts:898,1240`; `src/farmbench/engine/observe-views.ts:985`) and `workWindowAlerts` is published (`:198`), but `workWindowGate` (`src/farmbench/engine/work-windows.ts:183`) still has **no production caller**, so windows remain advisory. Spray-order creation still has no trafficability refusal, and plant/harvest `FIELD_NOT_TRAFFICABLE` refusals still carry only `{fieldId}` with no `enablingTool` (`src/farmbench/tools/registry-work-order-planting.ts:332-333`; `src/farmbench/tools/registry-work-order-harvest.ts:71-72`). A `trafficOverride` seam lets the agent force a pass at `1.5x` wear and `+0.1` fuel (`src/farmbench/engine/machinery.ts:60-62,87,109`) — priced consequence, not a gate. **Fix:** gate spray/harvest creation on trafficability and windows; add `enablingTool:'install_tile'|'manage_work_windows'` to refusals.

## CT-04 (Medium) — FIXED: orientation shows structure and reason

Observation now projects compaction, `waterFilledPoreSpace`, `pondDepthMm` (`src/farmbench/engine/observe-views.ts:1158-1181`), tile/blowout/condition/effective drainage/waterway condition (`:1201-1214`) and `trafficabilityReason` (`:1183`). `get_field_status` reports outlet state (`src/farmbench/tools/registry/observability.ts:982-984`) and `trafficabilityReason: soilTrafficabilityReason(field.soil)` (`:191,1016`); `assessWorkWindow` is also surfaced in reads (`:898,1240`). The v3 "reason helper has no callers" gap is closed. FIXED.

## CT-06 (Medium) — FIXED (partial): repair recovery is discoverable

Blowout repair orders are still auto-created `proposed` with no machine/operator (`src/farmbench/engine/agronomy-field-weather.ts:141-153`), so the field stays throttled until activation. But a dedicated high-severity `drainage:blowout` alert now carries `enablingTool:'repair_tile'` (`src/farmbench/engine/observe-alerts.ts:604-610`), and an infrastructure repair tool exists (`src/farmbench/tools/registry/infrastructure.ts:616`). **Fix (residual):** bind the auto-created order to a serviceable machine/owner.

## CT-05 (Medium) — still-open: wetness never reaches the gate

Source-verified, runtime not re-probed: `isTrafficable` still uses a ~95% field-capacity threshold (`src/farmbench/engine/soil.ts:444-452` region), and `updateSoilWithFlux` drains toward field capacity, so a seed-1 profile is unlikely to saturate. The v3 probe found all non-trafficable days were freeze-driven. **Fix:** add a wet-season scenario seed or document freeze-only behaviour in `lat.md/weather.md#Work windows`.

## CT-07 (Low) — FIXED (partial): helper duplication removed

`install_tile` now calls `installTile` with a derived design system (`src/farmbench/tools/registry/field-work.ts:938-940,977,1013-1024`), and design spacing/depth drive cost. Residual: work-window enable still seeds day-1 flags with the literal `farmbench` rather than the run seed (`src/farmbench/engine/work-windows.ts:77` region, source-verified from v3). **Fix (residual):** pass the run seed from the tool context.

## CT-08 (Info) — PARTIAL: published flags verified; seed 1 unprofitable

`docs/reference/scripted-year-baseline.json` reports seed 1 **−478,835¢ `profitable:false`**, seed 2 **+945,707¢ `true`**, seed 3 **+1,469,650¢ `true`** — 2/3 profitable. `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the flag threshold; `:40-55` fails closed **both ways** when a published flag disagrees with recomputed profit, so an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable with bidirectional checks. No patience/trafficability-restraint reward band or fresh structure counterfactual exists. **Fix:** add a scored workable-days signal and a wet-regime regression; do not hard-code a patience reward.

## v3 findings closed by applied fixes

CT-01 (compaction settlement, residual), CT-02 (drainage to quality/trafficability, residual), CT-04 (observation + trafficability reason — now fully FIXED), CT-06 (recovery alert, residual), CT-07 (helper call, residual), CT-08 (publication half only — PARTIAL, not FIXED). Retained still-open: CT-03, CT-05 and the residuals; the `trafficOverride` seam is NEW since v3 (priced consequence, not a gate).

## Follow-up re-verification after the later commit

Re-scanned every still-open finding against the landed change set. **CT-04 is newly closed** by `soilTrafficabilityReason` callers in field status/observation (`src/farmbench/tools/registry/observability.ts:191,1016`; `src/farmbench/engine/observe-views.ts:1183`). **No other finding was demonstrably closed:** `workWindowGate` remains caller-free (`src/farmbench/engine/work-windows.ts:183`), spray orders remain ungated, refusals omit `enablingTool`, the two compaction settlement call sites still pass static texture saturation (`crop-completion.ts:712,717`; `crop-operations.ts:1097,1100`), and the tile dewatering helpers remain caller-free. New caveats: CT-04 is now FIXED; CT-08 is PARTIAL — flags truthful but seed 1 unprofitable.
