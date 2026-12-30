# Gate 1 — Triggerable and reachable

## Verdict

**Partial.** Most storage, drying, failure, explosion, combustion, entry-binding and co-storage paths are reachable through public tools and the Night scheduler. Two prompt-critical failure classes are **not** fully reachable through the public boundary: the dryer-service derate/repair path (`dryerServiceAdjustedBatch`, `serviceDryer`) has no caller, and pest contamination is enforced only at `haul_load` rather than at every sale outlet.

## Public surface and wiring

| Item | Evidence (all `source-verified`) |
|---|---|
| Public tool/action + schema | `manage_storage` (`estimate`, `prep_bin`, `enter_bin`, `dry`, `dry_batch`, `aerate`, `move`, `set_drying_temp`, `refuel_dryer`, `bait`, `bin_prep_status`, `clean_bin`, `assign_bin_observer`); `store_grain`; `inspect_infrastructure_asset`; `repair_infrastructure_asset`; `get_bin_safety_status`; `get_storage_status`; `build_structure`; `sell_structure`; `repair_structure`; `protect_flood_assets`; `get_infrastructure_status`; `get_structure_status`. |
| Registration / availability | `src/farmbench/tools/registry/storage.ts#storageToolEntries`, `infrastructure.ts#infrastructureToolEntries`, `machinery-repair.ts#repairToolEntries` (spread into `machinery.ts#machineryToolEntries`), `structures.ts#structuresToolEntries`. `availableToolsForState` gates by phase (M/A/E for mutators, `*` for reads) and active storage domain (opening has structures). |
| Handler → engine mutation | `store_grain` writes `storageStructureId`, `storageQualityAtBinEntry`, wet clock and rejects failed/over-cap/mixed bins. `manage_storage` dispatches to `prepBin` → prep stamp; `baitStoragePests` → pest population/stamp; `cleanStorageStructure` → dust sweep; `performBinEntry` → `grainTemperatureC`/`grainHumidityPct` + `binEntries`; `dryBatch` → `dryGrainLot`; `aerateStorage` → `aerateGrainLot`; `moveStorageLot` → `transferGrainLot`; `inspectInfrastructureAsset`; `repairInfrastructureAsset`. |
| Scheduler / Night caller | `runTick` (`src/farmbench/engine/tick.ts#runTick`) canonical order: `markets` runs `advanceWetHoldingClocks`, Night shrink, `ageStoredGrainGradesNight`, `applyCoStoredRiskIndexesNight`; `scheduler` runs `runNightAutomations` → `advanceInfrastructureNight` → `applyStorageNightTail` (dust, `applyStorageExplosion`, `applyStorageCombustionNight`, `advanceStoragePestsNight`); `events` runs `applyStructureWeatherDamage` and `applyFloodAssetExposure`. |
| Persisted state | `inventory[].storageStructureId`, `moisturePct`, `wetHoldingHours/Limit`, `storageQuality`, `coStoredMateRiskIndexes`, `grainTemperatureC`, `pestContaminated`, `lastAerationAir`, `aerationFanHours*`, `heatDamageApplied`; `structures[].lastBinPrepYearIndex/Day`, `binBaited`, `pestPopulation`, `lastPestBait*`, `condition`, `resaleValueCents`; `extendedSystems.infrastructure.assets[].failed`, `dueDay`, `lastDustSweep*`, `lastFloodDamage*`, `floodProtected`; `extendedSystems.binEntries`; `extendedSystems.binEntrySafety`; `safety.incidents`; `dryer`; `ledger`; `notices`. |
| Observation / alert | Night notices `WET_HOLDING_LIMIT`, `SILO_HEATING`, `STORAGE_HEATING_CONTAGION`, `STORAGE_DUST_WARNING`, `STORAGE_EXPLOSION`, `STORAGE_ENTRY_REFUSED`, `STORAGE_PEST_SPREAD`, `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_INSPECTION_DUE`, `STRUCTURE_STORM_DAMAGE`, `FLOOD_ASSET_DAMAGE`; Observed storage slice via `grainStorageView` / `buildObservation`; `get_storage_status`, `get_bin_safety_status`, `get_infrastructure_status`. |
| Recovery action | `manage_storage aerate` / `dry_batch` / `move` / `prep_bin` / `bait` / `clean_bin` / `refuel_dryer` / `set_drying_temp`; `store_grain`; `inspect_infrastructure_asset`; `repair_infrastructure_asset`; `repair_structure`; `protect_flood_assets`. `serviceDryer` is **not** reachable. |
| Buyer / disposal gate | `assertLotSaleable` (severe moisture), `lotGradeHoldQuarantineBlock` (hold/quarantine/unsound/refusal), `effectiveGradeForLot` (mycotoxin/co-storage), `storagePestBuyerGate` (haul completion only — F-02), `lienSaleStatusForLot`, `buysell` refusal and `refusedLotDisposal`. |
| Ledger / NAV settlement | `postLedgerEntry` / `postOnceKeyedLedgerEntry` for storage, utilities, repairs, losses, inventory, accounts_payable, labor, fuel_expense; `computeNav` includes inventory/structures/infrastructure and environmental write-downs. |
| Evidence class | `source-verified` throughout. |

