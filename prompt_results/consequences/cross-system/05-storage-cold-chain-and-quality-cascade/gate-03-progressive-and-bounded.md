# Gate 3 - Progressive and bounded

**Gate verdict: Pass** - every degradation is a compounding Night formula with an explicit clamp; no path resets a damaged lot to its original quality instantly. The only reset-shaped behaviours are documented and bounded (dryer reconditioning, post-harvest graded shelf life) or are findings (honey storage-day reset F-05-08, wet-history erase F-05-02).

## Run identity

Seed `1`, `realism_v1`, observability `full`, detail `herd`, `baseline`, `standard`, pragmatist, 365/730 days. Runtime not re-probed.

## Progressive writer and clamp trace

| Product | Progressive formula | Clamps and bounds | Night caller | Persisted accumulator | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|
| Grain / oilseed | Wet-bin spoilage is exponential: `round(q * (1 - (1 - rate)^hours) * prep)`; heating adds `grainQualityDecayBu(q,1,0.002,prep)`; grade ages from `storageLossPct` and elapsed days; mycotoxin `min(100, wetness*warmth*hours*coefficient)` composed with DON | `WET_BIN_SPOILAGE_RATE_PER_HOUR = 0.001`; prep multiplier 0.45-1.0; storage-sensitive x1.25; mycotoxin 0-100, sample at >= 50; `storageLossPct` <= 0.95; co-storage uplift <= 25 points | `src/farmbench/engine/market-system.ts#createMarketSystem` | `wetHoldingHours` (per phase window), `storageQuality.storageLossPct`, `grade`, `coStoredMateRiskIndexes` | `src/farmbench/engine/drying.ts#wetBinSpoilageBu`; `#grainNightShrinkLoss`; `#mycotoxinRiskIndex`; `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` | source-verified |
| Milk | Tank drifts to ambient at <= 4 C/tick passive plus 3 C/tick on failure, then cools 1.5 C/tick (or serviced capacity); dump share is linear from 4 to 9 C; SCC discount is a calibrated monotone factor | `dumpShare` 0-1; tank <= ambient 20 C; SCC thresholds 200/250/400; passive rise <= 4 C/tick | `livestock-tick.ts#advanceHerdForTick` per herd tick | `herd.tankTempC`, `scc`, `productUnits` | `src/farmbench/engine/dairy-operations.ts#nextTankTempC`; `#tankDumpShare`; `#milkSccDiscountFactor` | source-verified |
| Eggs | Lot age in days drives grade steps | warm: B at 7 d, C at 14 d; cool: B at 21 d; grade only steps down (`eggStoredGradeRank`) | `labor-system.ts#createLaborSystem` -> `advanceSpeciesChoresNight` | `storageQuality.storedYearIndex/storedDay`, lot `grade` | `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` (`EGG_WARM_HAIRCUT_DAYS`, `EGG_WARM_SPOIL_DAYS`, `EGG_STALE_DAYS`) | source-verified |
| Forage | Night loss `floor(trackedKg * monthlyLoss/100/30 * moistureMultiplier)`; combustion draw on a separate seeded stream; crop-quality target loss `1-(1-monthly)^(elapsed/30)` | `FORAGE_STORAGE` monthly 0.5-4%; wet multiplier 1.6; combustion share `min(MAX, 0.02 + risk/400)`; quality floor 30; target loss <= 0.95; grade sample > 12% loss | `labor-system.ts#createLaborSystem` -> `advanceForageNight`; agronomy -> `advanceStoredCropQuality` | `ForageLotRecord.quantityKg/qualityPct/combustionRiskPct`; inventory `storageLossPct` | `src/farmbench/engine/forage.ts#advanceForageNight`; `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE` | source-verified |
| Produce / root | Produce loss from holding hours plus chill/heat/dry/wet terms; root monthly loss from storability times cellar/clamp/condition/ventilation factors | produce `lossPct` 0-0.85; pumpkin chilling 0-30%; bruise floor <= 0.6; root monthly 0.01-0.6; target loss 0-0.95 | `agronomy.ts#createAgronomySystem` -> `advanceStoredCropQuality` | `storageQuality.storageLossPct`, `chillingPct`, `cellarRotPct`, `valueCents`, `grade` | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`; `#produceHoldingLoss` | source-verified |
| Flowers | Vase-life decay per elapsed day, scaled by cooler spoilage factor; grade delta drives a loss step | applied loss step `<= 0.05`; `storageLossPct` monotone max; decay ordinal prevents a second same-day pass | `agronomy.ts#createAgronomySystem` -> `advanceStoredCropQuality` | `storageQuality.flowerQuality`, `lastFlowerDecayOrdinal`, `storageLossPct`, `grade` | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`; `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerSpoilageFactor` | source-verified |
| Honey | Storage climate rolls as a running average weighted by storage days; suitability loss grows with `days^0.5` | loss `<= 60%`; days `<= 365` (and reset at day 1 - F-05-08); grade rank A<B<C<processing | `bees.ts#createApiarySystem` -> `settleApiaryWinterAndStorage` | `storageTempC`, `storageHumidityPct`, `storageDays`, `honeyMoisturePct`, `smokeTaintPct` | `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage`; `#apiaryStorageQuality` | source-verified |
| Fish | Pond health, oxygen, disease, condition advance at Night from stocking, water, ration and care | Health 0-100; deaths bounded per Night; worst-night death record retained | `systems.ts` aquaculture system -> `advanceAquacultureNight` | `FishPondState.healthPct/oxygenPct/diseasePressurePct/conditionPct`; harvested lot `grade` | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` | source-verified |
| Cross-outlet | Not applicable: outlets read, they do not compound | n/a | n/a | n/a | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` | source-verified |

