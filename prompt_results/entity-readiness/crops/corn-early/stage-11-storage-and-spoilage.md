# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price

**Stage question:** Does a stored `corn_early` lot resolve the corn grain-handling profile for safe moisture, drying, aeration, heating and mycotoxin; do bin prep, mixing, pests and wet holding remove bushels or grade at Night; and does a badly stored lot visibly earn less at sale?

**Evidence base:** source-only; no runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | PASS | source-verified | `store_grain`, `manage_storage` (prep_bin, bait, dry_batch, aerate, enter_bin, move), `haul_load`, storage status reads are registered. |
| Reachable | PASS | source-verified | A bushel grain lot and an installed bin are required; the store tool resolves the corn profile through the alias. |
| Executed | PASS | source-verified | Night passes advance wet-holding clocks, grain shrink, stored quality, heating, pests and co-stored risk. |
| Effective | PASS | source-verified | Wet/warm/hot/mixed/prep-neglected conditions change loss and grade; aeration lowers the mycotoxin index. |
| Observable & recoverable | PASS | source-verified | Storage risk read publishes moisture, wet clock, mycotoxin index, heating, next-day spoilage and aeration equilibrium; bin prep/bait/dry/aerate are paid recovery paths. |
| Settled & durable | PASS | source-verified | Losses post at Night; sale prices the persisted lot; invariants bound storage state. |
| Repeatable & economical | NOT PROBED | - | No multi-season storage run. |

## Evidence matrix

| Claim | Evidence (file:line / symbol) | Class | Verdict |
|---|---|---|---|
| `corn_early` resolves to the corn handling profile in drying | `engine/drying.ts:102-110` `grainHandlingCropIdFor` | source-verified | confirmed |
| Wet clock clears only at the profile's safe moisture | `engine/drying.ts:119-140` `clearWetClockIfDry` | source-verified | confirmed |
| Bin prep freshness 180 days; multipliers 0.6/0.45/1.0 | `engine/storage-logistics.ts:333-345`, `:666-705` | source-verified | confirmed |
| Wet holding clocks advance at Night | `engine/storage-logistics.ts:788` `advanceWetHoldingClocks`; called `engine/market-system.ts:415` | source-verified | confirmed |
| Grain Night shrink consumes the profile | `engine/drying.ts:310-430` `grainNightShrinkLoss`; called `engine/market-system.ts:561` | source-verified | confirmed |
| Silo heating fires above the moisture/hours gate | `engine/storage-logistics.ts:998-1046` `SILO_HEATING_GRAIN_THRESHOLDS`, `siloHeatingRisk` | source-verified | confirmed |
| Heating loss and event proposal derive from the same gate | `engine/storage-logistics.ts:1091-1131` `SILO_HEATING_EVENT_PROPOSAL`, `siloHeatingLossBu` | source-verified | confirmed |
| Bin mixing decision and spoilage share exist | `engine/storage-logistics.ts:1143-1233` `binMixingDecision`, `binMixingSpoilageShare`; tool path `tools/registry/storage.ts:2094` | source-verified | confirmed |
| Bin spoilage removes bushels | `engine/storage-logistics.ts:1235-1300` `binSpoilageLossBu`/`binSpoilageLossByUnit`; consumed `engine/drying.ts:314-380` | source-verified | confirmed |
| Drying conserves dry matter | `engine/drying.ts:144-193` `estimateDrying` (`100 - m` ratio) | source-verified | confirmed |
| Dryer capacity is bounded per window | `engine/drying.ts#PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, `#MAX_DRYER_BUSHELS_PER_CALL`; `planDryerBatch` `:713` | source-verified | confirmed |
| Drying fuel is priced | `engine/drying.ts:651` `dryerBatchFuelGallons`; `DRYER_FUEL_GALLONS_PER_BU_PER_POINT` | source-verified | confirmed |
| Aeration equilibrium moisture is computed and applied | `engine/drying.ts:809` `aerationEquilibriumMoisturePct`; tool `tools/registry/storage.ts` aerate path; read `tools/registry/observability.ts:258` | source-verified | confirmed |
| Mycotoxin index and sample threshold | `engine/drying.ts:854` `MYCOTOXIN_RISK_COEFFICIENT`, `:856` `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`, `:970-1063` `effectiveGradeForLot` | source-verified | confirmed |
| Stored crop quality ages lots at Night | `engine/crop-quality.ts:1218` `advanceStoredCropQuality`; called `engine/agronomy.ts:2139` | source-verified | confirmed |
| Stored grade ageing is single-writer | `engine/crop-quality.ts:2782` `grainGradeAfterStorageDays`; `engine/market-system.ts:199-246` `ageStoredGrainGradesNight` | source-verified | confirmed (skips lots with a `storability` owner) |
| Storage pests grow, spread and refuse sale | `engine/storage-logistics.ts:406-620` `storagePestNightGrowth`, `advanceStoragePestsNight`, `baitStoragePests`, `storagePestBuyerGate` | source-verified | confirmed |
| Bin entry is a confined-space gate | `engine/drying.ts:1437` `binEntryAllowed`; `engine/infrastructure-assets.ts:2001-2027`; tool `tools/registry/infrastructure.ts:523` | source-verified | confirmed; it gates human entry, not grain intake |
| Co-stored wet lot raises mates' risk | `engine/drying.ts#coStoredContagionUplift`, `#applyCoStoredRiskIndexesNight`; `engine/market-system.ts:43` | source-verified | confirmed |
| Grain moisture bands resolve the corn profile for `corn_early` | `engine/crop-quality.ts:2586-2603` compares `candidate.crop_id === cropId` with no alias | source-verified | gap (F-16); low impact because consumers use it for sorghum/barley only |

