# Stage 3 — Feasibility gates

Scope: `parcelSupportsIrrigation`, `checkIrrigationFeasibility` and all seven rejection
codes, each specific, non-destructive and pointing at a next tool.

## Evidence matrix

| Gate | Exact source | Refusal code / ordering | Non-destructive | Next tool |
|---|---|---|---|---|
| Burst pipe | `water-rights.ts#applyBurstFromField` → `pipeBurstIrrigationGate` | `PIPE_BURST_ACTIVE` (checked first) | yes | `repair_burst_pipe` |
| No right | `ensureFieldWater` returns `undefined` | `NO_WATER_RIGHT` | yes | `buy_water_right` |
| Expired right | `ensureFieldWater` `expiresYearIndex < yearIndex`; `applyIrrigateCompletion` maps to `WATER_RIGHT_EXPIRED` | `WATER_RIGHT_EXPIRED` | yes | `buy_water_right` |
| Saturated soil | `soil.waterMm >= soil.fieldCapacityMm - 1e-9` | `SOIL_SATURATED` | yes | `get_field_status` (WATER_REJECTION_SENTENCES) |
| Below wilting, no stand | `soil.waterMm < soil.wiltingPointMm && cropStand === undefined` | `BELOW_WILTING_POINT` | yes | plant/rain note |
| Acreage | `input.acres > right.acres + 1e-9` | `WATER_RIGHT_ACREAGE_EXCEEDED` | yes | `buy_water_right` |
| Annual volume | `mm > remainingRightMm + 1e-9` | `WATER_RIGHT_EXCEEDED` | yes | `buy_water_right` |
| Well / drought capacity | `mm > capacityMm + 1e-9` | `WELL_CAPACITY_EXCEEDED` (`remedies: reduce_mm/split_across_days/end_drought`, `suggestedMm`) | yes | `irrigate_field` |
| `parcelSupportsIrrigation` | `water-rights.ts` line 185 (pivot/home_yard) | only when lazily creating; existing right honours without features | n/a | — (WRA-05) |

Registration/availability/trace:

- **Exposed:** `irrigate_field` (`tools/registry/field-work.ts` line 448, order 15.1,
  domain `field_work`, phase `M/A/E`) requires `field_id|fieldId` and `mm|depthMm|depth_mm`
  (`REQUIRED_TOOL_ARGS`). `schedule_irrigation` (crop-animal-expansion.ts 146.5),
  `schedule_fertigation` (147), `manage_water_ops` (water-operations 105.1) all funnel
  through the same `assertIrrigationOrderGates`.
- **Reachable:** all are admitted unconditionally by `availableToolsForState` (no
  `prerequisite`, no `available`), phase-gated to `M/A/E`.
- **Executed:** `field-work-irrigation-gates.ts#assertIrrigationOrderGates` (lines 26-137)
  rejects failed well/pump assets (`IRRIGATION_ASSET_FAILED`), then calls
  `checkIrrigationFeasibility`, then `fieldWaterSetbackCheck`. `checkIrrigationFeasibility`
  (`water-rights.ts` line 718) throws on non-positive `mm` or off-field `acres`; every
  named code returns `{ ok:false, code, data }` **without mutating state**.
- **Effective:** the codes are consumed by `observe-alerts.ts#WATER_REJECTION_SENTENCES`
  and `waterRejectionEnablingTool` (maps `PIPE_BURST_ACTIVE` → `repair_burst_pipe`,
  right codes → `buy_water_right`, else `irrigate_field`). The field observation probes
  with `mm:1` to surface `waterService.nextRejectionCode`.
- **Observable/recoverable:** `suggestedMm` and `remedies` on `WELL_CAPACITY_EXCEEDED`;
  `setbackBreach`/`setbackUnknown` warnings from the order gate; `WATER_CALLER_INPUT_IGNORED`
  notice on forged caller keys.
- **Settled/durable:** at settlement `applyIrrigateCompletion` re-runs the burst gate and
  `ensureFieldWater`, and re-clamps to the same capacity; refusals leave
  `rights.usedMl`, `soil.waterMm` and cash unchanged.
- **Repeatable/economical:** repeated refusal is deterministic; no cash on denial.

## Deficiencies observed

- WRA-05 (Medium): `parcelSupportsIrrigation` is bypassed whenever a right already exists;
  `buy_water_right` never checks parcel features, so a dryland field can be given a right
  then irrigated.
- `WELL_CAPACITY_EXCEEDED` is also the observable refusal under a surface drought cutoff
  (deliverable capacity 0); its fixed `enablingTool: irrigate_field` and `remedies nudge
  the agent toward reducing/splitting when the real remedy is waiting out the drought or
  switching source (WRA-03/WRA-07).

## Outcome

All seven codes are implemented, specific, non-destructive and wired to an enabling
tool. Source-verified; runtime not re-probed.
