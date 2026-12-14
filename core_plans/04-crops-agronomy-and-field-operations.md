# Core plan 04 - Crops, agronomy, harvest settlement and field history

> **Bundle:** digests C11 (18 crop entities) and C12 (22 crop consequence audits) - 40 audits.
> **Evidence:** 1,103 findings - C3 H44 M148 L109. Source-verified; runtime never re-probed.
> **Read with:** `core_proposals/02-crops-weather-agronomy.md`, plans 03 (pests), 01 (machinery/units), 05 (labour), 15 (operations).
> **CORE_BACKLOG modules in scope:** crop-completion, crop-zones, crop-zone-commit, agronomy, field-history, nutrient-demand, storage, drying, crop-haul, elevator, market-sale-paths, markets-specialty, calibrated-finance, timing-curves.

## 1. Why this bundle

Crops is the benchmark's core loop, and the audits find that **the default spatial
path is a parallel, simplified reimplementation** of the whole-field path. Zones
are enabled on every field by default, yet zoned planting skips soil class,
seedbed and down-force; zoned growth skips every daily quality channel; zoned
harvest omits pollination, sclerotinia, shatter and bee hazard; zoned planting
ignores the plow obligation. That single architectural fact accounts for dozens
of findings across all 40 audits and should be fixed once, at the boundary,
rather than per crop.

The second theme is **unit authority**: grain handling assumes bushels, while
sunflower, dry bean, potato, sugar beet and flowers are minted in lb/cwt/t/bunch.

## 2. Evidence base

| Slice | Audits | Severity | Richest |
|---|---|---|---|
| C11 crop entities | 18 | C2 H21 M80 L71 | cover-mix (12, 1C), winter-wheat (13, 1C), soybean/sunflower/pumpkin (13 each) |
| C12 crop consequences | 22 | C1 H23 M68 L38 | 07-sunflower (12), 10-dry-bean (1C), 15-cover-mix (3H), 04-winter-wheat (2H) |

Repeated across both slices: zoned-path divergence, pound-lot handling, harvest
windows, final-stand fraction, DON stamping, rotation host groups, cover-mix credits.

## 3. Shared root causes

1. **The zoned path does not reuse whole-field authorities** (`advanceZoneTick`, `plantZone`, `settleZonedHarvest`, plow predicate, window check).
2. **Bushel-centric grain handling** against lb/cwt/t lots at storage, drying, haul and Night shrink.
3. **Provisional catalog numbers duplicated** across SKU, variety, economics, market profile and guide.
4. **Field history written only at harvest**, with crop-specific markers.
5. **Declared-but-unenforced programme terms** (quality specs, cleanout, outlet matrix, insurance calendars).
6. **Harvest books a value the sale path does not honour** (contract mode, malting grade, sugar-beet factor).

## 4. Work packages

### WP-C01 Zoned-path parity with whole-field (P0)
- **Problem:** `advanceAllZones` passes no `quality`, so every channel defaults to 1; `plantZone` hardcodes `soilClassMultiplier: 1`, skips seedbed/down-force, passes no `yieldUnit` or GDD base; `settleZonedHarvest` reimplements settlement and omits pollination/bee hazard, sclerotinia, soybean shatter, pod shatter and generic shatter; zoned planting bypasses `PLOW_REQUIRED`; zoned harvest returns before the window check; zoned DON handling differs from whole-field.
- **Evidence:** `crops/pumpkin#PUM-01`, `dry-bean#DRY-03`, `potato#POT-01`, `sugar-beet#SGB-02`, `soybean#SBA-11`, `winter-wheat#WW-09`, `corn#... zoned`, `consequences/crops/10-dry-bean#DB2`, `03-soybean#SB-M3`, `04-winter-wheat#WW-M2`, `05-oats#OO-M3`, `canola#CAN-01`, `pumpkin#PUM-02`, `sunflower#SUF-04`, `soybean#SBA-04`, `consequences/crops/12-potato#PT-1`, `13-sugar-beet#SB-1`, `04-winter-wheat#WW-04`.
- **Files:** `engine/crop-zones.ts#advanceZoneTick` (695-860), `#plantZone` (516-563), `engine/agronomy.ts` (2078-2120), `engine/crop-zone-commit.ts#settleZonedHarvest` (250-690), `#applyZoneHarvestCommit` (434-468, 575-580), `engine/crop-completion-harvest.ts` (589-605, 1029-1074, 1199-1254), `tools/registry-work-order-planting.ts` (772-786, 1409-1430, 1738), `engine/run-config.ts#SPATIAL_DEFAULTS` (89-93), `engine/field-history.ts#plowObligationFromHistory`.
- **Change:** Pass a per-zone quality object computed from the same authorities as the whole-field sample (or route zone advancement through `advanceFieldCrop`); resolve per-zone soil class, seedbed/down-force, yield unit and GDD base in `plantZone`; extract the whole-field harvest adjustments into shared helpers called by both settlement paths; enforce one exported plow predicate in both planting paths; share the window helper with the zoned fan-out; share the DON stamp.
- **Acceptance:** a droughted zoned pumpkin stand accrues less biomass than an irrigated one; a zoned potato lift is cwt and `store_root_crop` accepts it; two zones of different soil classes get different potentials; a zoned lot and a whole-field lot of the same stand settle the same value factor; zoned planting after harvest returns `PLOW_REQUIRED`; booking one day outside the window is refused on both paths.
- **Coordination:** the same class of bypass is cited in plans 01 (WP-M19), 03 (WP-E23) and 02 (WP-L18). One owner should land the shared zoned-parity helper; check for an in-progress claim before editing `crop-zone-commit.ts`.

