# Findings and fixes — tile-drainage farmer (v4)

All findings re-derived from current source; v1/v2 had no folder, v3 was the baseline. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed).** Status: `FIXED`, `still-open`, with residual noted.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| D-01 | High | FIXED | Outlet control consumed by drainage math. |
| D-02 | High | FIXED | Blocked outlet settable. |
| D-03 | High | FIXED (partial) | Drainage in observation; outlet detail thin. |
| D-04 | Medium | FIXED (partial) | Repair still proposed; alert added. |
| D-05 | Medium | FIXED (partial) | Several helpers still caller-free. |
| D-06 | Medium | FIXED | Helper called with design cost. |
| D-07 | Low | PARTIAL | Published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no drainage band. |
| W-01 | — | FIXED | Work-order/night wiring intact. |

---

## D-01 (High) — FIXED: controlled drainage is live

`outletControlFactor` (`src/farmbench/engine/tile-drainage.ts:6-16`) derives a flow factor from `controlledDrainageRetention` (`src/farmbench/engine/water-operations.ts:391-405`) and is applied in `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts:117-132`) and in `tileBlowoutProbability` via `controlledDrainageRetention` (`:364-367`). `manage_water_ops action=outlet` writes `outletControl`/`outletSetDay` (`water-operations.ts:319-355`) with a readiness gate naming `install_tile` (`:326-335`). FIXED.

## D-02 (High) — FIXED: blocked outlet reachable

`setDrainageBlocked` (`src/farmbench/engine/water-operations.ts:358-389`) writes `outletBlocked`, and `manage_water_ops action=block|unblock` dispatches to it (`src/farmbench/tools/registry/water-operations.ts:140-146`). The `0.25` coefficient multiplier and blowout penalty are now reachable. FIXED.

## D-03 (High) — FIXED (partial): drainage observable

The field observation view now exposes `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay` and `waterwayConditionPct` (`src/farmbench/engine/observe-views.ts:1201-1214`); `get_field_status` reports `outletBlocked` (`src/farmbench/tools/registry/observability.ts:982-984`); blowout alerts name `repair_tile` (`src/farmbench/engine/observe-alerts.ts:604-610`). Residual: `outletControl`/`outletSetDay` and inspection dues are not in the main field projection. **Fix (residual):** add an `outlet` block and inspection-due field to the observation path.

## D-04 (Medium) — FIXED (partial): repair recovery discoverable

Blowout repair work orders are still auto-created `proposed` with no machine/operator (`src/farmbench/engine/agronomy-field-weather.ts:141-153`), so the field stays at 15% flow until activation. A dedicated high-severity `drainage:blowout` alert with `enablingTool:'repair_tile'` now exists (`observe-alerts.ts:604-610`) and an infrastructure repair tool is registered (`src/farmbench/tools/registry/infrastructure.ts:616`). **Fix (residual):** bind the auto-created order to a serviceable state-derived machine/owner.

## D-05 (Medium) — FIXED (partial): fewer dead helpers

`installTile` is now called from the tool (`src/farmbench/tools/registry/field-work.ts:1013`), and `waterwaySedimentLossKgHa` feeds priced erosion (`src/farmbench/engine/agronomy.ts:716-729`). Residual: `dailyTileDrainageMm`/`tileDrainageForSoilWater`, `pondDepthMmForField`/`drainageTrafficabilityGain`, `decayTileCondition`, `tileAnnualMaintenanceCents`, `waterwayAnnualMaintenanceCents` and `yardRunoffRouting` still have no callers in `src/` (definitions only in `src/farmbench/engine/tile-drainage.ts:136,153,175,257,472,531,538,556`). **Fix:** wire them into night soil/upkeep passes or reclassify them as pure published helpers in `lat.md/land-water.md#Drainage`.

## D-06 (Medium) — FIXED: design-based install

`install_tile` now builds a `TileSystem` from caller `spacingM`/`depthM` (`src/farmbench/tools/registry/field-work.ts:938-940`), prices it with `tileInstallationCostCents(field.acres, system)` (`:977`) and calls `installTile(..., system)` (`:1013-1024`). FIXED.

## D-07 (Low) — PARTIAL: published flags verified; seed 1 unprofitable

`docs/reference/scripted-year-baseline.json` reports seed 1 **−478,835¢ `profitable:false`**, seed 2 **+945,707¢ `true`**, seed 3 **+1,469,650¢ `true`** — 2/3 profitable. `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the flag threshold; `:40-55` fails closed **both ways** when a published flag disagrees with recomputed profit, so an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable with bidirectional checks. No wet-regime counterfactual, workable-days signal or fresh tiled-vs-control A/B exists. **Fix:** add a scored workable-days signal and a wet-regime regression; do not hard-code a drainage premium.

## W-01 (—) — FIXED: prior wiring intact

`repair_tile` completion still reaches `applyTileRepairCompletion` via `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts:1010`), and owner-only night infrastructure failures still run. No fix.

## v3 findings closed by applied fixes

D-01, D-02, D-03 (partial), D-04 (partial), D-05 (partial), D-06, D-07 (publication half only — PARTIAL, not FIXED) and W-01. Retained still-open: the D-03/D-04/D-05/D-07 residuals only.

## Follow-up re-verification after the later commit

Re-scanned every still-open finding against the landed change set (work orders/carry-over, lots/storage, spatial, power, labor, core). **No additional finding was demonstrably closed:** the `repair_tile` order is still auto-created via `createWorkOrder` with no machine/operator (`src/farmbench/engine/agronomy-field-weather.ts:141-153`); the dewatering/maintenance helpers remain definition-only (`src/farmbench/engine/tile-drainage.ts:136,153,175,257,472,531,538,556`); the field observation block still has no outlet-control or inspection-due fields (`src/farmbench/engine/observe-views.ts:1201-1214`). New caveat: D-07 is PARTIAL — publication is truthful but seed 1 is unprofitable.
