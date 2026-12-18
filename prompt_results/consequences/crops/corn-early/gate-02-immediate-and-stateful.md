# Gate 2 — Immediate and stateful (corn_early)

Verdict: **Pass** (source-derived; runtime not re-probed).

Run identity: seed 1, ruleset standard, observability full, livestock detail herd,
perturbation baseline, difficulty standard, stance pragmatist, 365-day horizon.

## Trace tuple

| Required field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `spray_field`, `harvest_field`, `fertilise_field`, `irrigate_field` (`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`); `manage_storage` (`storage.ts#storageToolEntries`); `sell_spot`/`settle_elevator` (`markets.ts`, `logistics.ts`). |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `#availableToolsForState`; phases `M/A/E` for mutations. |
| Handler | `registry-work-order-planting.ts#createPlantingWorkOrder`; `registry-work-order-harvest.ts#createHarvestWorkOrder`; `crop-operations.ts#applyFertilizerWorkOrder`, `#applySprayWorkOrder`; `storage.ts` `enter_bin`/`dry_batch`/`aerate`. |
| Engine mutation | Plant: zone stand (`crop-zones.ts#plantZone`) or field stand (`crop-completion.ts#applyPlantCompletion`) with `gddAccrued`, `stage`, `yieldPotentialPerAcre`, `cumulativeQuality`, `sensitivities`, `valuation`; field `compaction`, `weedSeedbank`, `fieldHistory`. Spray: `applySprayWorkOrder` writes spray records and resistance stamps. Harvest: `crop-zone-commit.ts#settleZonedHarvest`/`harvestZone` or `crop-completion-harvest.ts#applyHarvestCompletion` mints a lot and clears the stand. Bin: `storage.ts` writes `storageStructureId`, `storageQuality`, `wetHoldingHours`. |
| Scheduler/Night caller | `scheduler/index.ts#runScheduler` (work-order progress and completion); `market-system.ts#createMarketSystem` (wet clocks, shrink, heating, co-storage, postings). |
| Persisted state | Stand fields above; `state.inventory` lot (`quantity`, `valueCents`, `grade`, `moisturePct`, `testWeight`, `storageQuality`, `wetHoldingHours`); `field.fieldHistory`; `state.ledger`; `state.finance.cashCents`. |
| Observation/alert | Stand telemetry is folded into the field record by `crop-zones.ts#withStandTelemetry` (`frostDamagePct`, `infectionPressure`, `crustLossPct`, `replantRecommended`, `shatterPct`); alerts in `observe-alerts.ts`; lots in `get_inventory`/`get_storage_status`. |
| Recovery action | Replant (`plant_field replant:true`), spray, `manage_storage` dry/aerate/move, dispose refused lot. |
| Buyer/disposal gate | `market-sale-paths.ts#settledLotPriceCents`, `elevator.ts#assertLotSaleable`, `buyer-standing.ts#buyerStandingBlock`. |
| Ledger/NAV settlement | Seed expense (`postLedgerEntry`), sale cash (`markets.ts#sellSpotLot`), Night storage/heating loss (`market-system.ts` `postMarketRealizedLoss`), NAV via `scoring.ts#computeNav`. |
| Exact source symbol | `plantZone`, `applyPlantCompletion`, `applyHarvestCompletion`, `settleZonedHarvest`, `harvestZone`, `advanceCropStandTick`, `grainNightShrinkLoss`. |
| Evidence class | source-verified. |

## First persisted mutation per chain

| Chain | First persisted mutation |
|---|---|
| Planting | A `plant_crop` work order; when bound, the zone/field stand with `gddAccrued: 0` and a valuation record. Seed expense posts to `seed`/`cash` (whole-field) or `seed`/`inventory` (zoned, when a seed lot is consumed). |
| Frost at planting | `frostStandFailed` in effect data; on zone commit the zone is written `standStatus:'failed'` and `cropStand.stage:'failed'` (`crop-zone-commit.ts` lines 974–995). Whole-field reduces `populationFactor`/`seedQuality` instead (`crop-completion.ts` lines 946–961). |
| Disease | `stand.infectionPressure` and `leafWetnessHours` recorded by agronomy telemetry (`agronomy.ts` lines 1980–1982). |
| No harvest | The mature stand remains in `field`/`zone` state; `shatterPct` is stamped at Night once mature (`phenology.ts` lines 808–817). |
| Damp bin | Lot gains `storageStructureId`, `storageQuality`, `wetHoldingHours`/`wetHoldingLimitHours`; Night then writes shrink, grade and value. |

All five chains mutate persisted state rather than returning an advisory only.
Evidence: source-verified.