### WP-C02 Cover-crop credits, termination and establishment (P0)
- **Problem:** Cover biomass can be baled and sold as hay (bypassing the cover refusal); `terminate_intercrop` banks a flat 43 kg/ha N credit with no biomass factor, watermark or labour and no service credit; `applyCoverTermination` posts the full acre credit regardless of biomass/stand age/failure; zoned termination posts neither and keys N to the planting year; `plant_intercrop` grants full biomass at planting and posts zero seed expense without inventory; rotation/weed carry is a flat flag; `residueFate` has no tool; grazing is hidden from a no-herd persona.
- **Evidence:** `crops/cover-mix#CM-01`..`#CM-08`, `#CM-11`, `#CM-12`, `consequences/crops/15-cover-mix#CM-01`..`#CM-04`.
- **Files:** `engine/forage.ts#FORAGE_CROPS`, `#baleForage`, `engine/intercropping.ts#terminateIntercrop`, `#grazeCoverCrop`, `#plantIntercrop` (190-200), `engine/crop-operations.ts#applyCoverTermination` (1520-1558), `engine/crop-zone-commit.ts`, `engine/crop-quality.ts#refinedRotationQualityFactor` (666), `#rotationWeedPressure` (1727), `engine/soil.ts#ResidueFate`, `tools/registry-work-order-planting.ts`.
- **Change:** One credit authority shared by `applyCoverTermination`, `terminateIntercrop` and zone commit; scale N by remaining biomass; gate the service credit on biomass/stand success with a `(cover_mix, yearIndex)` watermark; exclude `cover_mix` from `FORAGE_CROPS`/`sell_forage`; grow biomass from GDD; fall back to catalog seed rate × SKU price; read the watermark the guard writes; scale rotation/weed carry by stored biomass; thread `residueFate`; charge termination labour; reuse planting-window/soil-temperature/seedbed gates.
- **Acceptance:** `mow_forage` on cover_mix returns `NO_FORAGE_STAND` while alfalfa baling is unchanged; a 60-day termination posts one service credit and the same biomass-scaled N as `terminate_cover`; a zoned spring termination posts both once; 40 acres without seed inventory posts 40×93×95¢; grazed-to-800 kg/ha banks ~5.6 kg/ha not 43; a second termination in the same field-year banks nothing; `residueFate:'removed'` yields zero N credit.

### WP-C03 Harvest window as a real gate, and multi-year horizons (P0)
- **Problem:** Only dry bean, sugar beet and `year_offset >= 1` are date-gated; every other date_range crop is warned after booking, and the zoned path never checks. Winter wheat needs 730 days while the default run is 365, and `createHarvestWorkOrder` adds 365 only to `startOrdinal`, so year-1 harvest is always outside the window - yet planting is allowed and commits capital.
- **Evidence:** `crops/winter-wheat#WW-01`, `#WW-03`, `#WW-04`, `corn#CG-06`, `oats#OA-04`, `sorghum#SG-04`, `soybean#SBA-05`, `consequences/crops/03-soybean#SB-H1`, `01-corn#C-02`, `05-oats#OO-M1`, `06-sorghum#SO-M1`.
- **Files:** `tools/registry-work-order-harvest.ts#createHarvestWorkOrder` (324-360), `#createZonedHarvestWorkOrder` (262), `tools/work-order-planning.ts#outsideCatalogWindowWarning` (265-289), `engine/run-config.ts#HARVEST_HORIZON_REQUIREMENTS`, `tools/registry-work-order-planting.ts` (1665-1701).
- **Change:** Catalog-driven gate for every `harvest.kind === 'date_range'` crop shared with the zoned path; compute ordinals on one basis; default multi-year crops to a 730-day scenario or refuse planting without acknowledgement; publish a harvest-window deadline observation with `harvest_field`; gate or explicitly publish other windows as advisory with frost/salvage overrides.
- **Acceptance:** a 730-day run plants and harvests winter wheat in year 1 within Jul 5-20 while a Jul 25 year-1 harvest is refused; an out-of-window oat/sorghum/soybean harvest returns `OUTSIDE_HARVEST_WINDOW` (or an explicit advisory flag); a 365-day winter-wheat planting is refused or acknowledged.

