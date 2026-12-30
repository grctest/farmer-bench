# Stage 5 — Harvest and storage

**Scope:** `harvest_field` -> grade/moisture/dockage -> `store_grain` / `manage_storage` /
`store_root_crop`; drying capacity, bin preparation, spoilage, optional `manage_harvest`;
integer lot quantities, unit conversions, provenance, storage caps and Night quality changes.

**Frame:** `realism_v1`, `standard`, 365 days; no probe.

## Evidence matrix

| Capability | Public tool/action & schema | Registration & availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Harvest settlement | `harvest_field` (stage 3) | `fieldWorkToolEntries` order 17, phase `*` | `createHarvestWorkOrder` -> `applyHarvestCompletion` | `harvestToInventory` creates lot with rounded whole quantity, catalog unit, `grade`, `moisturePct`, `testWeight`, `valueCents`, `harvestReport`; nutrient export; `harvestSummaries` upsert | scheduler completion; Night `advanceAgronomy` closes `q_day` | `state.inventory` lot; `field.cropStand` cleared; `fieldHistory` row; `harvestSummaries`; `assertHarvestSummaryState` | `CROP_NOT_MATURE`, `FIELD_NOT_TRAFFICABLE`, `BIN_FULL` (name `sell_grain` wrong, CRO-08); harvest report `explain` on field observation | harvest cost terms in lot/book value; no cash until sale | `engine/harvest.ts#harvestToInventory`, `#harvestGrade`, `#drydownMoisture`; `crop-completion-harvest.ts#applyHarvestCompletion`; `harvest-summary.ts#upsertHarvestSummary` | source-verified |
| Moisture / drydown | engine: `estimateHarvestMoisture`, `estimateFieldHarvestMoisturePct`, `estimateCalibratedHarvestMoisturePct` | — | — | `moistureCoupledHarvestLossPct`, `excessNitrogenHarvestOverlay`, `harvestTestWeightLbPerBu`, `publishedTestWeightBandForCrop` | agronomy / harvest completion | lot `moisturePct`, `testWeight`; harvest summary | 7-day `predictedHarvestMoistureFor` in `get_field_status` (ignores `state.climate`, CRO-09) | moisture dockage at sale | `engine/crop-completion.ts#estimateHarvestMoisture`; `harvest-moisture.ts`; `crop-quality.ts#publishedTestWeightBandForCrop` | source-verified |
| Drying | `manage_storage` actions `dry`/`dry_batch`, `set_drying_temp`, `refuel_dryer`, `estimate` | `storageToolEntries` order 25, phase `M/A/E` | `manage_storage` switch -> `dryGrainBatch` | `planDryerBatch` (capacity `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, `MAX_DRYER_BUSHELS_PER_CALL`, overflow); `effectiveDryingAirTempC` from persisted dryer; `dryGrainLot` conserves dry matter; fuel + commercial fee; `heatDamageShare` between crop ceiling and drying temp | `recordFinishedDryingBatch` records accepted batches; standing night drying rule runs from `engine/automation-effects.ts`; `applyCoStoredRiskIndexesNight` runs in `engine/market-system.ts` | `state.dryer.airTemperatureC` (clamped 60 C, dry bean 35 C via `setDryingAirTempC`); `dryingBatches`; lot moisture/value; ledger | `ALREADY_DRY`, `NO_DRYER_FUEL`, `INSUFFICIENT_FUNDS`, `UNSUPPORTED_GRAIN`; `dryingTempSource: persisted_dryer_state`; note `set_drying_temp` returns `enablingTool: 'dry_batch'` (CRO-08) | fuel and fee post once behind `dryerBatchOnceKey`; `fuel`/`drying` ledger | `engine/drying.ts#planDryerBatch`, `#dryerBatchFuelGallons`, `#dryGrainLot`, `#MAX_DRYING_AIR_TEMP_C`, `#setDryingAirTempC`; `registry/storage.ts#storageToolEntries` | source-verified |
| Grain storage | `store_grain` (`lotId`, `structureId`) | `storageToolEntries` order 26, phase `M/A/E` | inline | requires grain/oilseed handling profile + bu capacity; oilseed lb -> bu conversion on test-weight basis; `storageCapacityAvailable` gate; `transferGrainLot`; bin-entry quality record | Night `advanceWetHoldingClocks`, `advanceStoragePestsNight`, `applyStorageCombustionNight` | lot `storageStructureId`, `storageQuality`, `storedDay`, `handlingClass`; structure occupancy | `UNSAFE_STORAGE` with `storageCapacityWorkOrderBlock`, `NON_GRAIN_STORAGE_PROFILE`, `STRUCTURE_FAILED`; aeration alert on `get_storage_status` | handling fee at haul; storage spoilage in value | `engine/storage-logistics.ts#storageCapacityAvailable`, `#transferGrainLot`; `registry/storage.ts#storageToolEntries` | source-verified |
| Root storage | `store_root_crop` (`lotId`, `structureId`, `temperatureC`, `relativeHumidityPct`, `clampCondition`, `clampHoldDays`) | `storageToolEntries` order 26.5, phase `M/A/E` | inline | requires root handling class + `root_crop` flag, unit cwt/t/short_ton, `storageQuality` curing record; cellar T/RH; clamp condition admits warm/wet/frozen; clamp hold 10-30 days | Night root rot / `rootFrostExposureLossPct` | lot storage record; structure occupancy | `NON_ROOT_CROP`, `INVALID_ROOT_UNIT`, `NO_ROOT_QUALITY`, `INVALID_CLAMP_HOLD_DAYS`; ignore caller `frostProtection` | no immediate sale; decay at Night | `registry/storage.ts#storageToolEntries`; `engine/crop-quality.ts#potatoCureOutcome` | source-verified |
| Storage quality / spoilage | `manage_storage` (`aerate`, `move`, `prep_bin`, `bait`, etc.) and Night passes | `storageToolEntries` order 25 | `manage_storage` switch | `aerateGrainLot` state-derived air (weather + phase), fan-hour cap; `binMixingSpoilageShare`, `siloHeatingRisk`, `storagePestNightGrowth`, `mycotoxinRiskIndex`, `effectiveGradeForLot`, `coStoredContagionUplift` | `market-system.ts#createMarketSystem` stamps `applyCoStoredRiskIndexesNight`; night pass runs spoilage | `lot.storageQuality`, `mycotoxin` derived at read, `coStoredMateRiskIndexes`, `dryingBatches` | `get_storage_status` with `grainTemperatureC`, `airSource`, aeration alert naming `manage_storage`; `manage_storage` echo `ignoredArgs` | `site`/storage cost postings where applicable | `engine/storage-logistics.ts`; `engine/drying.ts#aerateGrainLot`, `#effectiveGradeForLot` | source-verified |
| Harvest logistics | `manage_harvest` (`grain_cart`, `custom_crew`, `straw_fate`, `status`) | `harvestLogisticsToolEntries` order 115.1, phase per entry | `harvestLogisticsToolEntries` | `assignGrainCart` starvation estimate; `bookCustomCrew` 45,000c/day with non-overlap; `setStrawFate`; `status` returns `harvestSummaries` | advisory seam; no scheduler replacement | `harvestLogistics` records (bounded 8/12); straw fate on field | alerts name `manage_harvest`; `SLOT_FULL`, `CUSTOM_CREW` gates | `contractor_expense` debit for crew | `tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries`; `engine/harvest-logistics.ts` | source-verified |

## Trace

1. **Exposed.** Each harvest/storage tool has one registry entry, a closed schema and phase
   gating (`storage` `M/A/E`, `harvest_field` `*`, `manage_harvest` per entry). `manage_storage`
   exposes its full action list in its description and dispatches all of them.
2. **Reachable.** Storage needs only a lot, an installed bushel/root structure and, for root
   crops, a persisted curing record. `store_grain` checks `failedStorageSpoilageFactor` and
   capacity before mutation; `store_root_crop` checks handling class, unit and quality. No
   cash gate blocks drying beyond the fuel/price actual cost.
3. **Executed.** `harvestToInventory` rounds the quantity to a safe integer (`Math.round`),
   uses the catalog unit and validates `valueCentsPerUnit`, `grade`, moisture and test weight;
   `harvestGrade` and `harvestQualityOverlay` derive grade from persisted stand quality and
   `publishedTestWeightBandForCrop`. `dry_batch` ignores caller temperature/exposure and uses
   `effectiveDryingAirTempC`; `planDryerBatch` caps accepted bushels at
   `capacityBuPerHour * availableHours` (hard max 5,000 bu); dry matter is conserved.
   `setDryingAirTempC` is the only writer of the persisted dryer setpoint and clamps to the crop
   ceiling (60 C; dry bean 35 C).
4. **Effective.** Grade, moisture, test weight and mycotoxin risk feed `settledLotPriceCents`
   at sale; `effectiveGradeForLot` can force `sample`; `harvestSummaries` records revenue/cost
   per field/crop-year with an idempotency key and `assertHarvestSummaryState` checks
   reconciliation and bounds. Night wet-holding/aeration/pest/co-storage passes change lot
   quality only from persisted state.
5. **Observable and recoverable.** `get_storage_status` exposes lot quality, temperature
   source and the aeration alert; rejections include `UNSAFE_STORAGE` with shortfall and
   `STORAGE_FULL` (via `storageIntakeRuleReadout`); the `BIN_FULL` notice blocks harvest
   without consuming the stand and requeues the order. (Its `enablingTool: 'sell_grain'` is
   dead — CRO-08.)
6. **Settled and durable.** `harvestToInventory` returns a full lot; `applyHarvestCompletion`
   posts harvest costs and the harvest summary, and clears the stand. Storage capacity and
   harvest-summary invariants run in `assertStateInvariants`; `dry_batch` fuel/fee use
   once-keys.
7. **Repeatable.** Storage, drying and sale can be repeated on the next season; lots persist
   across the year boundary and the legal/lien gates still apply.

**Defects relevant to this stage:** CRO-08 (`sell_grain` BIN_FULL hint, `dry_batch`
result hint); CRO-09 (forecast lacks climate). Root-crop/potato and specialty settlement
detail is out of the persona's narrow grain loop but present in source.

**Stage verdict:** exposed, reachable, executed, effective and durable by source review.
Evidence: `source-verified`; no runtime probe.
