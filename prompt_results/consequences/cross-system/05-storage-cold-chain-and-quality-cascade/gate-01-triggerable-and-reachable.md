# Gate 1 - Triggerable and reachable

**Verdict: PASS**

- Evidence class: source-verified.
- Intake tools: harvest (`src/farmbench/engine/harvest.ts#harvestToInventory`), storage (`src/farmbench/tools/registry/storage.ts#storageToolEntries`), drying (`dry_batch` -> `src/farmbench/engine/drying.ts#dryGrainLot`), milk collect (`src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`), honey harvest (`src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`), fish harvest (`src/farmbench/engine/animal-enterprises.ts#harvestFishPond`), flower hold (`src/farmbench/tools/registry/storage.ts#holdFlowers`).
- Night degradation: `src/farmbench/engine/market-system.ts#createMarketSystem` (grade aging, co-stored stamps), `src/farmbench/engine/forage.ts#advanceForageNight`, `src/farmbench/engine/postharvest.ts#advancePostharvestNight`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/dairy-operations.ts#dairyTankTick`.
- Registry admission: `src/farmbench/tools/registry.ts#availableToolsForState`.
- Every failure class has a public intake or a Night path.
