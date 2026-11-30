# Verification (ornamental sunflower)

No runtime probing, no tests, no lint, no typecheck, no `lat check`, no full check chains, and no live providers were used. All claims below are source-derived; runtime success is never asserted.

## Source checks performed

- Catalog identity: `src/farmbench/catalog/data/crops/sunflower_flowers.json` (18,000 seeds/ac, 720 °C·d per cut, base 6.7 / upper 38, windows Jul/Aug/Sep 5–25, 95 lb N/ac, `fs25_boosted`, bunch unit, 5,400 bunch/ac ceiling, 900¢/bunch) against `src/farmbench/catalog/schemas.ts#CROP_IDS` and `#FLOWER_CROP_IDS`.
- Cut lifecycle: `src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows`, `#flowerHarvestReady`, `#createFlowerCuttingState`, `#FLOWER_STEMS_PER_BUNCH`, `#FLOWER_GRADES`; `src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear`; `src/farmbench/engine/phenology.ts#flowerCutCycleForYear`, `#predictedFloweringFor`.
- Harvest completion: `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (cooler gate, null moisture/test-weight enforcement, integer bunches, `cutsThisYear` increment, labour posting).
- Quality and decay: `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`, `#evaluateFlowerQuality`, `#flowerLotGrade`, `#advanceFlowerQuality`, `#persistedFlowerSaleGrade`, `#NO_COOLER_TEMPERATURE_C`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `#harvestQualityOverlay`.
- Cold chain: `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC`, `#flowerCoolingGate`, `#flowerCoolerCapacityGate`, `#COOLER_FULL_CODE`, `#COOLING_REQUIRED_CODE`, `#flowerLotHoldingFailed`, `#buildFlowerCoolerStructure`; `src/farmbench/tools/registry/storage.ts#holdFlowers`.
- Settlement: `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`, `#floristDemandCapBunches`, `#flowerDemandHeadroom`, `#disposeFlowerLot`, `#FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH`, `#flowerDemandRolloverSnapshot`, `#flowerEnterpriseObservation`, `#FLOWER_BUNCH_ONLY_CODE`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#bushelOnlyLotBlock`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`.
- Spread: `src/farmbench/engine/bees.ts` pollination row; `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`, `#rotationPathogenPressure`, `#refinedRotationQualityFactor`; `src/farmbench/engine/timing-curves.ts#plantingDateYieldFactor`, `#FLOWERING_HEAT_RULES`; `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `#FROST_HARDINESS_PROVISIONAL_CROP_IDS`.
- Observation/ledger: `src/farmbench/engine/observe-alerts.ts` cooler alerts; `src/farmbench/tools/registry/observability.ts` lot readout; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`.
- Design map: `lat.md/flowers.md`, `lat.md/agent-readiness.md`, `lat.md/tool-catalog.md`, `lat.md/tools.md`, `lat.md/navigation.md`, root `README.md`, `CHANGELOG.md` consulted for current implementation status; `prompt_results/` treated as historical only.

## Symbols verified (live caller confirmed)

`flowerCutWindowAllows`, `flowerHarvestReady`, `createFlowerCuttingState`, `flowerCutCycleForYear`, `applyFlowerHarvestCompletion`, `flowerHarvestGrade`, `evaluateFlowerQuality`, `flowerLotGrade`, `advanceFlowerQuality`, `persistedFlowerSaleGrade`, `holdFlowers`, `flowerCoolingGate`, `flowerCoolerCapacityGate`, `settleFloristDemand`, `floristDemandCapBunches`, `flowerDemandHeadroom`, `disposeFlowerLot`, `flowerDemandRolloverSnapshot`, `flowerEnterpriseObservation`, `settledLotPriceCents`, `bushelOnlyLotBlock`, `postFlowerCutLabour`, `rotationPathogenPressure`, `frostHarvestGate`, `postLedgerEntry`, `computeNav`.

## Year-boundary and replay assertions (source-derived)

- Cut counters are per-year plan state bounded by invariants; final cuts write field history once per crop year.
- Decayed grades persist on lots; Night decay never restores value.
- Demand settlements keyed `yearIndex:cropId:day` with `ALREADY_SETTLED` make duplicate settlement and replay return codes, not postings.
- Rollover snapshot preserves the settlement audit; cull lots stay cull across the boundary.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days (730 days for year-boundary claims), `realism_v1` where zone/weather/pollination seams matter. No probe executed, so no hashes exist.

## Unverified items

- Multi-season dispatcher runs reaching terminal state (no runtime).
- Exact Night scheduler call chain into `advanceStoredCropQuality` (caller confirmed in `agronomy.ts`; full tick ordering not traced).
- Cooler load-counter tie between minted inventory and `flowerCoolerLoadBunches` (new F-SF-02).
- Ornamental timing-gate consumption of sclerotinia pressure (new F-SF-01).
- Seeded florist-demand magnitudes as economic (not technical) outcomes.
