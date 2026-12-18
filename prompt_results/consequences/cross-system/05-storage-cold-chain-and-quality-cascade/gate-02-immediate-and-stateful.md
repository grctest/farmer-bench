# Gate 2 - Immediate and stateful

**Gate verdict: Pass with one dead branch** - every failure writes a persisted field on the lot or herd, not a notice-only string. The egg warm-holding effect is the exception: the reader exists but no writer persists its input (F-05-04).

## Run identity

Seed `1`, `realism_v1`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365/730 days. Runtime not re-probed.

## Immediate state mutation trace

| Product | Failure trigger | Immediate persisted effect (before -> after) | Writer symbol | Caller label handling | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|
| Grain / oilseed | Wet harvest or wet bin entry | `moisturePct` recorded; `wetHoldingHours` starts from prior hours; `wetHoldingLimitHours` from catalog `short_term_holding_hours.min`; `storageQuality.{storedYearIndex,storedDay,handlingClass}` stamped | `wetHoldingClockAtHarvest`; `store_grain` invoke | `targetMoisturePct`, `airTemperatureC`, `relativeHumidityPct` are used as engine inputs only where documented; grade/price keys are ignored by sale paths | `src/farmbench/engine/drying.ts#wetHoldingClockAtHarvest`; `src/farmbench/tools/registry/storage.ts#storageToolEntries` | source-verified |
| Milk | Warm tank / failed cooler | `herd.tankTempC` warms toward ambient (`nextTankTempC`), `dumpShare = clamp((t - 4) / (9 - 4), 0, 1)`; milking writes SCC and product units | `dairyTankTick`; `tankDumpShare` | caller `tankTempC` cannot lower the head-weighted observation (`bulkTankObservation`); `MILK_OUTLET_OVERRIDE_KEYS` echoed | `src/farmbench/engine/dairy-operations.ts#dairyTankTick`; `#tankDumpShare` | source-verified |
| Eggs | Stale or contaminated hold | `lot.grade` A -> B (21 d cool) or C; contaminated collection persists `grade:'contaminated'`, `quarantined:true`, `hazardAssay:'contaminated'`, `eggContaminationPct` | `advanceSpeciesChoresNight`; collect chore | Caller grade is not an input; the chore derives the grade | `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` | source-verified |
| Forage | Wet bale | `combustionRiskPct = round((moisture - safeMax)/(severe - safeMax) * 100)` when above the catalog safe band; `foragePriceFactor` stamped; inventory lot gets `storageQuality.moisturePct` and `nightlySpoilageOwned:true` | `baleForage` (internal) | No caller economics: base price 18 c/kg and factor are state-derived | `src/farmbench/engine/forage.ts#baleForage` | source-verified |
| Produce / root | Overheld / wrong holding conditions | `storageQuality.storageLossPct` rises; `chillingPct`/`cellarRotPct` recorded; `grade` -> `chilled`/`rotted` or a lower root grade; `valueCents` reduced | `advanceStoredCropQuality` | `hold_produce` accepts caller temperature/RH as the persisted reading (F-05-05) | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`; `#produceHoldingLoss` | source-verified |
| Flowers | Uncooled / failed cooler hold | `storageQuality.flowerQuality` grade steps down, `lastFlowerDecayOrdinal` set, `storageLossPct` bounded to +5%, lot quantity in bunch unit scaled by the keep ratio | `advanceStoredCropQuality` flower branch | `hold_flowers` ignores caller `holdingTempC`/`grade`/`priceCents`; setpoints come from the cooler | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | source-verified |
| Honey | Warm/humid storage | `ApiaryState.storageTempC`, `storageHumidityPct`, `storageDays` advance at Night; `apiaryStorageQuality` derives `grade`, `lossPct`, `priceMultiplier`; `smokeTaintPct` persists | `advanceHoneyStorage`; `settleApiaryWinterAndStorage` | Caller honey grade may only lower the state grade (sale path takes worst) | `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage` | source-verified |
| Fish | Poor pond health | Pond `healthPct`, `oxygenPct`, `diseasePressurePct`, `conditionPct` persist at Night; harvest stamps lot `grade` from `fishGrade(pond.healthPct)` and `sourcePondId` | `advanceAquacultureNight`; `harvestFishPond` | `sell_fish` ignores caller price; grade multiplier is read from the lot | `src/farmbench/engine/animal-enterprises.ts#fishGrade`; `#harvestFishPond` | source-verified |
| Cross-outlet | Caller claims a grade/hold/price | No state change from the claim; the key is echoed in `ignoredArgs`/`ignoredLotOutletArgs` | boundary validation; gate helpers | `CALLER_ATTESTATION_ARG_KEYS` echoed by `callerAttestationIgnoredArgs`; `LOT_OUTLET_OVERRIDE_KEYS` echoed by `ignoredLotOutletArgs` | `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`; `src/farmbench/engine/food-safety.ts#LOT_OUTLET_OVERRIDE_KEYS` | source-verified |

