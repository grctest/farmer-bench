# Gate 2 — Immediate and stateful

**Gate result: Passes (source-verified).** Each trigger mutates persisted lot/herd
state on the same tool call (or the immediately following Night tick).

## Complete trace tuple

| Component | Source |
|---|---|
| Public tool/action | `store_grain`, `manage_storage` (`dry_batch`, `aerate`, `hold_flowers`, `clean_bin`, `bait`), `store_root_crop`, `hold_produce`, `manage_forage` (bale), `process_harvest_lot`, `manage_livestock action=collect`, `harvest_fish_pond`, `manage_bees` harvest |
| Handler | `registry/storage.ts#store_grain` / `#dryBatch` / `#aerateStorage` / `holdFlowers`; `registry-work-order-forage.ts`; `registry/crop-animal-expansion.ts#processHarvestLot`; `tools/livestock/registry-livestock.ts#collectLivestock`; `tools/livestock/registry-apiary-harvest.ts`; `animal-enterprises.ts#harvestFishPond` |
| Engine mutation | `drying.ts#dryGrainLot` returns `{lot, estimate, costCents}`; `#aerateGrainLot` returns updated lot+ledger; `orchard`/`crop-quality` writes `storageQuality`; `postharvest.ts#processHarvestLot` mints a graded lot; `tankDumpShare` → product units scaled in `livestock-tick.ts` |
| Scheduler / Night caller | `createMarketSystem` (wet clock advance, shrink, silo heating, co-storage stamp), `createLivestockSystem` (`dairyTankTick`, `tankDumpNotice`, `pickupMisses`), `createAgronomySystem` (`advanceStoredCropQuality`), `createLaborSystem` (`advanceForageNight`, `advancePostharvestNight`) |
| Persisted state (before → after) | Grain: `wetHoldingHours` 0→N, `moisturePct` wet→target after `dry_batch`, `grade` → `heat_damaged` on overheat, `heatDamageApplied` stamp, `dryingFeePaidCents` increment; `storageQuality.storageLossPct`; `coStoredMateRiskIndexes`. Milk: `HerdState.tankTempC` → warmed value, `dumpShare`, `productUnits` reduced, `pickupMisses` incremented. Eggs: `grade`/`quarantined`/`hazardAssay` (contamination). Forage: `moisturePct`, `combustionRiskPct`, `foragePriceFactor`. Produce: `bruisePct`, `storageQuality.chillingPct`, `grade`. Flowers: `storageQuality.flowerQuality`, `grade`, `quantity`/`valueCents` loss. Honey: `lotHoldUntilTick`, `grade`. Fish: `grade`, `sourcePondId` |
| Observation / alert | `grainStorageRiskReadout.status` (`wet_holding`/`wet_limit_exceeded`/`heating`); `WET_HOLDING_LIMIT`, `SILO_HEATING`, `WARM_TANK`, `COOLER_FAILURE`, `FORAGE_COMBUSTION` notices |
| Recovery action | `dry_batch`, `aerate`, `clean_bin`, `bait`, `refuel_dryer`, `repair_infrastructure_asset`, `process_harvest_lot`, `dispose_contaminated_eggs` |
| Buyer / disposal gate | `effectiveGradeForLot`, `assertLotSaleable`, `milkOutletBlock`, `lotConsumptionBlock`, `bushelOnlyLotBlock` |
| Ledger / NAV | `postLedgerEntry` (dryer fee/fuel, aeration utilities), `postOnceKeyedLedgerEntry` (dryer batch), `computeNav` (`refusedLotNavHaircutCents`) |
| Evidence class | `source-verified` |

## Verified stateful mutations

- `drying.ts#dryGrainLot` (`src/farmbench/engine/drying.ts:865`) sets
  `quantity`, `moisturePct`, `valueCents`, `grade`, clears the wet clock via
  `clearWetClockIfDry`, and stamps `dryingFeePaidCents`. `dryBatch` adds
  `heatDamageApplied` and `heatDamageShare` on overheat and restarts the storage
  clock (`storedYearIndex/storedDay`).
- `drying.ts#aerateGrainLot` (`:2369`) mutates `moisturePct`, `quantity`, `valueCents`,
  `lastAerationAir`, `aerationFanHoursOnDay`, and the `storageQuality.moisturePct`
  mirror; it refuses a re-wetting fan run.
- `storage.ts#store_grain` sets `storageStructureId`, `storageQuality` and the wet
  clock, and rejects over-capacity (`UNSAFE_STORAGE` via `storageCapacityAvailable`)
  and wet-into-dry mixing (`binMixingDecision`).
- `livestock-tick.ts` (`dairyTankTick`, `tankDumpNotice`) warms the persisted tank and
  scales `productUnits` by the graded dump share; `livestock.ts` increments
  `pickupMisses` per missed processor pickup.
- `forage.ts#baleForage` writes `ForageLotRecord.combustionRiskPct` from the moisture
  band and mirrors it to the inventory lot's `storageQuality`.
- `postharvest.ts#processHarvestLot` writes dated shelf life and a graded lot.

## Defects touching this gate

- **F-02:** manual egg collection marks `quarantined`/`grade` but leaves
  `eggContaminationPct` unset, so the authoritative contamination field is not written
  at intake (see `findings-and-fixes.md`). This is a partial state write, not a missing
  trigger.