### WP-C04 One pound/cwt/tonne unit authority (P0)
- **Problem:** Storage, dryer, haul and Night shrink branch on `unit === 'bu'` and convert only pound *oilseed*, so pound *grain* (dry bean) cannot enter bins, dryers or hauls; haul scheduling books oilseed pounds as bushels (30x capacity error); the specialty failed-lot discount of 40¢/bu is subtracted from a per-pound price, settling failed pound lots at zero.
- **Evidence:** `consequences/crops/10-dry-bean#DB1`, `07-sunflower#F1`, `#F4`, `#F5`, `#F2`, `09-pumpkin#P1`, `crops/dry-bean#DRY-01`, `sunflower#SUF-01`..`#SUF-03`.
- **Files:** `tools/registry/storage.ts#storeGrain`, `#dryBatch`, `tools/registry/logistics.ts#scheduleHaulBooking`, `engine/storage-logistics.ts#storedQuantityInStructure`, `engine/market-system.ts` Night inventory map, `engine/drying.ts#isOilseedWeightLot`, `#dryGrainLot` (783-802), `engine/crop-haul.ts#applyHaulWorkOrder` (471-760), `engine/elevator.ts#assertLotSaleable` (453-511), `engine/specialty-contracts.ts#failedLotPriceCents`, `#FAILED_LOT_DISCOUNT_CENTS_PER_BU`.
- **Change:** One `grainLbPerBushelFor(cropId)`/`haulQuantityInBookingUnit(lot)` authority used by storage, dryer, haul and Night shrink; convert at every capacity/settlement boundary and back to pounds; apply the severe-moisture gate in `assertLotSaleable`, pricing inputs and Night close for oilseed weight lots; normalise discounts to the lot unit.
- **Acceptance:** a 2,000 lb dry-bean lot stores as 33.3 bu, dries, shrinks and hauls; 2,200 lb sunflower books 73.3 bu at 1,100¢ fee while the received lot stays 30,000 lb; a 25% sunflower lot is refused at every outlet with a dry tool while 9% sells and 14.9% is not rejected; a failed sunflower lot settles `round(2200*(25-40/30)) = 52,067¢`.

### WP-C05 Yield ceiling, final stand and uptake baselines (P1)
- **Problem:** `yieldPotential` uses the ceiling as a base and never clamps after planting/zone multipliers; uptake baselines exceed the ceiling (pumpkin 2x), so `cropNutrientYieldScale` can never reach 1; the published final-stand fraction (dry bean 0.875, pumpkin 0.85, sunflower 0.9) is applied only for canola.
- **Evidence:** `crops/oats#OA-03`, `pumpkin#PUM-08`, `dry-bean#DRY-05`, `sunflower#SUF-06`, `sorghum#SG-03`, `soybean#SBA-03`, `winter-wheat#WW-05`, `consequences/crops/07-sunflower#F10`, `09-pumpkin#P6`, `10-dry-bean#DB6`.
- **Files:** `engine/yield.ts#yieldPotential`, `engine/crop-completion.ts#applyPlantCompletion`, `#applyHarvestCompletion` (1002-1010), `engine/crop-zones.ts#plantZone`, `#harvestZone`, `engine/nutrient-demand.ts#UPTAKE_BASELINES`, `#CROP_UPTAKE_BASELINES`, `catalog/seed-populations.ts#seedPopulationForCrop`.
- **Change:** Clamp realised per-acre yield to the catalog ceiling after all multipliers in both paths with a `ceilingClamped` flag; set uptake targets to the ceiling (or document the gross basis); apply the final-stand fraction generally.
- **Acceptance:** a fully bonused stand yields exactly the ceiling and a stressed stand stays scaled; at the ceiling the nutrient scale is 1; planting 105,000 dry-bean seeds/ac yields the ceiling for 91,875 plants; null/1-fraction crops are unchanged.

### WP-C06 One seed-cost authority (P1)
- **Problem:** Seed SKU per-seed floors disagree with variety rows and the 10%-of-gross floor; at high seeding rates the SKU price exceeds the crop's ceiling revenue (winter wheat 28x) while advisory reads quote a different number.
- **Evidence:** `crops/winter-wheat#WW-02`, `soybean#SBA-01`, `dry-bean#DRY-02`, `sorghum#SG-02`, `sunflower#SUF-13`, `canola#CAN-05`.
- **Files:** `catalog/data/products/seed.json`, `engine/varieties.ts#VARIETIES`, `catalog/economics.ts#FLOOR_PRICED_SEED_COST_SHARE`, `tools/registry-work-order-planting.ts#createPlantingWorkOrder`.
- **Change:** Calibrate one per-acre/per-bag seed price per crop, publish it, and make variety rows and the floor read it; keep the 10% floor only for genuinely unpriced inputs; quote per-acre cost in the guide until calibrated.
- **Acceptance:** a 40-acre order charges less than the crop's ceiling gross for every crop and the guide shows the same number; an unpriced seed still falls back to the floor; a forged caller price is ignored.

### WP-C07 Malting barley chain and test-weight floors (P1)
- **Problem:** Malting grade is decided from field harvest moisture (normally >13.5%) and the planted seed lot's germination; protein comes only from in-season N passes; drying can only promote the literal 'high moisture' grade so feed can never return to malting; single-value test-weight bands grade with `base - 2` (barley floor 46 vs published 48); the 43 C malting drying ceiling is not enforced.
- **Evidence:** `crops/barley#BAR-01`..`#BAR-05`, `consequences/crops/11-barley#BG-3`, `#BG-4`.
- **Files:** `engine/crop-completion-harvest.ts` (755-789), `engine/crop-quality.ts#maltingBarleyQuality` (1866-1927), `#grainTestWeightBand` (2681-2752), `engine/drying.ts#maxDryingAirTempCForCrop` (1910), `catalog/data/grain-handling.json`.
- **Change:** Grade on post-drying persisted lot moisture and promote feed→malting at settlement when specs pass; derive germination from harvested grain; fold pre-plant/soil N into a harvest protein call; set the floor to the published value when min equals max; cap malting drying air at 43 C.
- **Acceptance:** an 18% field-moisture lot with good protein/germination dried to 12.5% settles malting; an undried bin lot stays feed; a 47 lb/bu barley grades light; 50 C drying of a malting lot is refused while feed barley dries at 60 C.

