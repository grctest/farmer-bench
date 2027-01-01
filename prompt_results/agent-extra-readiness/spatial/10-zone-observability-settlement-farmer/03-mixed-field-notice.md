# Mixed-field notice

## Question

Drive `mixedFieldNotice`; does a mixed-field operation surface any skipped zone as a visible notice?

## Contract

`lat.md/engine-support.md#Zones and spatial readers` and the header of `src/farmbench/engine/zone-fanout.ts` state: whole-field verbs on a heterogeneous field are booked and fanned out, never refused, and skipped zones are head-lined in the `MIXED_FIELD_USE_ZONE_TOOL` notice so a partial pass is never silent. The notice is described as a notice "on the booked order".

## What works

`probes/probe-02-fanout-mixed-notice.seed1.ts` (seed 1):

- Direct `mixedFieldNotice('F-001', 'plant', lines)` returns `{ code: 'MIXED_FIELD_USE_ZONE_TOOL', message: 'skipped Z-01(ZONE_OCCUPIED); plant fanned out per zone on heterogeneous field F-001' }`.
- Harvest variant returns `skipped Z-02(ZONE_NOT_MATURE); harvest fanned out per zone ...`.
- Live `plant_field` on the mixed field (Z-01 occupied, Z-02 free) returns:
  - `data.zoneResults`: Z-01 `ZONE_OCCUPIED`, Z-02 `ok: true`;
  - `data.notices`: the `MIXED_FIELD_USE_ZONE_TOOL` notice;
  - a booked work order covering only `Z-02` (the eligible zone).
- So the skip is visible in the immediate response and is not a silent skip at booking time.

## What was broken and is now fixed

**Finding F-03 (Medium, fixed): the notice is persisted.** Previously the notice existed only in the immediate tool response. The booking now appends the notice to `state.notices`:
- `src/farmbench/engine/zone-fanout.ts#appendMixedFieldNotice` writes a `MIXED_FIELD_USE_ZONE_TOOL` notice with a deterministic id (`NOTICE-MIXED-FIELD-<VERB>-<fieldId>-<yearIndex>-<day>-<phase>`), `day`/`yearIndex`/`phase`, `code`, `message` and `enablingTool: 'get_zone_detail'`.
- `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` and `src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder` call it when a whole-field verb fans out with skips (harvest also records per-zone skips through `crop-zone-commit.ts#recordZoneHarvestSkip`).

Probe evidence (`probes/probe-02-fanout-mixed-notice.seed1.out`): `mixedNoticePersistedInState: true`, `mixedNoticeVisibleFromGetNotices: true`, and `probes/verify-impl-mixed-notice-observability.seed1.out` shows the persisted `NOTICE-MIXED-FIELD-PLANT-F-001-0-120-afternoon` with `enablingTool: get_zone_detail`. A later `get_notices` read therefore recovers which zones were skipped and why.

## Evidence

- Evidence class: `runtime-probed` (seed 1) + `source-verified`.
- Probe: `probes/probe-02-fanout-mixed-notice.seed1.ts` → `.out`.
- Source: `src/farmbench/engine/zone-fanout.ts#mixedFieldNotice` (line 148); call sites at `registry-work-order-planting.ts:2297`, `registry-work-order-harvest.ts:815`.