## Required failure-class reachability

| Failure class | Required attempt | Reachable? | Source evidence |
|---|---|---|---|
| Breakdown | Aeration/dryer capacity failure; batch caps bind | **Partial** | `planDryerBatch` cap `MAX_DRYER_BUSHELS_PER_CALL` (5,000 bu) → `CAPACITY_EXCEEDED`; `aerateGrainLot` fan/structure preconditions; `dry_batch` refuses `DRYER_BROKEN` if a persisted dryer is out of service. No public writer creates an out-of-service dryer and `serviceDryer` is uncalled (F-01). |
| Misuse | Wet/hot fill, overfill, skip prep, wrong air | **Yes** | `store_grain` starts wet clock (`wetHoldingClockAtHarvest`), `UNSAFE_STORAGE` over capacity, `binPrepSpoilageMultiplier` unprepped 1.0, `aerateGrainLot` rewetting-risk hold and fan charge. |
| Wrong configuration | Capacity-unit mismatch, omitted clock, forged grade/moisture | **Yes** | `store_grain` / `moveStorageLot` require bushel structure; `manage_storage estimate` caller moisture is estimate-only; `dry_batch` echoes ignored `rateCentsPerBu`/`dryingTempC`/`capacityBuPerHour`; order/grade keys are never read by mutators. |
| Contamination | Moisture spread, pest/rodent, prior crop | **Partial** | `binMixingDecision` blocks spread >2 pts on store/move; `advanceStoragePestsNight` spreads at population ≥40; `TRAILER_CARRYOVER_BLOCKED` for prior product. Pest refusal only gates haul (F-02). |
| Fire / explosion | `STRUCTURE_DAMAGE_EVENT_IDS` `fire`, `applyStorageExplosion`, combustion | **Yes** | `events.ts` applies `fire` to structures/assets; Night dust tail calls `applyStorageExplosion` at dust load ≥60; `applyStorageCombustionNight` adds co-storage heat + bale spread; `authorizeStorageEntry` refusal notice. |
| Spill | Leakage from failed structure, containment cost | **Partial** | No grain-spill state seam exists; `cleanStorageStructure` is a dust sweep, not spill containment. Shrink alone is not treated as spill. No invented spill claimed. |
| Structural | Wall/foundation/roof/silo failure, safe gating, repair | **Yes** | `applyStructureWeatherDamage`/`applyFloodAssetExposure` reduce condition and set `failedAssetStamp`; `failedStorageSpoilageFactor` 1.25; `store_grain` refuses `STRUCTURE_FAILED`; `repairInfrastructureAsset`/`repair_structure` priced. |
| Safety | Crust/O2/entry gates, exposure, heated-grain burns | **Yes** | `binEntryAllowed` + `authorizeStorageEntry` (oxygen/harness/observer + dust refusal), `recordSafetyIncident` 5,000c, `BIN_DUST_FIRE_LOSS` on allowed entry over 60. |

## Gate decision

- Triggerable and reachable: **Partial** — technical defects F-01 (dryer service), F-02 (pest outlet bypass), F-03 (repeated bin-entry loss). Worst-case chains otherwise terminate in bounded states.