### WP-C08 Alfalfa multi-cut cycle (P1)
- **Problem:** The four-cut schedule needs 4,000 C-days against ~2,700 available, yet yield and NAV divide/multiply by the month count; the forage path allows one cut per field per crop-year; stand-age decay is applied twice; the cure forecast is not published; the premium is stored per bushel for a tonne crop.
- **Evidence:** `crops/alfalfa#ALF-01`..`#ALF-04`, `#ALF-09`, `#ALF-10`, `consequences/crops/14-alfalfa#AL-2`.
- **Files:** `engine/crop-completion.ts#expectedCutsPerYear`, `engine/forage.ts#forageCutBlockReason`, `engine/crop-quality.ts#alfalfaForageQuality`, `#alfalfaStandAgeFactor`, `engine/agronomy.ts` (1989-2007), `engine/observability.ts` field status.
- **Change:** Derive cuts from the reachable GDD budget and use it in yield/NAV; key the cut guard to the stand cut index; gate month-kind harvests; apply stand age once; publish 7-day hay moisture; give the premium a tonne unit.
- **Acceptance:** a full season reaches the documented cuts (or economics divide by the reachable count) and annual yield approaches 6 t/ac; a second regrowth can be mowed and baled with its own rain pricing; field status shows projected moisture.

### WP-C09 Legume nitrogen bookkeeping (P1)
- **Problem:** Fixation suppression by soil N is gated on `returnsToOrganicPoolAtTermination` so soybean never suppresses; alfalfa harvest settlement uses the unsuppressed fraction; the dry-bean 15 lb/ac credit has no writer; the rotation-seam legume credit is a flat 40 lb/ac while the harvest debit is yield-scaled.
- **Evidence:** `crops/soybean#SBA-02`, `alfalfa#ALF-12`, `dry-bean#DRY-10`, `corn-soybean-rotation-seam#CS-02`.
- **Files:** `engine/nutrient-demand.ts#cropNitrogenFixationFraction` (539-549), `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`, `#applyCropNutrientUptake` (247), `engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC` (191-196).
- **Change:** Gate suppression on a legume/fixation flag; pass pre-settlement soil N into settlement; bank the credit for every crop with a positive credit; derive the credit from settled fixed N with the catalog constant as a floor (or document the flat estimate).
- **Acceptance:** soil N at 180 kg/ha lowers soybean fixation below 0.3; an N-rich alfalfa field exports the same effective N the uptake model assumed; a dry-bean harvest credits 15 lb/ac once and consecutive dry bean does not stack; the pool never goes negative.

### WP-C10 Rotation history and pathogen host groups (P1)
- **Problem:** `withPlantingHistoryQuality` has no production caller, so rotation bonuses/penalties never persist; field history is year-authoritative so a cover row is overwritten; barley has interval 1 despite sharing the small-grain/Fusarium group; canola is absent from Sclerotinia; cut flowers/ornamentals default to 1; infection never spreads to neighbours; corn vs corn_early are treated as different crops.
- **Evidence:** `crops/corn-soybean-rotation-seam#CS-01`, `barley#BAR-09`, `canola#CAN-07`, `ornamental-sunflower#OS-05`, `#OS-08`, `cut-flowers#CF-07`, `consequences/crops/11-barley#BG-4`, `02-corn-early#CE-N2`, `17-ornamental-sunflower#OS-05`, `03-soybean#SB-L1`.
- **Files:** `engine/field-history.ts#plantingRotationQuality` (660-700), `#withFieldHistory` (27-49), `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`, `#ROTATION_PATHOGEN_HOST_GROUPS`, `#rotationPathogenPressure`, `#refinedRotationQualityFactor`, `engine/crop-zones.ts` inoculum (1951-1958), `engine/yield.ts#consecutiveCornSeasons`, `engine/pests.ts#advancePestPressure`.
- **Change:** Call `withPlantingHistoryQuality` in the planting path; keep per-zone/double-crop rows or a separate cover series; export one `pathogenHostGroupFor(cropId)` and use it in rotation, inoculum, consecutive penalties and blight history; set explicit intervals for the named crops; seed bounded neighbour pressure or document non-spread.
- **Acceptance:** soybean after corn starts at 1.02x and corn after corn is penalised; terminated cover is the predecessor; sunflower→canola reports shared pressure; corn→corn_early incurs the same penalty as corn→corn; an adjacent infected field raises a clean field's pressure.

### WP-C11 Contract identity and settlement mode (P1)
- **Problem:** `hasOpenContractForCrop` reads only `state.market.contracts` while `sign_specialty_contract` writes a separate store, so harvest books the 0.8 spot fallback despite a committed buyer; `contractSettlementMode` reports spot fallback for crops the sale gate refuses without a contract, and the haircut persists after signing.
- **Evidence:** `consequences/crops/07-sunflower#F3`, `08-canola#K1`, `09-pumpkin#P3`, `10-dry-bean#DB5`, `12-potato#PT-3`, `09-pumpkin#P2`, `crops/pumpkin#PUM-07`.
- **Files:** `engine/crop-completion.ts#hasOpenContractForCrop`, `tools/registry/markets-specialty.ts#sign_specialty_contract`, `engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS`, `#contractSettlementMode` (1069-1108), `engine/market-sale-paths.ts#settledLotPriceCents` (127, 572-577).
- **Change:** OR signed specialty contracts into `hasOpenContractForCrop` (or pass `hasCommittedBuyer`), and choose one authority: drop strict crops from the fallback set or return `no_contract` and reprice when signed.
- **Acceptance:** sign then harvest → `contractSettlementMode: 'contract'` with factor 1; no contract → 0.8 with the recorded reason; a signed contract never shows the refusal.