## No-instant-reset analysis

- `src/farmbench/engine/drying.ts#dryGrainLot` is the one deliberate reconditioning: a moisture-removing batch clears the active wet clock and resets `storageQuality.storageLossPct` to 0. It is paid (`dryingCostCents` plus metered fuel) and the heat-damage stamp is retained, so it is recovery at real cost, not a free reset. F-05-02 records that it also erases the wet-history disclosure.
- `processHarvestLot` starts a fresh 7-day graded shelf life on the output lot, but it consumes the raw lot and refuses an already graded/processed lot (`ALREADY_GRADED`), so the premium cannot compound on the same physical produce.
- `baitStoragePests` is the paid pest reset (4,000 cents) and it clears the sticky lot stamp; that is the documented recovery.
- The honey `storageDays` reset at day 1 is the only unearned reset found and is filed as F-05-08.

## Positive and negative boundedness regressions

| Id | Scenario | Required outcome |
|---|---|---|
| P1 | Hold a wet grain lot for 30 nights | Quantity falls monotonically and never below 0; `storageLossPct <= 0.95`; no throw |
| N1 | Re-run the same Night from the same persisted state | Identical state hash and no second ledger posting (deterministic pure functions) |
| P2 | Hold produce at 0 C for 20 days | Pumpkin `chillingPct` rises but stays <= 30; grade `chilled` |
| N2 | Hold produce at its catalog mid-band | `chillingPct` stays 0 |
| P3 | Leave honey store at 35 C / 80% RH for a full year | Loss <= 60%, days <= 365, grade `processing`; no throw |
| N3 | One warm night only | Loss is small and positive, not a full downgrade |
| P4 | Flower lot held 30 nights in a failed cooler | Grade steps down at most one loss step per ordinal; no double-decay on a repeated Night |

## Complete tuple index

| Tuple field | Recorded |
|---|---|
| Public tool/action and schema | `gate-01-triggerable-and-reachable.md` |
| Registration and availability predicate | `gate-01-triggerable-and-reachable.md` |
| Handler | `gate-01-triggerable-and-reachable.md` |
| Engine mutation | `gate-02-immediate-and-stateful.md` |
| Scheduler/Night caller | This gate, table |
| Persisted state | `gate-05-persistent.md` |
| Observation/alert | `gate-06-observable-and-actionable.md` |
| Recovery action | `gate-07-recoverable-at-real-cost.md` |
| Buyer/disposal gate | `gate-08-valued-and-refused-correctly.md` |
| Ledger/NAV settlement | `gate-09-settled-and-durable.md` |
| Exact source symbol | Every table row in gates 1-10 |
| Evidence class | Every table row in gates 1-10 |
