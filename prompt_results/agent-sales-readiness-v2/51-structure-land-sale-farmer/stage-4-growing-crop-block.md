# Stage 4 — Growing-crop block

## Scope

Verify that a parcel under a growing crop is rejected explicitly rather than
silently.

## Source chain

- `standBlocksLandSale` (`src/farmbench/tools/registry/leases.ts`, line ~278)
  delegates stand detection to `standingCropOnField`
  (`src/farmbench/engine/crop-zone-commit.ts`).
- Whole-field stand: blocked unless `stage === 'failed'` or
  `valuation.kind === 'perennial'`.
- Zone stands (the normal case — fields carry `Z-01`/`Z-02` zones): any
  non-failed, non-fallow, non-terminated zone stand is reported with its
  `zoneId` and `blockingZoneIds`.
- Refusal payload: `code: "PRECONDITION_FAILED"`,
  `rejectionCode: "CROP_STAND_BLOCKS_SALE"`,
  `reason: "a growing crop stand occupies the parcel"`, `standStage`,
  `enablingTool: "terminate_crop"`, `enablingArgs`,
  `alternativeEnablingTool: "harvest_field"`.

## Runtime evidence (seed 1)

Sequence driven through the dispatcher:

1. `buy_land` `home_place_40` (financed) → owned parcel `F-001` (40 acres).
2. `sell_structure` `machine_shed` → proceeds 1,925,000 to fund seed.
3. `configure_machine` `row_crop_tractor_150` + `planter_8row`, `operation: plant`.
4. `order_input` `seed-winter_wheat` → `PARTIAL_FILL` 10,800,000 seeds.
5. `advance_one_day`, then `plant_field` `{fieldId: 'F-001', cropId: 'winter_wheat', seedUnits: 10800000}` → `OK`, work order `WO-001`.
6. `advance_one_day` → the planted stand is registered on the field zones.
7. `sell_land` `home_place_40` → `PRECONDITION_FAILED`:

```json
{
  "code": "PRECONDITION_FAILED",
  "rejectionCode": "CROP_STAND_BLOCKS_SALE",
  "reason": "a growing crop stand occupies the parcel",
  "standStage": "planted",
  "blockingZoneIds": ["Z-01", "Z-02"],
  "enablingTool": "terminate_crop",
  "enablingArgs": { "fieldId": "F-001", "cropId": "winter_wheat", "zoneId": "Z-01" },
  "alternativeEnablingTool": "harvest_field"
}
```

The parcel remains owned after the refusal.

## What works

- The block is explicit, explains the reason, names the blocking zones and
  supplies both clearing tools.
- A failed stand or perennial valuation does not block, matching the intent in
  `lat.md/land-water.md`.

## What is broken or missing for an AI agent

- The block is not visible before the attempt: the observation parcel row
  carries no blocked indicator, so an agent only learns about it by failing.
- `clearedStands` in the `sell_land` success payload is structurally always
  empty for a permitted sale (any growing stand, failed or not, is either
  blocked or has no `cropStand`), so it is dead payload.

## How to fix

- Add `blockedByStand` / `standBlock` to the observation parcel row (reuse
  `standBlocksLandSale` in `src/farmbench/engine/observe-views.ts`).
- Either remove the unused `clearedStands` payload or compute it for the
  failed-stand case where it can actually be non-empty.