### WP-C12 Flower enterprise: demand, cooler, labour and settlement (P1)
- **Problem:** Florist demand (120-480 bunches) is far below production (5,400-12,000/acre), so most output clears at cull against fixed cooler/labour cost; the cooler gate at cut is serviceability-only and the lot is not linked; `postFlowerCutLabour` refusal is ignored and wages post anyway with no shift-cap update; `settleFloristDemand` force-culls the untouched remainder and records an `ok:true` zero-revenue row that blocks retry; one-year stands survive the year boundary and renew cuts; rain/wind bloom damage is hardwired to zero; the flowering projection is stale after reset.
- **Evidence:** `crops/cut-flowers#CF-01`..`#CF-07`, `ornamental-sunflower#OS-01`..`#OS-08`, `consequences/crops/16-cut-flowers#CF-01`..`#CF-05`, `17-ornamental-sunflower#OS-01`..`#OS-04`.
- **Files:** `engine/flower-enterprise.ts#floristDemandCapBunches`, `#settleFloristDemand`, `#advanceFlowerEnterpriseNight`, `engine/infrastructure-assets.ts#flowerCoolingGate`, `#flowerCoolerCapacityGate`, `engine/labor.ts#postFlowerCutLabour`, `engine/crop-completion.ts#applyFlowerHarvestCompletion`, `#advanceFieldCrop`, `engine/phenology.ts#flowerCutCycleForYear`, `#predictedFloweringDayFor`.
- **Change:** Scale demand with enterprise size or add buyers/contracts and re-calibrate the yield ceiling; call the capacity gate and stamp the structure id at cut; refuse completion with the labour reason and enabling tool; remove only taken bunches and record a row only when settled > 0; expire stands by `standLifeYears` regardless of kind and renew only survivors; pass weather-derived rain/wind damage; recompute the projection on reset.
- **Acceptance:** a 1-acre block clears most bunches at florist grades; an over-capacity cut queues `COOLER_FULL` and a failed cooler drops grade next Night; no worker → `PRECONDITION_FAILED` with the stand intact; selling 10 of 100 leaves 90 florist_a; cull-only returns `QUALITY_REFUSED` with no row; a day-365 crossing clears a one-year stand with no year-2 cut.

### WP-C13 Perennial block care, disease and holding (P1/P2)
- **Problem:** The mandated thin has no bearing benefit (blocks start at target, so a thin at target pays cash for nothing); `recordBlockDiseasePressure` has no caller; fruit lots are stamped instant-sale with no cooler or elapsed-time read; advisory yield rows can evict real biennial history.
- **Evidence:** `consequences/crops/18-apple-orchard#AP-01`, `#AP-04`, `19-grape-vineyard#GR-03`, `#GR-04`, `21-cherry-orchard#CH-02`, `#CH-04`, `22-strawberry-planting#ST-01`, `20-peach-orchard#PE-04`.
- **Files:** `engine/perennial-blocks.ts#thinFruit`, `#perennialBlockFactor`, `#recordBlockDiseasePressure`, `#recordBlockYield`, `#boundedYieldHistory`, `engine/market-sale-paths.ts` `sellPerennialFruitLot`.
- **Change:** Reward an in-window thin at target (or drop it from the mandatory matrix); stamp disease from a live source; add bounded fruit holding decay or document instant sale; trim advisory rows before real rows.
- **Acceptance:** a thin at target raises the factor above untrimmed; a damp season raises disease and lowers the factor; warm-held fruit loses value; advisory calls never change the biennial factor.

### WP-C14 Storage and drying quality calibration (P1)
- **Problem:** `mycotoxinRiskIndex` uses a fixed 14% baseline; oilseed heating uses a fixed 15%/15 C gate; the potato cellar clock reuses the temporary-holding window; the sugar-beet clamp defaults to `protected`; drying air is capped at 60 C; barley germination decay is skipped for malting/feed lots.
- **Evidence:** `consequences/crops/07-sunflower#F8`, `08-canola#K2`, `12-potato#PT-2`, `13-sugar-beet#SB-2`, `crops/barley#BAR-05`.
- **Files:** `engine/drying.ts#mycotoxinRiskIndex`, `#MAX_DRYING_AIR_TEMP_C`, `#maxDryingAirTempCForCrop`, `engine/storage-logistics.ts#SILO_HEATING_OILSEED_THRESHOLDS`, `engine/crop-quality.ts#rootHoldingDays`, `#potatoCellarRotSharePct`, germination decay (1483-1528), `tools/registry/storage.ts`.
- **Change:** Derive moisture/heating/drying limits from each profile, give root crops their own storage-life window, derive clamp condition from persisted readings, feed holding days into germination settlement.
- **Acceptance:** a 12% oilseed held warm raises heating and mycotoxin risk; 30-day potato rot stays below the ceiling; no frost argument no longer yields `protected`; a 60-day malting lot loses germination.

