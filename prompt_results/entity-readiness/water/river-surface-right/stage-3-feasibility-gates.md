# Stage 3 — Feasibility gates

## Result

**Functional, with one gap at order time for non-irrigable parcels and two coding-quality gaps.**
Every named rejection code is produced by the single gate and is non-destructive.

## Evidence matrix

| Rejection code | Producer | Trigger | Next-tool / remediation | Evidence |
|---|---|---|---|---|
| `PIPE_BURST_ACTIVE` | `applyBurstFromField` in `checkIrrigationFeasibility` | live `field.burstUntilDay` | `enablingTool: 'repair_burst_pipe'` | source-verified |
| `NO_WATER_RIGHT` | `ensureFieldWater` returns `undefined` | no `WR-<id>` and `parcelSupportsIrrigation(features)` false (or expired) | no `enablingTool`; `get_water_status` / observation map it to `buy_water_right` | source-verified |
| `WATER_RIGHT_ACREAGE_EXCEEDED` | same gate | `acres > right.acres` | none inline | source-verified |
| `WATER_RIGHT_EXCEEDED` | `remainingMlForRight` | `mm > remainingMm` | none inline | source-verified |
| `WELL_CAPACITY_EXCEEDED` | `wellCapacityMm − pumpedToday` | `mm > capacityMm` | `enablingTool: 'irrigate_field'`, `remedies: [reduce_mm, split_across_days, end_drought]`, `suggestedMm` | source-verified |
| `SOIL_SATURATED` | `soil.waterMm >= soil.fieldCapacityMm − 1e-9` | before permit accounting | none inline | source-verified |
| `BELOW_WILTING_POINT` | `soil.waterMm < wiltingPointMm && cropStand === undefined` | no living crop | none inline | source-verified |

## Trace

- Order-time gate: `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`
  runs `checkIrrigationFeasibility` (with `droughtSeverityForState` and the catalog parcel features),
  then `fieldWaterSetbackCheck`, then the `failedInfrastructureKinds` well/pump gate, then the
  three-breach `community_complaint` escalation. A rejection returns the caller's original `state`
  (no work order, no cash, no permit use) — confirmed in both branches (`!feasibility.ok` returns
  `{ state, code: feasibility.code, data: feasibility.data }`).
- Settlement-time re-check: `engine/water-rights.ts#applyIrrigateCompletion` re-reads `ensureFieldWater`
  (without parcel features — so a lazily created implicit right must already have been persisted by
  the order gate), re-applies the burst gate, clamps `appliedMm` to `min(mm, remainingRightMm,
  remainingCapacityMm)` and returns early (`appliedMm <= 1e-9`) before any ledger write.
- `belown_wilting`/`SOIL_SATURATED` rejections leave state untouched.
- Parcel support is checked by `parcelSupportsIrrigation` (`irrigation_pivot` or `home_yard`) — but
  only the implicit-right path honours it; `buy_water_right` does not (RS-05). Because
  `assertIrrigationOrderGates` passes the catalog `features`, a pivot parcel with no purchased right
  passes feasibility via a lazily created `well` right (RS-02, Stage 2/12).
- Rejection-code prose: `engine/observe-alerts.ts#WATER_REJECTION_SENTENCES` maps all 7 codes plus
  `WATER_RIGHT_EXPIRED`; `waterRejectionEnablingTool` maps `PIPE_BURST_ACTIVE → repair_burst_pipe`
  and the right-related codes → `buy_water_right`, else `irrigate_field`.

## Gaps

- `NO_WATER_RIGHT` / `WATER_RIGHT_ACREAGE_EXCEEDED` / `WATER_RIGHT_EXCEEDED` / `SOIL_SATURATED` /
  `BELOW_WILTING_POINT` return no `enablingTool` from the order-time gate; the observation layer
  supplies one, so the friction is bounded to direct tool callers (sibling DV-05).
- `WELL_CAPACITY_EXCEEDED` is reused for a surface drought cut-off; its prose says "well" and
  suggests "reduce the depth" when the true remedy is to wait out the drought (see Stage 4).

## Findings referenced

- RS-02 (High), RS-05 (Medium).
