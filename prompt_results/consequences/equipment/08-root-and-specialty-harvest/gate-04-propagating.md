# Gate 4 — Propagating

Evidence class: `source-verified`.

## Real coupling paths

| Path | What propagates | Source symbol |
|---|---|---|
| Specialist implement → power unit | A mounted harvester/lifter takes its own wear/breakdown probability from `workingMachineId`, not just the tractor; `applyMachineWear` on the implement reduces condition and resale; a breakdown pauses the order and removes the slot | `machinery-system.ts` 240–560; `workingMachineId`; `capacity.ts` 380–425 |
| Specialist breakdown → shared crew/capacity | `capacityResourcesForState` excludes `outOfService`/grounded/laid-up/undelivered machines, reducing `machines` slots; paused order releases handler but the window may close | `capacity.ts` |
| Crop picker/stone → machine + lot | `postHarvestLedger` stone strike posts repair cash and condition loss (1–6 pt) while `stoneBruiseDockagePct` docks the lot quantity; `rockIngestionOutcome` adds `machine.downtimeDays` (2–?); `lifterBreakagePct` 6 % for beet without lifter | `crop-completion-harvest.ts` 575–620, 1137–1155, 1349–1355 |
| Root lot → cellar/cooler shared capacity | `rootOccupancyCwt` counts only root weight units in the structure; `storageCapacityAvailable` gates intake; `advanceStoredCropQuality` uses the structure's condition (`rootStructureConditionFactor`) and temperature, so a warm/damaged cellar speeds every lot in it | `storage-logistics.ts:410,368,925`; `crop-quality.ts` 1540–1560 |
| Root lot → storage quality records | `transferGrainLot` clears stale co-storage stamps; `potatoCellarRotSharePct` uses persisted temperature/RH; cellar condition multiplies loss | `storage-logistics.ts:1083`; `crop-quality.ts:1292,1530` |
| Flower lot → cooler and florist demand | One 2,400-bunch cooler gates all flower lots (`flowerCoolerLoadBunches` sums); a full cooler refuses holding; `settleFloristDemand` demand cap is shared across all lots of a crop that day; a failed cooler downgrades held lots to cull | `infrastructure-assets.ts:430,564`; `flower-enterprise.ts:438,478` |
| Flower lot → cull/disposal chain | Partial florist take stamps leftover as cull in place; `sell_direct` on a cull lot calls `disposeFlowerLot` (25 c/bunch) and removes it; `flowerLotMassPathRefusal` blocks mass outlets | `flower-enterprise.ts:478,700`; `market-channels.ts` |
| Specialist machine → shop/parts | `repair_machine` and `openRepairJob` share `machineRepairQuote`, parts inventory, bay hours, `readyTick`, and `repairResumeWorkOrderIds`; `orderParts` lead days delay the job | `shop.ts:179,308,434`; `machinery.ts:1090` |
| Machinery → NAV and credit | `withRecomputedResale` updates `resaleValueCents`; `computeNav` sums machinery resale; `auctionRealisedGrossCents` reads the same appraisal basis; `pledgedCollateralValueCents` reads the same basis | `scoring.ts:862`; `machinery.ts:493,2058` |
| Fire/spill → site/field/worker | `settleMachineSpills` attributes `spreadFieldId`/`spreadImplementId`/`workerExposed`, posts containment and cleanup; `settleMachineFireLoss` decreases resale and posts loss; pivot fire spreads to bounded crop/structure/worker loss | `machinery-system.ts:2097`, `emergency-response.ts` |
| Frost event → root lots | `applyRootFrostExposure` uses the `frost` event trigger (18 % annual probability) and operates on every unprotected root lot, across years | `agronomy.ts:1313,2409`; `crop-quality.ts:505` |

## Worst-case snowball (source-derived)

A 42-day beet-lifter acquisition lead + breakdown in the sugar-beet window → order pauses with no replaceable lifter → window closes → retain stand to next year or lift late → sugar drops / tare rises; if lifted after frost/tare, `sugarBeetGradeForMeasuredQuality` returns sample, `valueFactor` 0.75, and a late lift meets `rootFrostExposureLossPct` and `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (up to 3×) in a wet/frozen clamp → buyer sees `sample`; `florist_demand` analog: cull lots go to `flower_cull` at −60 % or `disposeFlowerLot` at 25 c/bunch.

## Verdict

**Functional** for propagation. All specialist consequences cross into shared capacity, structures, workers/contractors and NAV through live helpers. The only break is the unheld-flower decay leak (F-02) and the missing replacement booking (F-04).