### WP-C15 Unharvested carryover and free termination (P0)
- **Problem:** Planting never writes a history row, markers exist only for pumpkin/dry bean, and `terminate_crop` clears a stand with no row or cost - so a skipped harvest is invisible to next-season fitness, rotation and alerts.
- **Evidence:** `consequences/crops/01-corn#C-01`, `03-soybean#SB-H2`, `10-dry-bean#DB3`, `09-pumpkin#P4`.
- **Files:** `engine/field-history.ts#withPlantingHistoryQuality` (685), `#UNHARVESTED_HISTORY_MARKERS` (710-714), `#unharvestedCarryoverFitnessFactor` (766-798), `engine/crop-completion.ts#applyPlantCompletion` (758, 819-831), `terminate_crop` (1721-1734), `engine/observe-alerts.ts` (1092-1105), `engine/yield.ts#consecutiveCornSeasons` (46-59).
- **Change:** Write one yield-less planting-history row at stand creation (or a generic marker for any yield-less prior row); include every crop in the marker/host lookup; charge a termination cost or stamp `unharvested_*` before clearing; count rotation seasons from planting rows; fix the alert's crop lookup.
- **Acceptance:** plant, skip harvest, replant → fitness ≤ 0.94 with a correctly named alert; terminating a mature stand writes a row plus a cost; harvested seasons and terminated failed covers keep no penalty.

### WP-C16 Equipment crop scope on planting and harvest (P2)
- **Problem:** Empty `crop_scope` is treated as unrestricted and the effective-implement check covers only header/specialist, so a universal planter is accepted for potato (and barley has no drill), and a combine can harvest alfalfa when a mower exists.
- **Evidence:** `crops/potato#POT-04`, `alfalfa#ALF-06`, `barley#BAR-07`.
- **Files:** `engine/scheduler/machine-capability.ts#headerCoversCrop` (94), `catalog/data/equipment.json`, `scheduler`.
- **Change:** Require a scope-covering implement for root/tuber and hay, treat empty scope as inapplicable there, add a grain drill or scope planters away, route hay harvests through `mow_forage`.
- **Acceptance:** potato with `planter_8row` is refused while `potato_planter_4row` succeeds; a combine is refused for alfalfa with `CROP_SCOPE_MISMATCH` while the forage cutter is accepted; corn with the row-crop planter is unchanged.

### WP-C17 Programme identity gates and quality specs (P1)
- **Problem:** Programme terms list documents and quality specs (oil/FFA, oleic composition, moisture/test weight, cleanout) but the gate checks only identity paperwork; `grainPathCleanoutMetFor` is not wired at the harvest mint; `allowedCropIds` is undefined for most programmes so any crop is accepted.
- **Evidence:** `crops/canola#CAN-04`, `sunflower#SUF-07`, `soybean#SBA-06`, `oats#OA-02`, `sorghum#SG-07`, `soybean#SBA-07`, `corn#CG-04`, `corn-early#CE-06`.
- **Files:** `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `#specialtyIdentityGates`, `#specialtyProgrammeAcceptsCrop`, `engine/harvest.ts#grainPathCleanoutMetFor` (783), `tools/registry-work-order-harvest.ts`.
- **Change:** Add persisted-lot-evidence gates (oil quality/spec, composition, moisture/test weight), require the named documents and refuse `IDENTITY_GATES_FAILED`, wire cleanout into the mint (or document one gate), give every programme an explicit `allowedCropIds`.
- **Acceptance:** an in-band lot with complete evidence earns the premium and an out-of-band or paper-only lot earns 0; a corn lot under ip_sorghum/high_oleic_soybean is refused by scope; insufficient cleanout drops an IP claim; caller-supplied quality is ignored.

### WP-C18 Hive rental and field-scoped pollination (P1)
- **Problem:** `pollinationOffers` returns nothing without live colonies, no tool sells hive service, and `effectiveHives` counts every farm colony for every field.
- **Evidence:** `crops/canola#CAN-02`, `pumpkin#PUM-04`, `sunflower#SUF-08`.
- **Files:** `tools/livestock/registry-apiary-contracts.ts` (59-180), `engine/bees.ts#effectiveHives`, `#rentedHivesForField` (793-837).
- **Change:** Add hive-rental booking (cash debit, field-scoped credit) or accept NPC-backed offers; scope owned hives to colonies assigned near/on the field.
- **Acceptance:** a grower with no apiary pays for 20 hives at bloom and the pollination factor rises; a hive on field A no longer lifts field B; without payment the factor is neutral.

### WP-C19 Per-crop coverage gaps (P1)
- **Problem:** Canola and pumpkin have no pest profile; potato PVY/blackleg are advisory with no grade channel; sunflower has no sclerotinia window alert; winter wheat has no Fusarium window, protein/milling grade or Feekes marker; oats/sorghum lack advertised sale channels; dry bean/pumpkin lack varieties; pumpkin lacks a Ky entry; sunflower's Ky map omits seed fill; potato has no heat rule; sugar beet no bolting response; sunflower no replant trigger.
- **Evidence:** `crops/canola#CAN-03`, `potato#POT-06`, `sunflower#SUF-09`, `winter-wheat#WW-07`, `pumpkin#PUM-03`, `#PUM-09`, `#PUM-12`, `oats#OA-01`, `sorghum#SG-01`, `dry-bean#DRY-09`, `potato#POT-09`, `sunflower#SUF-05`, `#SUF-10`, `sugar-beet#SGB-06`, `winter-wheat#WW-06`, `#WW-13`, `corn-early#E-02`.
- **Files:** `engine/pests.ts#PEST_PROFILES` (349-500), `#CROP_SPRAY_WINDOWS` (1250-1291), `engine/yield.ts#WATER_STRESS_KY`, `catalog/data/markets/markets.json`, `engine/varieties.ts#VARIETIES`, `engine/timing-curves.ts#REPLANT_TRIGGERS`.
- **Change:** Add provisional profiles/windows per crop tagged estimate/low, persist pressure for advisory diseases, extend Ky/stage maps and heat/bolting/replant rules, add missing market channels, add two provisional varieties per crop.
- **Acceptance:** a wet flowering canola/sunflower field raises a spray alert and an unsprayed stand loses grade; a high-PVY stand loses grade; an unlisted channel refuses with a specific code; a selected variety changes maturity/sensitivity.

