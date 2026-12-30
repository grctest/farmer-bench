# Gate 2 — Immediate and stateful

## Verdict

**Pass** — every required asset and the engine drying procedure has a first persisted mutation; no required immediate effect is display-only. Evidence class `source-verified`.

## Per-asset coverage matrix

All cells are explicit decisions for this audit; `–` means "not applicable in source".

| Asset / id | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Hopper bin `grain_bin_hopper` | `store_grain` sets `storageStructureId` + bin-entry quality + wet clock; `enter_bin` writes `grainTemperatureC`/`grainHumidityPct`; storm/flood writes `condition`/`resale`/`failed`; explosion writes condition/lot loss/`smoke_damaged`. | Night shrink: wet-bin 0.001/h (24 h cap) or unprepped bin 0.001/day; heating 0.002/day; mycotoxin risk; `ageStoredGrainGradesNight`; prep multiplier 0.6/0.45/1.0. | Co-stored lots share air (risk indexes, +6 h heating contagion, explosion damage), shared failing structure raises all resident lots' spoilage 1.25x. | Stored on `inventory` and `structures`; canonical state omits absent optionals; survives phase/tick/year except `binPrepStampMatchesYear` resets prep at year change. | `get_storage_status`, `get_bin_safety_status`, `buildObservation` storage slice; Night `WET_HOLDING_LIMIT`/`SILO_HEATING`/`STORAGE_DUST_WARNING`/`STORAGE_EXPLOSION`/`STORAGE_PEST_SPREAD` notices. | `manage_storage aerate` (120c/h utilities + 24h cap), `dry_batch` (catalog fee + fuel + shrink), `move` (isolation 500c), `prep_bin` (2,500c), `bait` (4,000c), `clean_bin` (7,500c), `repair_structure`, `repair_infrastructure_asset`. | `effectiveGradeForLot` → `settledLotPriceCents`; `sell_structure` at recorded cost basis × condition minus 3% + transport; `structureNavBasisCents` + condition write-down. | Ledger pairs `storage`/`utilities`/`losses`/`inventory`/`repairs` → `cash` or `accounts_payable`; `computeNav` inventory + structures; structure sale one balanced posting. |
| Grain bin asset `grain_bin` | `inspectInfrastructureAsset` sets last-inspected stamps and, on failure, `failed: true` + `conditionPct - 15`; storm/flood reduces condition and may set `failed`; explosion does the same. | `failedStorageSpoilageFactor` 1.25 on linked lots; `advanceInfrastructureNight` retries failure each Night after due day 160; overdue days grow. | Failed linked asset raises all lots in `grain_bin_hopper`; `store_grain` refuses `STRUCTURE_FAILED`; service derates fan/aeration precondition. | `extendedSystems.infrastructure.assets` persists across tick/year; failure notice once per asset per year; repair clears. | Night `INFRASTRUCTURE_INSPECTION_DUE`, `INFRASTRUCTURE_FAILED`, kind code; `get_infrastructure_status`; storage slice `inspectionDue`. | `inspect_infrastructure_asset` (seed) and `repair_infrastructure_asset` 71,250¢; `repair_structure` via construct work order. | Failed asset carries one repair-cost NAV write-down (`infrastructureAssetNavValueCents`); linked structure carries condition write-down. | Repairs debit `repairs` and credit `cash`; no double charge because repair no-ops at full condition. |
| Silo asset `silo` | Same inspect/repair/failure path, independent due day 210; `store_grain`/`move` accept silo capacity; silo failure feeds `failedStorageSpoilageFactor` for its linked structure. | Silo heating risk uses the lot's moisture, 25 °C provisional warm grain and wet hours; loss 0.002/day; oilseed thresholds 15%/15 °C/12 h. | Heating contagion +6 wet hours to non-heating co-residents; co-storage mycotoxin uplift. | Same durable seams as `grain_bin`; independent `lastInspected*` clocks. | `SILO_HEATING`, `STORAGE_HEATING_CONTAGION`, `STORAGE_DUST_WARNING`; `get_storage_status`. | `manage_storage aerate` (clears wet clock only when moisture ≤ profile safe max), `dry_batch`, `move`; repair. | Same grade/moisture gate; buyer refusal on severe moisture. | Night `heating` ledger realization (`postMarketRealizedLoss`), quantity/value reduce. |
| Engine drying procedure (no machine id) | `dry_batch` immediately writes shrunk `quantity`, `moisturePct`, re-priced `valueCents`, binary `grade`, `heatDamageApplied`/`heatDamageShare`, `dryingFeePaidCents`, `dryer.fuelGallonsAvailable`, `dryingBatches`, ledger. | Wet overflow keeps wet clock; storage-quality aging clock resets on dried slice; `estimateDrying` shrink is dry-matter-preserving. | Overflow remains wet in same lot; capacity-capped batch affects the whole blended lot's moisture/grade; dry-bean overheat changes grade for every buyer. | `dryingBatches` bounded 24; `heatDamageApplied` stamp prevents repeat haircut; `dryer` fuel persists. | `get_storage_status`; `manage_storage estimate`; `SILO_HEATING`/`WET_HOLDING_LIMIT` continue for overflow; `bin safety` risk readout. | `dry_batch` catalog midpoint fee + metered fuel; `refuel_dryer` at delivered fuel price; `set_drying_temp` capped; `serviceDryer` unavailable (F-01). | `effectiveGradeForLot` reads persisted grade + moisture + co-storage risk; `settledLotPriceCents` caps payable at grade-adjusted market quote. | Fee `storage`, fuel `fuel_expense` → `cash`; batch once-keys `dryerBatchFeeOnceKey`/`dryerBatchOnceKey`; NAV uses re-priced lot value. |

