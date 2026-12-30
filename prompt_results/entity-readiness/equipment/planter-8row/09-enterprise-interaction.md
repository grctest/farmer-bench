# Stage 9 — Interaction with the crop enterprise it serves

**Stage verdict: Partially functional** (source-verified).

The plant-to-stand loop exists and is real: a `plant` work order settles
(`applyFieldOperationCompletion` / `applyCropWorkOrderCompletion`) into a
persisted crop stand with population factor, depth, down-force, yield potential
and field history, and compaction is written from the implement weight. But the
**calibration error, uneven emergence, precision-meter and compaction legs are
missing from the zoned commit path**, which is the default for the opening
scenario (F-01, Critical). That means the stand the planter creates is *not*
worse when the planter is overdue on the normal zoned field.

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| plant work order settles to a stand | `crop-completion.ts#applyPlantCompletion`; `crop-operations.ts#applyFieldOperationCompletion`; `applyCropWorkOrderCompletion` | source-verified | Pass |
| stand persists population factor | `createCropStand({ populationFactor: planterPopulationFactor })` | source-verified | Pass |
| depth / down-force persisted | `targetPlantsPerAcre`, `planterDepthIn`, `downForcePsi` from `effectData` | source-verified | Whole-field: pass; zoned: **missed (F-01)** |
| field history / carry-over marker written | `writeCarryOverFieldMarker(...)` | source-verified | Pass |
| uncalibrated planter lowers stand (whole field) | `planterSeedErrorPct` → `planterPopulationFactor`; `seedQuality` | source-verified | Pass |
| uncalibrated planter lowers stand (zoned) | `crop-zone-commit.ts#applyZoneDECommit` | source-verified | **Fail (F-01)** |
| `no_till_coulter` 250 kg / 45,000¢ requires `plant` | `MACHINE_FACTORY_OPTIONS` | source-verified | Pass |
| `precision_seed_meter` 40 kg / 85,000¢ requires `plant` | `MACHINE_FACTORY_OPTIONS`; `PRECISION_METER_ESTABLISHMENT_FACTOR = 1.03` | source-verified | Whole-field: pass; zoned: **missed (F-01)** |
| implement weight feeds compaction | `compactionAfterPass({ physics: { implementWeightKg: effectiveWeightKg } })` then `compaction: compacted` | source-verified | Whole-field: pass; zoned: **missed (F-01)** |
| `no_till_coulter` has any non-weight effect | search for consumer | source-verified | None (F-07) |

## Complete trace

- **Public tool / schema:** `plant_field` (cropId, fieldId, acres, seedUnits,
  seedPlateId, meterSetting, planterDepthIn, downForcePsi,
  targetPopulationPerAcre, populationFactor, rowSpacingM, etc.);
  `get_field_status`, `get_observation` after.
- **Registration / availability:** `plant_field` in the field-work registry;
  phase `M/A/E`; requires a field with no active crop stand.
- **Handler:** `createPlantingWorkOrder` builds `plant_crop` effect data
  (`cropId`, `seedUnits`, `populationFactor`, `seedQuality`, seed lot, variety,
  seed plate/meter, depth, down-force). On a zoned field it goes to
  `createZonedPlantingWorkOrder`, sets `order.acres = bookedAcres` and
  `order.zones`, and flags `seedSettled`.
- **Engine mutation:**
  - Scheduler completes the order → if the field has zones
    (`deGated && deZoned`), `applyZoneDECommit` per zone runs `plantZone`
    (stand per zone); else `applyPlantCompletion` builds a whole-field stand.
  - Zoned path: `plantZone` writes a zone stand with raw `populationFactor`
    only; no calibration error, no `precision_seed_meter`, no weight compaction.
  - Whole-field path: `applyPlantCompletion` applies
    `planterSeedErrorPct`/`unevenEmergencePenaltyPct`,
    `PRECISION_METER_ESTABLISHMENT_FACTOR`, `plantingSeedbedFactor`,
    `compactionAfterPass`, and writes `field.compaction`.
- **Persisted state:** `fields[].cropStand` (or `fields[].zones[].cropStand`)
  with `populationFactor`, `targetPlantsPerAcre`, `planterDepthIn`,
  `downForcePsi`, `seedQuality`, `yieldPotentialPerAcre`, `valuation`;
  `fields[].compaction`, `fieldHistory`, `establishmentBonusPct`, etc.
- **Scheduler / Night:** the scheduler continues stand growth via GDD; harvest
  reads the persisted stand. `createZonedPlantingWorkOrder` and
  `applyZoneDECommit` both run inside the scheduler's completion settlement.
- **Observation / alert:** field/zone reads expose stand population, depth,
  yield potential, compaction; `MIXED_FIELD` notice for heterogeneous fields;
  `CROP_SETTLEMENT_FAILED` if completion throws (caught via `failCropSettlement`).
- **Ledger / NAV:** seed expense posted once (seed/inventory or cash);
  stand valuation feeds future harvest settlement and NAV.
- **Invariants:** crop stand fields valid; `assertStateInvariants` post-invoke.

## Findings touching this stage

- F-01 (Critical): zoned plant commit bypasses calibration, precision meter,
  depth/target population and compaction.
- F-07 (Low): `no_till_coulter` has no agronomic effect.
- F-08 (Low): `zoneStandPlanterParity` is dead code.