### WP-C20 Insurance/RMA coverage decision (P2)
- **Problem:** `RMA_CROP_PROFILES` covers only 5 crops; pumpkin and flowers cannot enrol though a June-15 deadline is published elsewhere; alfalfa's day-250 deadline is advisory; corn_early has a full provisional profile despite a non-RMA description.
- **Evidence:** `crops/pumpkin#PUM-06`, `cut-flowers#CF-04`, `corn-early#CE-03`, `alfalfa#ALF-11`, `ornamental-sunflower#OS-04`.
- **Files:** `engine/calibrated-finance.ts#RMA_CROP_PROFILES` (134-215), `engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS`, `tools/registry/insurance.ts` (296-302).
- **Change:** Decide one story per crop: add a provisional profile or publish the deadline as advisory and refuse prevented-planting claims without a profile; resolve corn_early's contradiction.
- **Acceptance:** enrolment succeeds for pumpkin/flowers with a shared calendar, a post-deadline prevented-planting claim is refused, and corn_early's tool and table tell one story.

### WP-C21 Planting timing authority (P1)
- **Problem:** Early planting is unpriced for calibrated crops (`lossPerDayEarly` skipped); whole-field and zoned planting use different curves (calibrated vs legacy); run days are compared to Jan-based days in alfalfa; RMA final dates disagree with catalog windows.
- **Evidence:** `consequences/crops/01-corn#C-05`, `02-corn-early#E-04`, `04-winter-wheat#W-04`, `05-oats#O-04`, `03-soybean#S-03`, `11-barley#BG-5`, `14-alfalfa#AL-1`, `02-corn-early#CE-N1`.
- **Files:** `engine/timing-curves.ts#calibratedPlantingYieldFactor` (433-450), `#CALIBRATED_PLANTING_WINDOWS` (334), `engine/crop-completion.ts` (815-829), `engine/crop-zones.ts#plantZone` (496-499), `catalog/calendar.ts`.
- **Change:** Add a symmetric early tier; use one timing authority in both paths; convert run days with `janDayOfYearFromRunDay`; align RMA and catalog windows.
- **Acceptance:** planting well before the optimum on warm soil yields factor < 1 and in-optimum exactly 1; the same planting day prices identically on both paths.

### WP-C22 Frost hardiness authority (P1)
- **Problem:** `FROST_CROP_HARDINESS_C` is published but `hardinessThresholdC` defaults to 0 C and does not read it; oilseed sunflower is missing while its ornamental sibling is listed.
- **Evidence:** `consequences/crops/16-cut-flowers#CF-04`, `17-ornamental-sunflower#OS-04`, `07-sunflower#F9`.
- **Files:** `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `#FROST_TENDER_CROPS`, `engine/crop-kill-gates.ts#hardinessThresholdC`, `engine/weather.ts#frostHarvestGate`.
- **Change:** Make `hardinessThresholdC` read the single table, add sunflower, keep provisional disclosure.
- **Acceptance:** a -1 C forecast is damaging in both paths; +3 C is ungated.

### WP-C23 Dead/duplicate helpers and next-tool hints (P2)
- **Problem:** `advanceStandDayWithClimate` has no caller; `cropCoefficient(cropId, stage)` ignores cropId; `crustingStandFactor` duplicates the live crusting function with a hard-coded loam; `lodgingLossFactor` duplicates the combine haircut; `waterStressFactor` is legacy; `greenSnapFactor` is never called; `get_field_status` publishes no lifecycle `nextTool`; winter-wheat refusal names `end_day`.
- **Evidence:** `crops/corn#CG-01`..`#CG-03`, `corn-early#CE-01`, `#CE-09`, `soybean#SBA-09`, `canola#CAN-06`, `winter-wheat#WW-12`, `oats#OA-08`, `#OA-09`, `sorghum#SG-09`, `#SG-10`, `soybean#SBA-10`, `winter-wheat#WW-10`, `#WW-11`, `dry-bean#DRY-08`, `pumpkin#PUM-11`, `sunflower#SUF-12`.
- **Files:** `engine/phenology.ts#advanceStandDayWithClimate` (1129), `engine/weather.ts#cropCoefficient`, `engine/timing-curves.ts#greenSnapFactor` (266), `#crustingStandFactor` (233), `engine/yield.ts#waterStressFactor` (94), `#lodgingLossFactor` (170), `engine/harvest.ts#combineLossFromSettings`, `tools/registry/observability.ts#getFieldStatus` (497-1222).
- **Change:** Wire green snap into vegetative settlement as a bounded stand loss; collapse each duplicate pair to one authority; key ET bands by crop group or rename; add a validated `nextTool` per field row and report the horizon-extension tool.
- **Acceptance:** a 110 km/h V8 wind lowers stand and yield while a mature stand is unaffected; clay and loam differ at the same rain event; a mature row returns `harvest_field`, a pollination-deficit row `manage_bees`, a bare field `plant_field`, and no hint names an unregistered tool.