## Immediate-effect evidence

| Effect | State field(s) | Source (all `source-verified`) |
|---|---|---|
| Wet/hot fill starts clock and quality | `inventory[].storageStructureId`, `...wetHoldingHours`, `...wetHoldingLimitHours`, `...storageQuality` | `src/farmbench/tools/registry/storage.ts#store_grain`; `src/farmbench/engine/storage-logistics.ts#wetHoldingClockAtHarvest`; `drying.ts#withWetHoldingClockAtHarvest` |
| Prep / bait / clean / entry stamps | `lastBinPrepYearIndex/Day`, `binBaited`, `pestPopulation`, `lastPestBait*`, `lastDustSweep*`, `binEntries`, `grainTemperatureC/HumidityPct` | `storage.ts#prepBin`, `#baitStoragePests`, `#cleanStorageStructure`, `#recordBinEntry` (called by `bin-entry.ts#performBinEntry`) |
| Drying | `quantity`, `moisturePct`, `valueCents`, `grade`, `heatDamageApplied`, `dryingFeePaidCents` | `src/farmbench/tools/registry/storage.ts#dryBatch`; `drying.ts#dryGrainLot` |
| Aeration | `moisturePct`, `quantity`, `valueCents`, `grade`, `lastAerationAir`, `aerationFanHours*` | `drying.ts#aerateGrainLot`; `storage-logistics.ts#withAerationMetadata` |
| Failure / condition | `conditionPct`, `failed`, `failedYearIndex/Day`, `condition`, `resaleValueCents`, `stormDamagePct` | `infrastructure-assets.ts#inspectInfrastructureAsset`, `#applyStructureWeatherDamage`, `#applyFloodAssetExposure`, `#applyStorageExplosion` |
| Structural sale / repair | `structures` removal, `extendedSystems.infrastructure.assets` removal, `ledger` | `tools/registry/structures.ts#sell_structure`; `infrastructure-assets.ts#repairInfrastructureAsset` |

## Gate record

| Field | Evidence |
|---|---|
| Public tool/action and schema | `store_grain`; `manage_storage` (`prep_bin`, `enter_bin`, `dry`, `aerate`, `move`, `bait`, `clean_bin`, `set_drying_temp`, `refuel_dryer`); `inspect_infrastructure_asset`; `repair_infrastructure_asset`; `repair_structure`; `protect_flood_assets` |
| Registration / availability predicate | `storage.ts#storageToolEntries`, `infrastructure.ts#infrastructureToolEntries`, `machinery-repair.ts#repairToolEntries`; M/A/E mutators, storage domain active on standard structures |
| Handler | `store_grain` inline; `manage_storage` dispatch; infrastructure handlers |
| Engine mutation | `storageQualityAtBinEntry`, `wetHoldingClockAtHarvest`, `dryGrainLot`, `aerateGrainLot`, `transferGrainLot`, `inspectInfrastructureAsset`, `repairInfrastructureAsset` |
| Scheduler / Night caller | `runTick` → `markets`/`scheduler` (Night shrink, infrastructure night tail, pests) and `events` (weather/flood) |
| Persisted state | `inventory`, `structures`, `extendedSystems.infrastructure.assets`, `binEntries`, `dryer`, `ledger`, `notices`, `safety` |
| Observation / alert | storage slice, `get_storage_status`, `get_bin_safety_status`, `get_infrastructure_status`, Night notices |
| Recovery action | prep, bait, clean, aerate, dry, move, refuel, inspect, repair, flood-protect |
| Buyer / disposal gate | `assertLotSaleable`, `lotGradeHoldQuarantineBlock`, `effectiveGradeForLot`, `settledLotPriceCents`, `refusedLotDisposal` |
| Ledger / NAV settlement | `postLedgerEntry` / `postOnceKeyedLedgerEntry`; `computeNav` |
| Exact source symbol and evidence class | `storage.ts#store_grain`, `#dryBatch`; `drying.ts#aerateGrainLot`; `infrastructure-assets.ts#applyStorageExplosion`; `source-verified` |

## Gate decision

- Immediate and stateful: **Pass** for all required assets and drying procedure; first effects persist in canonical `FarmState` and are not merely calculated.
