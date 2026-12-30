# Gate 4 — Propagating

## Verdict

**Pass (bounded)** — real coupling exists from one bad lot to co-stored lots, from a failed asset to every resident lot, and from hero lots into haul/elevator/buyer/settlement and worker/safety records. Cross-structure fire propagation and grain-spill/soil spread are not implemented; the gate is satisfied by the implemented bounded couplings, not by an absent seam.

## Propagation paths

| From | To | Mechanism and bound | Source (all `source-verified`) |
|---|---|---|---|
| One wet/heating lot | Co-resident lots in the same bin | `applyCoStoredRiskIndexesNight` stamps mates' own risk (max 16, descending); `effectiveGradeForLot` adds `min(25, floor2(peak*0.25))` → clean lot may reach `sample`. `applyStorageCombustionNight` adds +6 `wetHoldingHours` to non-heating co-residents. | `drying.ts#applyCoStoredRiskIndexesNight`, `#coStoredContagionUplift`, `#coStoredMycotoxinRisk`; `infrastructure-assets.ts#applyStorageCombustionNight`; `market-system.ts` storage block |
| Failed linked `grain_bin`/`silo` | Every lot in the linked structure | `failedStorageSpoilageFactor(state, structureId)` returns 1.25; passed as prep multiplier to `grainNightShrinkLoss` so every resident lot pays extra spoilage each Night. | `infrastructure-assets.ts#failedStorageSpoilageFactor`, `#FAILED_BIN_SPOILAGE_STEP`; `market-system.ts` |
| Dust explosion/combustion | All lots in the structure, structure condition, linked asset, incident records, third-party payable | `applyStorageExplosion` reduces every resident lot's quantity/value (≤10%), sets `grade: smoke_damaged`, reduces structure/asset condition (5–25 pts), posts 25,000¢ `accounts_payable`, records a safety incident; `applyStorageCombustionNight` adds 6 wet hours to co-residents and 5–10k bale-spread liability. | `infrastructure-assets.ts#applyStorageExplosion`, `#applyStorageCombustionNight`; `safety.ts#recordSafetyIncident` |
| Pests | Co-stored lots | At structure population ≥40 (`advanceStoragePestsNight`), all resident lots receive `pestContaminated: true`; the contaminated state persists until paid bait (`baitStoragePests`) and is read by `storagePestBuyerGate` at `haul_load`. | `storage-logistics.ts#advanceStoragePestsNight`, `#baitStoragePests`, `#storagePestBuyerGate`; `crop-haul.ts` |
| Heating lot / failed bin | Buyer refusal | `effectiveGradeForLot` drives `settledLotPriceCents`; severe moisture triggers `ELEVATOR_REJECTED`; mycotoxin/co-storage pushes to `sample`; `lotGradeHoldQuarantineBlock` refuses quarantined/unsound/refusal lots; refused lots route to `refusedLotDisposal`. | `drying.ts#effectiveGradeForLot`; `market-sale-paths.ts#settledLotPriceCents`; `elevator.ts#assertLotSaleable`; `food-safety.ts#refusedLotDisposal` |
| Stored lot | Haul / trailer / elevator / receipt | `haul_load` reserves quantity, blocks `TRAILER_CARRYOVER_BLOCKED` for prior product, blocks pest contamination, deducts paid quantity, and records `grainTankRemainderOf`; `settle_elevator` requires an elevator haul and applies grade/moisture/shrink. | `crop-haul.ts`; `tools/registry/logistics.ts#settle_elevator` |
| Structure/explosion | Workers / safety | `recordSafetyIncident` increments `safety.incidents`, files `SAFETY_INCIDENT`, posts 5,000¢ `professional_fees`; `authorizeStorageEntry`/`performBinEntry` binds oxygen/harness/standby-observer; `assign_bin_observer` requires an available hired worker; `binEntryAllowed` denies crusted grain. | `safety.ts#recordSafetyIncident`; `bin-entry.ts#resolveBinEntrySafety`, `#performBinEntry`; `tools/registry/storage.ts#assignBinObserver` |
| Failed structure / asset | Farm ledger and NAV | `applyStructureWeatherDamage` writes down structure/asset condition and resale; `applyFloodAssetExposure` likewise; `computeNav` reflects both the structure write-down and `infrastructureAssetNavValueCents`; repair debits `repairs`. | `scoring.ts#computeNav`; `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` |

## Bounds on propagation

- `applyStorageExplosion` iterates only `lotsInStructure` for the affected structure and only updates the linked infrastructure asset; no neighboring structure is damaged.
- `applyCoStoredRiskIndexesNight` commits at most `MAX_CO_STORED_MATE_RISK_INDEXES = 16` mate indexes per lot; a lot cannot amplify itself (`id` excluded).
- `advanceStoragePestsNight` updates only structures with resident lots and skips `L`-capacity fuel tanks.
- `settleLimitOrdersNight` sells only saleable lots and never substitutes for a named missing lot; it does not propagate to another lot.
- No grain-spill / soil / water spread state exists; the audit does not infer a spill from shrink alone.

## Gate record

| Field | Evidence |
|---|---|
| Public tool/action and schema | `manage_storage` (`move`, `aerate`, `dry_batch`, `bait`), `store_grain`, `haul_load`, `settle_elevator`, `assign_bin_observer`, `enter_bin` |
| Registration / availability predicate | `storage.ts#storageToolEntries`; `logistics.ts#logisticsToolEntries`; `infrastructure.ts`; phase/state gates |
| Handler | `moveStorageLot`, `baitStoragePests`, `performBinEntry`, `haul_load`, `settle_elevator` |
| Engine mutation | `applyCoStoredRiskIndexesNight`, `applyStorageCombustionNight`, `failedStorageSpoilageFactor`, `advanceStoragePestsNight`, `applyStorageExplosion` |
| Scheduler / Night caller | `markets` Night co-storage/grade; `scheduler` Night tail; `events` weather/flood |
| Persisted state | `coStoredMateRiskIndexes`, `pestContaminated`, `failed`, `conditionPct`, `safety.incidents`, `ledger` |
| Observation / alert | `STORAGE_HEATING_CONTAGION`, `STORAGE_PEST_SPREAD`, `STORAGE_EXPLOSION`, `SAFETY_INCIDENT`, storage slice |
| Recovery action | `move` isolation 500¢, `bait` 4,000¢, `clean_bin` 7,500¢, `repair_infrastructure_asset`, `repair_structure` |
| Buyer / disposal gate | `effectiveGradeForLot` co-storage; `storagePestBuyerGate` at haul; `assertLotSaleable`; `refusedLotDisposal` |
| Ledger / NAV settlement | `postLedgerEntry` for losses/AP/labor; `computeNav` |
| Exact source symbol and evidence class | `drying.ts#coStoredContagionUplift`, `#coStoredMycotoxinRisk`; `infrastructure-assets.ts#applyStorageExplosion`; `crop-haul.ts`; `source-verified` |

## Gate decision

- Propagating: **Pass** for implemented co-storage, failed-structure, pest, buyer, haul and worker couplings; cross-bin physical fire spread is absent by design and not treated as implemented.
