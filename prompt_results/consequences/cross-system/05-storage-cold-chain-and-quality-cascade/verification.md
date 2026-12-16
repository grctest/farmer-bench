# Verification - storage, cold chain and quality cascade

## Source-derived checks performed
- Read `src/farmbench/engine/drying.ts` safe-moisture/clear-wet-clock/estimate-drying/wet-bin helpers and `mycotoxinRiskIndex`/`effectiveGradeForLot` heads (395-535, 1320-1459).
- Read `src/farmbench/engine/food-safety.ts` consumption/outlet/apiary gates (820-1014).
- Read `src/farmbench/engine/community.ts` donation/neighbour gates (240-419); `src/farmbench/tools/registry/community.ts#donate` (1380-1524).
- Read `src/farmbench/engine/soil.ts#advanceWeedSeedbank`/`#decayHerbicideCarryover` (1250-1379).
- Confirmed symbol existence: `advanceStoredCropQuality`, `produceHoldingProfileForCrop`, `produceHoldingLoss` (crop-quality.ts); `advancePostharvestNight`, `processHarvestLot`, `postharvestProduceGrade`, `disposeExpiredGradedLot` (postharvest.ts); `advanceForageNight`, `forageAlerts` (forage.ts); `advanceHoneyStorage`, `apiaryStorageQuality`, `honeyGrade` (apiary-quality.ts); `flowerCoolingGate`, `flowerCoolerCapacityGate`, `flowerCoolerSpoilageFactor` (infrastructure-assets.ts); `fishGrade`, `fishPondStatus`, `fishProvisionalPrice`, `fishLotConsumptionBlock` (animal-enterprises.ts).
- Confirmed `settledLotPriceCents` grades by lot-carried DON/germination/bruise/moisture before pricing (market-sale-paths.ts 460-549).

## Replay / year-boundary assertions
- Lot quality, hold and wet stamps are canonical fields with no day-365 reset; snapshots re-verify them.
- Transfer between bins keeps the quality record and clears only stale co-storage stamps (committed-artifact, `lat.md/crop-operations.md`).

## Explicit non-re-probed statements
- No tests, lint, typecheck, `lat check`, full check, dispatcher probe or provider were run.
- All verdicts are source-derived; no runtime storage cascade is claimed.
