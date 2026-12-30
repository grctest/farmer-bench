# 4 — Per-zone cut counts

## Scope

`harvestZone` through `planHarvestFanout`; verify each zone returns a positive integer count, a unique lot ID, and a cut number, and that `fieldRollupCropId` does not collapse distinct zone stands.

## Audit header

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded, not re-probed) |
| Ruleset | `realism_v1` |
| Opening scenario | canonical 365-day opening; `F-001` two 20-ac zones |
| Active domains | `farm`, `livestock`, `machinery`, `storage` |
| Horizon | 365 days / 1,460 ticks |
| Evidence | `source-verified` only |

## Evidence matrix

| Gate | Public tool / action (schema) | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Zone harvest booking | `harvest_field` with `zoneId` / `zones[]`; `acres` must equal eligible zone acres | field-work group, `M/A/E`; schemas carry zone keys | `createHarvestWorkOrder` → `createZonedHarvestWorkOrder` | `parseZoneScope` → `planHarvestFanout` → `createOperationWorkOrder` → `maybeActivateCropWorkOrder` | `runScheduler` → `applyZoneDECommit` | work order with `zones[]`, coverage per zone | `zoneResults` lines; `MIXED_FIELD_USE_ZONE_TOOL` notice on whole-field fan-out | — | `src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder` (560), `src/farmbench/engine/zone-fanout.ts#planHarvestFanout` (269) | source-verified |
| Flower cut gate | same | same | `planHarvestFanout` | `isZoneHarvestReady` → `flowerStandHarvestReady` (stage `flowering`, inside catalog window, `cutsThisYear < expectedCutsPerYear`) | `applyZoneDECommit` re-checks the same gate | `flowerCutting` ledger on the zone stand; `flowerCutLedgerError` invariant | `ZONE_NOT_MATURE` with stage/gdd detail; `FLOWER_CUT_STATUS` alert once a lot exists | — | `crop-zones.ts#isZoneHarvestReady` (961), `phenology.ts#flowerStandHarvestReady` (406), `flower-contract.ts#flowerHarvestReady` (155) | source-verified |
| Per-zone cut number | — | — | `harvestZone` | `flowerCutCycleForYear` → `cutNumber = cutsThisYear + 1`; rejects > expected | commit | non-final cut resets stand to `planted`, GDD 0, quality 1, increments `cutsThisYear`; final cut clears the stand to fallow | lot carries `cutNumber`; lot id suffix `-cutN` | — | `crop-zones.ts#harvestZone` (1310; cut number ~1372; reset ~1575), `phenology.ts#flowerCutCycleForYear` (385) | source-verified |
| Unique lot id per zone per cut | — | — | `harvestZone` via commit | `lotId = L-${fieldId}-${zoneId}-${cropId}-Y${yearIndex}[-cutN]` | commit writes lot into inventory | `assertUniqueIds` rejects duplicate inventory lot ids; zone history appended per zone | `get_inventory` / `get_zone_alerts` | lot value posted at harvest; NAV inventory | `crop-zones.ts#harvestZone` (~1468), `state/invariants.ts#assertUniqueIds` (1462) | source-verified |
| Positive integer count | — | — | `harvestToInventory` | `quantity = Math.round(harvestedQuantity)` (bunch integer); **not checked > 0** | commit writes lot even when quantity 0 | integer unit invariant (`isFractionalInventoryUnit` excludes `bunch`); zero quantity allowed | — | zero-value lot if rounded to 0 | `harvest.ts#harvestToInventory` (828), `crop-zone-commit.ts` harvest lot write (~1635) | source-verified |
| Distinct zone stands | — | — | readers | `fieldRollupCropId` returns `null` when zones disagree, else the single crop id | — | each zone keeps its own `cropStand`/`flowerCutting` | observation/field status show per-zone cropId | — | `crop-zones.ts#fieldRollupCropId` (1682), `#isHeterogeneousField` (1705) | source-verified |
| Unready-at-commit path | — | — | `applyZoneDECommit` harvest branch | returns `state` unchanged when zone is not ready / PHI-blocked / failed | `runScheduler` still calls `commitZone` for the zone | zone is marked committed with no lot and no notice | **no notice / no enabling tool** | — | `src/farmbench/engine/crop-zone-commit.ts` (~1352–1375), `scheduler/index.ts` (~1182) | source-verified |

## Result

**Partially functional.** Each zone gets its own harvest gate, cut number, `-cutN` lot id and history row; `fieldRollupCropId` does not collapse distinct stands; shopping a whole-field harvest on a mixed field skips unready zones with a head-lined notice. Cut counters are persisted and validated by `flowerCutLedgerError`.

Defects: (1) a zone that becomes unready at commit is silently skipped while the scheduler still commits the zone (FZ-07); (2) there is no persisted cross-zone parity or skip record (FZ-06); (3) a zone cut can mint a 0-bunch lot if rounded yield is zero (FZ-15); (4) the per-zone cut counter is not visible in `get_zone_detail`/`get_field_status`/observation zone rows, only in the `FLOWER_CUT_STATUS` alert (FZ-08). No runtime probe was performed.
