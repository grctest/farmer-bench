# Stage 8 — Heterogeneous-field rollup and observation

**Verdict for this stage: Partially functional (source-verified).**
Heterogeneity is preserved by the rollup helpers and the legacy-tool guard, but
the observation projection does not report per-zone cut counter, bunch yield or
grade. This is **FFZ-04 (High)**.

## What is verified

| Check | Result | Evidence |
|---|---|---|
| `fieldRollupCropId` / `isHeterogeneousField` detect mixed zones | pass | `src/farmbench/engine/crop-zones.ts` lines 1682, 1698 |
| Legacy whole-field verb redirects on mixed fields | pass | `#legacyToolGuard` (line 1716) returns `MIXED_FIELD_USE_ZONE_TOOL`; booking uses `mixedFieldNotice` (`zone-fanout.ts` line 150) |
| Zone scalar rollup does not lose per-zone truth in state | pass | `src/farmbench/engine/field-zones.ts#rollupZoneScalars` (line 254) returns acres-weighted scalars for the overview while `describeFieldZones` keeps the full per-zone list |
| Heterogeneity reported to the reader | pass | `describeFieldZones` (line 528) and `describeManagementZoneSeam` (line 1762) publish per-zone rows with acres, cropId, stage, yieldPotentialPct |
| `buildObservation` preserves zones | pass | `src/farmbench/engine/observe.ts#buildObservation` (line 5509) zone projection at line 6166: id, acres, weightSharePct, cropId, soilWaterMm, standStage, gddAccrued, gddTarget, status, history |
| Per-zone cut counter in observation | **gap** | the `buildObservation` zone row has no `cutCount` / `cutsThisYear`; `get_field_status` zone row (observability.ts ~line 570) also omits it; only `field.cropStand.flowerCutting` (whole-field) is exposed (observability.ts line 759) |
| Per-zone bunch yield in observation | **gap** | not present in any zone row |
| Per-zone grade in observation | **partial** | only via `FLOWER_CUT_STATUS` alert (`zone-observability.ts` line 754) and `get_inventory`; not in `buildObservation` zone row or `get_zone_detail` |
| Next enabling tool per zone | **partial** | `FLOWER_CUT_STATUS` carries `enablingTool: get_zone_detail`; `buildObservation` zone row carries no enabling tool |

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| Heterogeneous rollup | `get_zones`/`get_management_zones`/`get_field_status` | yes | yes (read-only) | preserves per-zone crops | yes | n/a | yes |
| Per-zone flower state in observation | partly | yes | yes | partial | **gap** (cut counter, yield, grade) | n/a | yes |

## Trace

- Read: `buildObservation` builds per-field `zones` from `field.zones`; `get_field_status` builds zone rows via `describeManagementZoneSeam`.
- Alert: `buildZoneAlerts` emits `FLOWER_CUT_STATUS` per `(field, zone)` when flower lots exist, with `cutCount`, `flowerGrade`, `vaseLifeDaysRemaining`.
- Gap fix: add `cutsThisYear`, `expectedCutsPerYear`, `bunchYield` (sum of zone lots), `latestGrade` and `enablingTool` to the `buildObservation` zone projection and `get_field_status`/`get_zone_detail` zone rows (FFZ-04).
- Evidence class: source-verified.