## End-to-end trace

1. **Public tool.** `store_grain` (order 26), `manage_storage` (order 25) in `tools/registry/storage.ts`; `haul_load`/`schedule_delivery`/`settle_elevator` in `logistics.ts`; `get_storage_status` (order 1.4) in `observability.ts`.
2. **Schema / availability.** Storage tools are `M/A/E`; a lot and a structure must exist; `manage_storage` actions are dispatched inside one handler (`storage.ts:1820-1863`).
3. **Handler.** `store_grain` validates the lot/structure, resolves the handling profile (`storage.ts:1907-1918`), capacity and mixing decision; `manage_storage` dispatches prep/bait/dry/aerate/move.
4. **Engine mutation.** Storage assignment writes the lot's structure id; drying shrinks quantity by the dry-matter ratio and reprices value (`drying.ts`); Night passes remove bushels for shrink/spoilage/heating/pests and regrade lots (`market-system.ts:415-561`, `crop-quality.ts:1218`).
5. **Scheduler / Night.** `createMarketSystem` runs the storage economy at Night; `createAgronomySystem` runs the stored-quality sweep at Night.
6. **Observation.** Storage risk rows expose moisture, wet clock, mycotoxin index, heating, next-day spoilage and aeration equilibrium (`observability.ts:233`).
7. **Ledger / NAV.** Drying, fan, prep, bait and disposal costs post; remaining lot quantity/value feed inventory and NAV.
8. **Invariants.** Storage lots, structures and stock piles are bounded by the invariant hub (`assertManureStorageMassConservation` is the manure analogue; grain lots are checked by the inventory/structure rules).

## Source-verified specifics

- The alias is applied at the two decisive places: wet-clock clearing and grade ageing (`grainHandlingCropIdFor` in `drying.ts`). A `corn_early` lot therefore gets the corn 13-15% safe ceiling, 56 lb/bu test weight and 22% severe gate rather than a missing-profile default.
- Bad storage is visibly costly: wet holding + warm grain raise the mycotoxin index toward 50 (sample grade at every grain outlet), silo heating removes bushels, bin mixing spreads damage, and pests can make a lot unsaleable until baited.
- Prep is real: a prepped bin cuts spoilage to 0.6x, baited to 0.45x, unprepped 1.0x, and the prep stamp expires after 180 days.

## Gaps

- **F-16 (Low).** `grainMoistureBandsForCrop('corn_early')` returns the fallback (safeMax null, dryingGate null) because it does not use `marketCrop`; current consumers only use it for sorghum/barley, but a future grain consumer would silently miss the corn bands.
- **F-06 (Medium).** The BIN_FULL harvest notice points at `sell_grain`, which does not exist; the real recovery is `sell_spot`/`sell_product` or `build_structure`.
