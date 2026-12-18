# Stage 5 - Harvest and storage

**Verdict: Partially functional.**

Harvest mints graded, moisture-stamped lots; drying, bin storage, root storage
and Night quality/shrink are real. But the harvest settlement that actually runs
on the opening (zoned) field is a reduced re-implementation of the whole-field
settlement, its lot id is not order-unique, the full-bin recovery hint names an
unregistered tool, and lot quantities are rounded for every unit.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| `harvest_field` requires a mature (or flower-window) stand, checks trafficability, dated windows, header compatibility, pending field work, the frost gate and hand-harvest crew before booking | `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` | source-verified |
| On a zoned field harvest fans out per ready/unblocked zone and books even when partially ripe (skips head-line the notice) | `src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder`; `src/farmbench/engine/zone-fanout.ts#planHarvestFanout` | source-verified |
| `harvestToInventory` is the single lot-mint choke point: refuses cover crops/no price, applies forage pricing, header mismatch, stamps grade/moisture/test weight/bruise/bird/germination/programme identity | `src/farmbench/engine/harvest.ts#harvestToInventory` | source-verified |
| The whole-field completion settles yield, grade, moisture, nutrient export, disease timing, malting, contract fallback, frost risk, sprout, pollination, pest economics, worker skill and soil grading; it posts repairs and mints `L-<orderId>` (plus a straw lot) | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` | source-verified |
| The zoned settlement composes only quality x disease x sprout x excess-N x contract x pollination, with no soil-grading, malting, forage, frost, pest or worker-skill factor, no PHI violation record and no harvest summary | `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` lines ~561-567 vs `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` lines ~1367-1379, ~861-885, ~1704-1734 (see COF-03) | source-verified |
| Zoned lot ids are `L-<fieldId>-<zoneId>-<cropId>-Y<yearIndex>[-cutN]` with no order id | `src/farmbench/engine/crop-zones.ts#harvestZone` line 1392 (see COF-04) | source-verified |
| Inventory lot ids must be unique; a duplicate throws in the end-of-tick invariant sweep | `src/farmbench/engine/state/invariants.ts` (`assertUnique(state.inventory…, 'inventory lot')`) | source-verified |
| A full bin requeues the harvest with the stand intact and emits `BIN_FULL` with `enablingTool: 'sell_grain'` | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` lines ~701-737 (see COF-09) | source-verified |
| `sell_grain` is not registered; it appears only in that notice and web-client test fixtures | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; grep for `sell_grain` | source-verified |
| `store_grain`, `manage_storage` and `store_root_crop` are registered storage entries; grain storage is capacity-gated per structure, mixing-checked, wet-holding-clocked and bait/prep aware | `src/farmbench/tools/registry/storage.ts` lines ~2348, ~2410, ~2797; `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `#binMixingSpoilageShare` | source-verified |
| Drying is dry-matter conserving, capped at 5,000 bu per call (500 bu/h x 10 h), 60 C max air (35 C for dry beans), fuel-metered and once-keyed | `src/farmbench/engine/drying.ts#PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, `#MAX_DRYER_BUSHELS_PER_CALL`, `#MAX_DRYING_AIR_TEMP_C`, `#DRY_BEAN_MAX_DRYING_AIR_TEMP_C`, `#planDryerBatch`, `#dryerBatchFuelGallons` | source-verified |
| Night aging regrades stored lots in place through one shrink writer that caps cumulative loss and drops zero-quantity lots | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`; caller in `src/farmbench/engine/agronomy.ts` lines ~2194-2199 | source-verified |
| `manage_harvest` covers cart assignment, custom-crew booking, straw fate and the harvest-summary read | `src/farmbench/tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries`; `src/farmbench/engine/harvest-logistics.ts#assignGrainCart`, `#bookCustomCrew`, `#setStrawFate` | source-verified |
| `harvestToInventory` rounds every quantity to a whole number regardless of unit | `src/farmbench/engine/harvest.ts#harvestToInventory` lines ~843-846 (see COF-11) | source-verified |

## Trace

| Trace field | Result |
| --- | --- |
| Public tool / exact schema | `harvest_field` (header, combine settings, frost/mismatch overrides, `use: forage`, zone scope), `store_grain` (`lotId`, `structureId`), `store_root_crop` (lot, structure, temperature/RH, clamp fields), `manage_storage` (multi-action), `manage_harvest` (multi-action) |
| Registration / availability predicate | Single entries: harvest in `field_work`; `manage_storage` at 25, `store_grain` at 26 and `store_root_crop` at 26.5 in the storage group; harvest logistics in its own group; no livestock prerequisite |
| Handler | `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`; `src/farmbench/tools/registry/storage.ts#storageToolEntries`; `src/farmbench/tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries` |
| Engine mutation | Stand cleared, field history/summary updated, soil nutrients settled, inventory lot (and straw lot) appended, repairs posted, machinery grain tank updated, bin contents and storage quality changed |
| Scheduler / Night caller | Harvest completion runs inside the scheduler tick; Night runs `advanceStoredCropQuality`, wet-holding clocks, storage pests and co-storage risk stamps | 
| Persisted state / invariants | Unique lot ids, wet-holding clock shape, storage ids/units, harvest summary `revenue - cost = net`, daily-totals invariant |
| Observation / alert | Field status harvest readiness, predicted moisture, plow required, storage and dryer alerts; `manage_harvest` status returns summaries |
| Ledger / NAV | Harvest posts repairs; lot book value enters inventory (NAV); drying debits storage/fuel to cash; Night shrink writes down inventory |
| Exact source symbol | `src/farmbench/engine/harvest.ts#harvestToInventory`; `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest`; `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`; `src/farmbench/engine/drying.ts#estimateDrying` |
| Evidence class | source-verified |

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | Harvest, storage, root storage, harvest logistics and drying entries are registered. |
| Reachable | Pass | Opening bin + machinery allow a harvest; storage caps and dryer gates are explicit. |
| Executed | Pass | Harvest completion mints lots; storage moves them; Night ages and shrinks them. |
| Effective | Partial | Zoned harvest omits value factors, PHI recording and the harvest summary ([COF-03](findings-and-fixes.md#cof-03)). |
| Observable and recoverable | Partial | Status and alerts exist, but `BIN_FULL` names an unregistered tool ([COF-09](findings-and-fixes.md#cof-09)). |
| Settled and durable | Partial | Repairs and lot book value post; duplicate zoned lot ids can throw ([COF-04](findings-and-fixes.md#cof-04)); unit rounding loses mass ([COF-11](findings-and-fixes.md#cof-11)). |
| Repeatable and economical | Partial | Second harvest of the same crop in one zone/year is not id-safe. |

## Stage findings

- [COF-03](findings-and-fixes.md#cof-03) (High): zoned harvest omits whole-field
  pricing factors, PHI recording and the harvest summary.
- [COF-04](findings-and-fixes.md#cof-04) (High): zoned harvest lot id is not
  order-unique.
- [COF-09](findings-and-fixes.md#cof-09) (Medium): `BIN_FULL` enables a
  non-existent tool.
- [COF-11](findings-and-fixes.md#cof-11) (Low): whole-number rounding for every
  unit.