### WP-C24 Published magnitudes and units (P2)
- **Problem:** Legacy numbers outlive their source: barley planting optimum outside its catalog window; cover-mix/pumpkin soil-temperature gates disagree with catalog; oats final planting day after the window; alfalfa price 20,000 vs 15,000¢/t; barley protein band; soybean variety 1,320 vs 1,450 GDD; corn magnitudes provisional; dry bean/pumpkin quote in bu while lots are pounds; dry-bean engine pollination 0.6 vs catalog null; potato pollination identity absent; sorghum market 500 vs catalog 450; oats 350 vs 400; elevator shrink unpublished.
- **Evidence:** `crops/barley#BAR-06`, `#BAR-08`, `pumpkin#PUM-10`, `#PUM-13`, `cover-mix#CM-09`, `oats#OA-07`, `alfalfa#ALF-08`, `soybean#SBA-08`, `#SBA-12`, `corn#CG-08`, `corn-early#CE-05`, `dry-bean#DRY-06`, `#DRY-07`, `potato#POT-08`, `consequences/crops/06-sorghum#SO-M2`, `#SO-L1`, `05-oats#OO-L2`, `04-winter-wheat#WW-L1`.
- **Files:** `engine/timing-curves.ts#PLANTING_SLOPES`, `engine/markets.ts#MARKET_PRICE_UNITS` (324-330), `#MARKET_PROFILES`, `catalog/data/crops/*.json`, `engine/bees.ts#CROP_POLLINATION` (634-660), `engine/varieties.ts#VARIETIES`, `catalog/data/grain-handling.json`, `engine/elevator.ts#elevatorScaleShrink` (248-287).
- **Change:** Pick one authority per number (prefer catalog/source) and align the other; add unit rows for dry bean/pumpkin; reconcile pollination tables; publish clamped variety values; add a shrink band.
- **Acceptance:** each guide readout equals the value settlement uses; a dry-bean/pumpkin limit order is no longer unit-rejected while grain stays bu; catalog and engine agree for dry-bean pollination; 15% wheat pays fewer bushels.

### WP-C25 Pre-event observability (P2)
- **Problem:** Alerts fire after the consequence (perennial winter injury stamped on the cold Night); deadline notices are missing (flower cut windows, harvest windows); crop-bound spray/frost lookbacks use regional weather or omit the crop.
- **Evidence:** `consequences/crops/07-sunflower#F7`, `16-cut-flowers#CF-05`, `09-pumpkin#P7`, `18-apple-orchard#AP-05`.
- **Files:** `engine/perennial-blocks.ts#blockWinterInjuryPctForCold`, `#perennialBlockAlerts`, `engine/flower-enterprise.ts#advanceFlowerEnterpriseNight`, `engine/pests.ts#CROP_SPRAY_WINDOWS`, `engine/crop-completion-harvest.ts` frost lookback, `engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`.
- **Change:** Add forecast and deadline observations with the enabling tool before the event; feed crop-specific pressure into spray alerts; resolve field microclimate through `weatherForField`.
- **Acceptance:** a forecast frost or closing window alerts before the Night with the correct tool; a sheltered field is not charged for a regional frost.

## 5. Suggested session split

| Sub-session | Work packages | Rationale |
|---|---|---|
| A - Zoned parity | WP-C01 (P0) | Must land first; touches the shared path every other WP tests on |
| B - Units, storage, settlement | WP-C04, WP-C14, WP-C15 | Grain-handling authority + carryover |
| C - Cover crops & rotation | WP-C02, WP-C10 | Shared history/credit seams |
| D - Windows, horizon, timing | WP-C03, WP-C21, WP-C22 | Calendar authority |
| E - Yield & seed economics | WP-C05, WP-C06, WP-C09 | Potential/uptake/N balance |
| F - Enterprise chains | WP-C07, WP-C08, WP-C12, WP-C13, WP-C18 | Crop-specific loops |
| G - Contracts & programmes | WP-C11, WP-C17, WP-C19, WP-C20 | Programme identity/premiums |
| H - Hygiene | WP-C16, WP-C23, WP-C24, WP-C25 | Low-severity drift |

## 6. Coordination and deferral notes

- Before editing `crop-zone-commit.ts`, `crop-zones.ts`, `crop-completion.ts` or `crop-quality.ts`, check for in-progress claims (other session / `LEDGER.json`) and `git status`; if contended, **defer to the back of your queue**.
- `core_proposals/02` already frames the backlog side; link it.
- Owner decisions: pound-grain unit policy; fruit holding risk; mandatory vs beneficial thinning; cover-mix watermark; corn_early RMA; canola sclerotinia; clamp protection default; harvest windows advisory vs binding; yield ceilings clamp.

## 7. Definition of done

- Each P0/P1 WP has targeted positive/negative tests and a re-read of a representative audit per crop family.
- Only targeted checks; never the full suite or check chain.
- Record closed finding ids and update the progress note.