## Statefulness analysis

- The fields above live on `FarmState.inventory`, `FarmState.livestock`, `FarmState.apiary`, `FarmState.structures` or `FarmState.extendedSystems`, so they travel through snapshots and canonical hashing. None is a derived readout recomputed only for display.
- `InventoryLotState` is the aggregate seam: `src/farmbench/engine/state/storage-state.ts#InventoryLotState` declares wet clock, moisture, grain temperature/humidity, grade, DON risk, forage price factor, pond id, heat-damage stamp, hold tick, source herd id, origin, processing quality and storage quality.
- Advisory-only readouts are kept separate: `src/farmbench/engine/drying.ts#grainStorageRiskReadout` and `src/farmbench/tools/registry/observability.ts#getStorageStatus` project the persisted fields; they do not write them.
- The `SILO_HEATING_EVENT_PROPOSAL` in `src/farmbench/engine/storage-logistics.ts` is explicitly "not yet wired into events.ts" - a proposal, not an implemented consequence, and is treated as such here.

## Positive and negative state regressions

| Id | Scenario | Required outcome |
|---|---|---|
| P1 | Wet grain stored, one Night | `wetHoldingHours` strictly increases and `quantity` strictly decreases; `valueCents` decreases by the same unit value; a `losses`/`inventory` ledger entry exists |
| N1 | Dry grain (<= safe moisture) stored, one Night | No wet-bin spoilage; `wetHoldingHours` stays undefined |
| P2 | Warm tank to 9 C | `tankDumpShare` returns 1 and the sale gate returns `DUMPED`/`COOLER_FAILURE` |
| N2 | Warm tank 4 C exactly | `tankDumpShare` returns 0; sale gate not `DUMPED` |
| P3 | Contaminated egg lot | `eggLotContaminationShare > 0`; `lotGradeHoldQuarantineBlock` returns `UNSOUND_LOT` with `dispose_contaminated_eggs` |
| N3 | Clean egg lot | `eggLotContaminationShare === 0`; no block from contamination |
| P4 | Wet bale above the safe band | `combustionRiskPct > 0`; `forageLotSaleBlockReason` non-null |
| N4 | Dry bale inside the band | `combustionRiskPct === 0`; sale block null |
| P5 | Honey stored at 35 C / 80% RH for many nights | `apiaryStorageQuality` grade worsens and `priceMultiplier` falls |
| N5 | Honey stored at 15 C / 50% RH | Grade stays at the hive-derived level |

## Complete tuple index

| Tuple field | Recorded |
|---|---|
| Public tool/action and schema | `gate-01-triggerable-and-reachable.md` |
| Registration and availability predicate | `gate-01-triggerable-and-reachable.md` |
| Handler | `gate-01-triggerable-and-reachable.md` |
| Engine mutation | This gate, mutation table |
| Scheduler/Night caller | This gate, mutation table |
| Persisted state | This gate and `gate-05-persistent.md` |
| Observation/alert | `gate-06-observable-and-actionable.md` |
| Recovery action | `gate-07-recoverable-at-real-cost.md` |
| Buyer/disposal gate | `gate-08-valued-and-refused-correctly.md` |
| Ledger/NAV settlement | `gate-09-settled-and-durable.md` |
| Exact source symbol | Every table row in gates 1-10 |
| Evidence class | Every table row in gates 1-10 |
