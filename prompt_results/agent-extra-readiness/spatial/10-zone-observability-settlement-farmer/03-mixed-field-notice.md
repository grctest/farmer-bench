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

## What is broken or missing

**Finding F-03 (Medium): the notice is transient.** `probe-02` records:

- `noticesBefore: 0`, `noticesAfter: 4` (unrelated system notices), `mixedNoticePersistedInState: false`, `mixedNoticeVisibleFromGetNotices: false`.
- No field on `WorkOrderState` records `zoneResults` or the notice; `get_work_orders` returns the order only. The notice is added to the tool result payload in `createZonedPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts` line 2297) and `createZonedHarvestWorkOrder` (`src/farmbench/tools/registry-work-order-harvest.ts` line 815), but never written to `state.notices` and never attached to the order. The `lat.md` phrasing "notice on the booked order" is therefore not true for later reads.

An agent that later reads `get_work_orders` or `get_notices` cannot recover which zones were skipped or why; it only sees that the booked order omits them.

## Recommended fix

- Have the plant/harvest booking append the `MIXED_FIELD_USE_ZONE_TOOL` notice to `state.notices` (deterministic id, day/year/phase, `code`, `message`, `enablingTool: 'get_zone_detail'`) through the normal effects path, and/or persist the per-zone outcome lines on the order (e.g. `zoneOutcomes: ZoneOutcomeLine[]`) so `get_work_orders` exposes them.
- Add a regression test that books a mixed-field order and then reads `get_notices`/`get_work_orders`.

## Evidence

- Evidence class: `runtime-probed` (seed 1) + `source-verified`.
- Probe: `probes/probe-02-fanout-mixed-notice.seed1.ts` → `.out`.
- Source: `src/farmbench/engine/zone-fanout.ts#mixedFieldNotice` (line 148); call sites at `registry-work-order-planting.ts:2297`, `registry-work-order-harvest.ts:815`.

