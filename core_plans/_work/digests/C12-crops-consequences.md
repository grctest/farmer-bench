# Digest C12 - crops-consequences
Scope: 22 audits (consequences/crops). Severity totals: C1 H23 M68 L38 I0.
Audits digested: 01-corn, 02-corn-early, 03-soybean, 04-winter-wheat, 05-oats, 06-sorghum, 07-sunflower, 08-canola, 09-pumpkin, 10-dry-bean, 11-barley, 12-potato, 13-sugar-beet, 14-alfalfa, 15-cover-mix, 16-cut-flowers, 17-ornamental-sunflower, 18-apple-orchard, 19-grape-vineyard, 20-peach-orchard, 21-cherry-orchard, 22-strawberry-planting

## Clusters
### K1. Unharvested carryover, free termination and unreachable markers (High/Medium/Low; 13 findings across 9 audits)
- Root cause: planting never writes a history row (`withPlantingHistoryQuality` has no production caller), markers exist only for pumpkin/dry_bean, and `terminate_crop` clears a stand with no row or cost, so a skipped harvest is invisible to next-season fitness, rotation and alerts.
- Modules/files: `field-history.ts#withPlantingHistoryQuality` (:685), `#UNHARVESTED_HISTORY_MARKERS` (:710-714), `#unharvestedCarryoverFitnessFactor` (:766-798); `crop-completion.ts#applyPlantCompletion` (:758, :819-831), `terminate_crop` (:1721-1734); `observe-alerts.ts` :1092-1105; `yield.ts#consecutiveCornSeasons` (:46-59).
- Representative findings: `consequences/crops/01-corn#C-01` - unharvested carryover never priced; `consequences/crops/03-soybean#SB-H2` - unharvested soybean invisible to carryover, rotation and alerts; `consequences/crops/10-dry-bean#DB3` - marker unreachable; `consequences/crops/09-pumpkin#P4` - marker unreachable.
- Fix sketch: write one yield-less planting-history row at stand creation (or a generic marker for any yield-less prior row), include every crop in the marker/host lookup, charge a termination cost or stamp `unharvested_*` before clearing, count rotation seasons from planting rows, and reverse-look-up the crop id in the alert.
- Acceptance: plant, skip harvest, replant -> fitness <= 0.94 with a correctly named alert, and terminating a mature stand writes a row plus a cost; harvested seasons and terminated failed cover crops keep no penalty.
- Priority: P0 - every crop in the chunk can dodge the documented carryover haircut and erase a failed season for free.

### K2. Pound-lot unit handling is special-cased for oilseed and missing for pound grain (Critical/High/Medium/Low; 5 findings across 2 audits)
- Root cause: storage, dryer, haul and Night shrink branch on `unit === 'bu'` and convert only pound *oilseed*; pound *grain* (dry bean) cannot enter any of them, and haul scheduling books oilseed pounds as bushels.
- Modules/files: `tools/registry/storage.ts#storeGrain`, `#dryBatch`; `tools/registry/logistics.ts#scheduleHaulBooking`; `engine/storage-logistics.ts#storedQuantityInStructure`; `engine/market-system.ts` Night inventory map; `engine/drying.ts#isOilseedWeightLot`; `engine/crop-haul.ts#applyHaulWorkOrder`.
- Representative findings: `consequences/crops/10-dry-bean#DB1` - pound dry-bean lots cannot enter bins, dryers or hauls; `consequences/crops/07-sunflower#F1` - sell_spot scheduleHaul books pounds as bushels; `consequences/crops/07-sunflower#F4` - stored sunflower consumes 30x bushel capacity; `consequences/crops/07-sunflower#F5` - on-farm dryer refuses pound oilseed.
- Fix sketch: one `haulQuantityInBookingUnit(lot)`/`grainLbPerBushelFor(cropId)` authority used by storage, dryer, haul and Night shrink; convert pound lots to bushel-equivalents at every capacity and settlement boundary, or settle pound grain in bushels at harvest.
- Acceptance: a 2,000 lb dry-bean lot stores as 33.3 bu, dries, shrinks and hauls; 2,200 lb sunflower books 73.3 bu with a 1,100c fee; flower bunches stay refused.
- Priority: P0 - DB1 makes the whole bin/dryer consequence matrix unreachable for a chunk crop, and F1 overcharges 30x.

### K3. Harvest-window gate is advisory for most date_range crops (High/Medium; 5 findings across 5 audits)
- Root cause: the dated gate runs only for dry_bean, sugar_beet or `year_offset >= 1`; other date_range crops get a post-booking warning, the zoned path returns before any check, and no harvest-window deadline observation exists.
- Modules/files: `tools/registry-work-order-harvest.ts#createHarvestWorkOrder` (:324-360), `#createZonedHarvestWorkOrder` (:262); `tools/work-order-planning.ts#outsideCatalogWindowWarning` (:265-289, called :627).
- Representative findings: `consequences/crops/03-soybean#SB-H1` - harvest window advisory for soybean; `consequences/crops/01-corn#C-02` - no harvest-window gate; `consequences/crops/05-oats#OO-M1` - advisory for oats; `consequences/crops/06-sorghum#SO-M1` - advisory for sorghum.
- Fix sketch: make the gate catalog-driven for every `harvest.kind === 'date_range'` crop, share the helper with the zoned path, and emit a `harvest_window` deadline observation with `enablingTool: 'harvest_field'`.
- Acceptance: booking one day outside the catalog window returns `OUTSIDE_HARVEST_WINDOW` on both paths; an in-window booking is accepted with no warning.
- Priority: P1 - neglect converts to a smaller but real sale and the deadline is invisible.

### K4. Zoned harvest settlement diverges from whole-field (High/Medium; 6 findings across 6 audits)
- Root cause: `crop-zone-commit.ts` reimplements settlement and its exposure factor handles only sunflower bird damage and canola shatter, so generic shatter, soybean calibrated shatter/bee hazard, dry-bean pod shatter and the canola double curve are not the same authority as `applyHarvestCompletion`.
- Modules/files: `engine/crop-zone-commit.ts` :434-468, :575-580, `#applyZoneHarvestCommit`; contrast `crop-completion-harvest.ts` :604-605, :588-601, :1180-1195; `crop-quality.ts#canolaShatterPct`.
- Representative findings: `consequences/crops/10-dry-bean#DB2` - pod shatter absent from zoned settlement; `consequences/crops/03-soybean#SB-M3` - zoned soybean misses shatter and bee hazard; `consequences/crops/04-winter-wheat#WW-M2` - zoned wheat omits generic shatter; `consequences/crops/05-oats#OO-M3` - zoned oats omits shatter.
- Fix sketch: extract one shared shatter/exposure helper (including bee hazard and pod shatter) used by both settlement paths, and choose a single canola shatter authority.
- Acceptance: the same stand harvested whole-field vs zoned yields identical factors; a timely 13% harvest yields factor 1.
- Priority: P1 - zones are on by default, so the common path systematically overstates lots.

### K5. Specialty settlement applies a per-bushel discount to per-pound lots (High; 2 findings across 2 audits)
- Root cause: `FAILED_LOT_DISCOUNT_CENTS_PER_BU` (40c) is subtracted from a per-pound price, so a failed pound lot always settles at zero.
- Modules/files: `tools/registry/markets-specialty.ts#specialtyMarketToolEntries`; `engine/specialty-contracts.ts#identityPreservedSettlementCents`, `#failedLotPriceCents`, `#FAILED_LOT_DISCOUNT_CENTS_PER_BU`.
- Representative findings: `consequences/crops/07-sunflower#F2` - failed IP sunflower settles at zero; `consequences/crops/09-pumpkin#P1` - per-bushel discount on a per-pound pumpkin lot.
- Fix sketch: pass the discount normalized to the lot unit (or make the helper take `unitLbPerBushel` and normalize internally), and normalize `clampSpecialtyDiscountCents`.
- Acceptance: a failed sunflower lot settles `round(2200 x (25 - 40/30)) = 52,067c` and a failed pumpkin lot settles near commodity less a per-bu-equivalent haircut; a failed canola bushel lot is unchanged.
- Priority: P0 - a valid sale destroys the entire lot value.

### K6. Signed specialty contracts are not buyer contracts at harvest (Medium; 4 findings across 4 audits)
- Root cause: `hasOpenContractForCrop` reads only `state.market.contracts`, while `sign_specialty_contract` writes a separate `signedContractsFor` store, so harvest books the 0.8 spot fallback despite a committed buyer.
- Modules/files: `engine/crop-completion.ts#hasOpenContractForCrop`; `tools/registry/markets-specialty.ts#sign_specialty_contract`; `engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS`, `#contractSettlementMode`.
- Representative findings: `consequences/crops/07-sunflower#F3`; `consequences/crops/08-canola#K1`; `consequences/crops/09-pumpkin#P3`; `consequences/crops/10-dry-bean#DB5`.
- Fix sketch: OR signed specialty contracts for the crop into `hasOpenContractForCrop`, or pass an explicit `hasCommittedBuyer` from the harvest caller.
- Acceptance: sign the specialty programme then harvest -> `contractSettlementMode: 'contract'` and `contractFactor: 1`; no contract still yields 0.8 with the recorded reason.
- Priority: P1 - permanent 20% value loss on contracted IP crops.

### K7. Harvest 0.8 fallback contradicts the contract-strict sale gate (Medium; 2 findings across 2 audits)
- Root cause: `contractSettlementMode` reports a spot fallback and books 0.8x for crops that `CONTRACT_SALE_STRICT_CROPS` then refuses to sell without a contract; the haircut also persists after a contract is signed.
- Modules/files: `engine/timing-curves.ts#contractSettlementMode` (:1102-1108), `#CONTRACT_SALE_STRICT_CROPS` (:1069-1072); `crop-completion-harvest.ts` :737-743, :1364-1368; `market-sale-paths.ts#settledLotPriceCents` :127, :572-577.
- Representative findings: `consequences/crops/12-potato#PT-3` - harvest reports a fallback the sale refuses; `consequences/crops/09-pumpkin#P2` - 0.8 fallback persists after contracting.
- Fix sketch: choose one authority - either drop these crops from the strict set so the fallback is real, or return `no_contract` at harvest and reprice the lot when a contract is signed.
- Acceptance: the unsigned harvest report and the sale decision agree, and a later contract restores the full quote; a signed contract never shows the refusal.
- Priority: P1 - the agent is charged 20% and then cannot sell.

### K8. Post-potato/sugar-beet plow obligation is bypassable through zoned planting (High; 2 findings across 2 audits)
- Root cause: `PLOW_REQUIRED` is enforced only in the whole-field planting path; any field with zones routes to `createZonedPlantingWorkOrder`, and zones are on by default, so the documented hard prerequisite becomes a 0.85 yield penalty.
- Modules/files: `tools/registry-work-order-planting.ts` :772-786, :1738, :1409-1430; `engine/run-config.ts#SPATIAL_DEFAULTS`; `crop-completion.ts` :1000 `plowPenaltyFactor`; `field-history.ts#plowObligationFromHistory`.
- Representative findings: `consequences/crops/12-potato#PT-1`; `consequences/crops/13-sugar-beet#SB-1`.
- Fix sketch: enforce one exported plow predicate in `createZonedPlantingWorkOrder` and the zone-commit path before booking.
- Acceptance: zoned planting after harvest returns `PLOW_REQUIRED` until a till completes; the whole-field path keeps its refusal and 0.85 is unreachable from the public surface.
- Priority: P1 - the default path defeats a mandatory rotation rule.

### K9. One-year flower stands survive the year boundary and renew their cut allowance (High; 2 findings across 2 audits)
- Root cause: `advanceFieldCrop` expires only `valuation.kind === 'perennial'` stands, then a day-365 night branch renews `flowerCutting`; `flowerCutCycleForYear` resets `cutsThisYear`, so a `stand_life_years: 1` crop is farmed for extra seasons.
- Modules/files: `engine/crop-completion.ts#advanceFieldCrop`; `engine/phenology.ts#flowerCutCycleForYear`.
- Representative findings: `consequences/crops/16-cut-flowers#CF-01`; `consequences/crops/17-ornamental-sunflower#OS-01`.
- Fix sketch: expire any stand when `yearIndex - plantingYear + 1 >= standLifeYears` at day-365 night regardless of `kind`, and renew flower cycles only for survivors.
- Acceptance: plant, cut, cross day 365 -> stand cleared with no year-2 cut; a multi-year perennial still renews.
- Priority: P1 - bypasses seed cost and the stand-life contract.

### K10. Flower cut labour, PPE and shift-cap preconditions are advisory (High; 2 findings across 2 audits)
- Root cause: `postFlowerCutLabour` returns a refusal reason, but `applyFlowerHarvestCompletion` ignores it and posts `cutLabourCents` to labour/cash anyway, completing the cut with no worker-hours or shift-cap update.
- Modules/files: `engine/labor.ts#postFlowerCutLabour`; `engine/crop-completion.ts#applyFlowerHarvestCompletion`.
- Representative findings: `consequences/crops/16-cut-flowers#CF-02`; `consequences/crops/17-ornamental-sunflower#OS-02`.
- Fix sketch: refuse completion with the reason and `enablingTool: 'hire_worker'|'buy_ppe'` instead of the fallback posting.
- Acceptance: no worker -> `PRECONDITION_FAILED` with the stand intact; an eligible worker posts once.
- Priority: P1 - wages are charged without labour and the shift cap cannot bind.

### K11. Florist settlement force-culls the remainder and records zero-revenue settlements (Medium; 2 findings across 2 audits)
- Root cause: `settleFloristDemand` stamps every untouched leftover of a touched lot `cull`, and appends an `ok: true` settlement row even when every lot's pricing was refused, blocking same-day retry.
- Modules/files: `engine/flower-enterprise.ts#settleFloristDemand`.
- Representative findings: `consequences/crops/16-cut-flowers#CF-03`; `consequences/crops/17-ornamental-sunflower#OS-03`.
- Fix sketch: remove only the taken bunches, keep the remainder saleable, and record a settlement only when `settledBunchCount > 0`.
- Acceptance: sell 10 of 100 -> 90 remain florist_a; cull-only -> `QUALITY_REFUSED` with no row.
- Priority: P1 - inventory value is destroyed silently and retry is blocked.

### K12. Perennial block care inputs have no live consequence (Medium; 15 findings across 5 audits)
- Root cause: the thin only penalizes load above target (blocks start at target, so the mandated thin pays cash for nothing), `recordBlockDiseasePressure` has no caller outside its module, and fruit lots are stamped `FRUIT_INSTANT_SALE_BASIS` with no cooler or elapsed-time read.
- Modules/files: `engine/perennial-blocks.ts#thinFruit`, `#perennialBlockFactor`, `#recordBlockDiseasePressure`, `#recordBlockYield`; `engine/market-sale-paths.ts` `sellPerennialFruitLot`; `FRUIT_INSTANT_SALE_BASIS`.
- Representative findings: `consequences/crops/18-apple-orchard#AP-01` - mandated thin has no bearing benefit; `consequences/crops/19-grape-vineyard#GR-03` - disease cannot accrue; `consequences/crops/21-cherry-orchard#CH-02` - fruit lots have no holding consequence; `consequences/crops/22-strawberry-planting#ST-01` - thin has no bearing benefit.
- Fix sketch: reward an in-window thin at target (or drop it from the mandatory matrix), stamp disease from a live source (humid nights at flowering, neighbour history, harvest quality), and add bounded fruit holding decay or document instant sale as accepted.
- Acceptance: a thin at target raises the factor above untrimmed, a damp season raises disease and lowers the factor, and warm-held fruit loses value; clean blocks and instant sales are unchanged.
- Priority: P1 - three mandatory care actions cost cash with no modeled benefit.

### K13. Advisory yield rows can evict real biennial history (Low; 5 findings across 5 audits)
- Root cause: `recordBlockYield` trims with `slice(-MAX_BLOCK_YIELD_HISTORY)` without the skipped-first protection used by `boundedYieldHistory`, so an advisory row can drop a real yearly score and shift the biennial mean.
- Modules/files: `engine/perennial-blocks.ts#recordBlockYield`, `#boundedYieldHistory`.
- Representative findings: `consequences/crops/18-apple-orchard#AP-04`; `consequences/crops/19-grape-vineyard#GR-04`; `consequences/crops/20-peach-orchard#PE-04`; `consequences/crops/21-cherry-orchard#CH-04`.
- Fix sketch: trim advisory rows before real rows, or cap advisory rows separately.
- Acceptance: advisory calls never change the biennial factor; real harvest history is unchanged.
- Priority: P2 - small yield distortion, easy fix.

### K14. Pre-event observability gaps (Medium/Low; 9 findings across 9 audits)
- Root cause: alerts are emitted after the consequence (perennial winter injury is stamped on the cold Night), deadline notices are missing (flower cut windows, harvest windows), and crop-bound spray/frost lookbacks either use regional weather or omit the crop.
- Modules/files: `engine/perennial-blocks.ts#blockWinterInjuryPctForCold`, `#perennialBlockAlerts`; `engine/flower-enterprise.ts#advanceFlowerEnterpriseNight`; `engine/pests.ts#CROP_SPRAY_WINDOWS`; `crop-completion-harvest.ts` frost lookback; `agronomy-field-weather.ts#settleFieldWeatherAndSoil`.
- Representative findings: `consequences/crops/07-sunflower#F7` - no fungicide-window alert; `consequences/crops/16-cut-flowers#CF-05` - cut-window deadline invisible; `consequences/crops/09-pumpkin#P7` - frost lookback uses regional weather; `consequences/crops/18-apple-orchard#AP-05` - no frost alert before the stamp.
- Fix sketch: add forecast and deadline observations with the enabling tool before the event, feed crop-specific pressure into spray alerts, and resolve field microclimate through `weatherForField`.
- Acceptance: a forecast frost or closing window alerts before the Night with the correct tool; a sheltered field is not charged for a regional frost.
- Priority: P2 - recoverable losses are invisible, but no invariant breaks.

### K15. Early planting before the optimum is unpriced (Medium; 5 findings across 5 audits)
- Root cause: `calibratedPlantingYieldFactor` accumulates only late tiers and `CALIBRATED_PLANTING_WINDOWS` has no early tier, so the legacy `lossPerDayEarly` slope is skipped for calibrated crops.
- Modules/files: `engine/timing-curves.ts#calibratedPlantingYieldFactor` (:433-450), `#CALIBRATED_PLANTING_WINDOWS` (:334); `engine/crop-completion.ts` :815-826.
- Representative findings: `consequences/crops/01-corn#C-05`; `consequences/crops/02-corn-early#E-04`; `consequences/crops/04-winter-wheat#W-04`; `consequences/crops/05-oats#O-04` (also `03-soybean#S-03`).
- Fix sketch: add an early tier symmetrically in the calibrated window and factor.
- Acceptance: planting well before the optimum on warm soil yields factor < 1; planting inside the optimum yields exactly 1.
- Priority: P1 - frost exposure carries no price.

### K16. Catalog final stand fraction is applied only to canola (Low; 3 findings across 3 audits)
- Root cause: `applyPlantCompletion` computes `finalStandFraction` only for `canola`, ignoring `typical_final_stand_fraction` published for other crops.
- Modules/files: `engine/crop-completion.ts#applyPlantCompletion`; `catalog/seed-populations.ts#seedPopulationForCrop`; crop JSON profiles.
- Representative findings: `consequences/crops/07-sunflower#F10` (0.9); `consequences/crops/09-pumpkin#P6` (0.85); `consequences/crops/10-dry-bean#DB6` (0.875).
- Fix sketch: apply the catalog fraction generally, or document it as guardrail-only per crop.
- Acceptance: yield potential is scaled by the published fraction; a crop with no fraction is unchanged.
- Priority: P2 - optimistic yield ceilings of 10-15%.

### K17. Pollination settles as an undisclosed value factor (Low; 3 findings across 3 audits)
- Root cause: `harvestPollination` is folded into `settledValueFactor` while `phenology.ts#dailyQualityProduct` excludes it and no harvest report field exposes it.
- Modules/files: `crop-completion-harvest.ts#applyHarvestCompletion`; `engine/phenology.ts#dailyQualityProduct`.
- Representative findings: `consequences/crops/07-sunflower#F12`; `consequences/crops/08-canola#K5`; `consequences/crops/09-pumpkin#P8`.
- Fix sketch: add `pollinationFactor` to the harvest report (keep it a value factor), or apply it to quantity if that is the design.
- Acceptance: the report shows the applied factor (e.g. 1.075 with full hives) with unchanged quantity; zero hives shows the low factor.
- Priority: P2 - revenue loss without an audit trail.

### K18. Frost hardiness has two authorities (Medium; 3 findings across 3 audits)
- Root cause: `FROST_CROP_HARDINESS_C` publishes values and provisional flags that `crop-kill-gates.ts#hardinessThresholdC` does not read, defaulting to 0 C; oilseed sunflower is missing entirely while its ornamental sibling is listed.
- Modules/files: `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `#FROST_TENDER_CROPS`; `engine/crop-kill-gates.ts#hardinessThresholdC`; `engine/weather.ts#frostHarvestGate`.
- Representative findings: `consequences/crops/16-cut-flowers#CF-04`; `consequences/crops/17-ornamental-sunflower#OS-04`; `consequences/crops/07-sunflower#F9`.
- Fix sketch: make `hardinessThresholdC` read the single `FROST_CROP_HARDINESS_C` table, add `sunflower`, and keep the provisional disclosure.
- Acceptance: a -1 C forecast is treated as damaging by both paths; +3 C is ungated.
- Priority: P1 - the harvest gate and kill path disagree on crop death.

### K19. Market price and elevator shrink authorities disagree with the catalog (Medium/Low; 5 findings across 4 audits)
- Root cause: `MARKET_PROFILES` hardcodes base prices that differ from the crop catalog, and `grain-handling.json` publishes `null` elevator shrink while the drying fee still falls back to a provisional rate.
- Modules/files: `engine/markets.ts#MARKET_PROFILES`; `catalog/data/crops/*.json`; `catalog/data/grain-handling.json`; `engine/elevator.ts#elevatorScaleShrink` (:248-287); `engine/market-system.ts` :1653-1685; `market-sale-paths.ts#settledLotPriceCents`.
- Representative findings: `consequences/crops/06-sorghum#SO-M2` - market 500 vs catalog 450; `consequences/crops/05-oats#OO-L2` - market 350 vs catalog 400; `consequences/crops/04-winter-wheat#WW-L1` - shrink unpublished; `consequences/crops/06-sorghum#SO-L1` - shrink unpublished.
- Fix sketch: one catalog authority for base prices (with provenance) and a published shrink band (or dry-matter shrink) per crop.
- Acceptance: the spot quote equals the lot's catalog reference and 15% wheat pays fewer bushels; moisture at or below the gate pays no fee or shrink.
- Priority: P2 - NAV and benchmark margins shift, but no state invariant breaks.

### K20. Fusarium/DON truth does not reach every lot (High/Medium; 2 findings across 2 audits)
- Root cause: `donRiskPct` is assigned only inside the barley branch of the whole-field harvest, while the zoned path stamps it for winter wheat; oats has no DON refusal rule at all.
- Modules/files: `engine/crop-completion-harvest.ts` Fusarium branch :936-980, lot input :1326; `engine/crop-zone-commit.ts` :505-530; `engine/crop-quality.ts#cropQualityRefusal`; `engine/drying.ts#effectiveGradeForLot`.
- Representative findings: `consequences/crops/04-winter-wheat#WW-H1` - whole-field wheat never persists DON risk; `consequences/crops/05-oats#OO-M2` - field Fusarium/DON truth never reaches an oats lot.
- Fix sketch: move the DON stamp into a shared helper for every crop with a Fusarium profile (wheat, barley, oats) used by both paths, and add an oats DON refusal row.
- Acceptance: a wet head window stamps the same DON risk on whole-field and zoned lots and caps grade at sale; a dry window stamps none.
- Priority: P1 - mycotoxin-suspect lots are valued above their risk.

### K21. Cover-mix termination banks full credits regardless of biomass and repeatedly (High/Medium/Low; 8 findings across 1 audit)
- Root cause: `terminateIntercrop` banks a flat 43 kg/ha N credit with no biomass factor, no per-field-year watermark, no labour cost and no service-credit posting, while `applyCoverTermination` scales by biomass and posts `SOIL_SERVICE_CREDIT_MEMO`.
- Modules/files: `engine/intercropping.ts#terminateIntercrop`, `#grazeCoverCrop`, `#plantIntercrop`; `engine/crop-operations.ts#applyCoverTermination`; `engine/soil.ts#advanceWeedSeedbank`; `engine/crop-zones.ts#terminateZoneCover`.
- Representative findings: `consequences/crops/15-cover-mix#CM-01` - flat N credit; `consequences/crops/15-cover-mix#CM-02` - graze-then-terminate double banks; `consequences/crops/15-cover-mix#CM-03` - service credit missing; `consequences/crops/15-cover-mix#CM-04` - no planting gate.
- Fix sketch: scale N by remaining biomass, add a `(cover_mix, yearIndex)` watermark, post the service credit once from a shared helper, charge termination labour, and reuse the planting-window/soil-temperature/seedbed gates.
- Acceptance: full canopy -> 43 kg/ha and one service posting; grazed to 800 kg/ha -> ~5.6 kg/ha; a second termination in the same field-year banks nothing.
- Priority: P1 - free, repeatable N and service credits are an economic exploit.

### K22. Planting-date and horizon authorities drift (High/Medium/Low; 9 findings across 4 audits)
- Root cause: whole-field and zoned planting use different curves (calibrated vs legacy), several published windows/final dates disagree with the catalog or with the run-day base, and a 365-day run accepts winter wheat that cannot be harvested before the horizon.
- Modules/files: `crop-completion.ts` :824-829; `crop-zones.ts#plantZone` :496-499; `timing-curves.ts` `PLANTING_SLOPES`, `CALIBRATED_PLANTING_WINDOWS`, `NON_RMA_FINAL_PLANTING_DAYS`, `REPLANT_TRIGGERS`; `run-config.ts#HARVEST_HORIZON_REQUIREMENTS`; `registry-work-order-planting.ts` :1666-1701.
- Representative findings: `consequences/crops/04-winter-wheat#WW-H2` - 365-day run accepts unharvestable planting; `consequences/crops/11-barley#BG-5` - calibrated vs legacy planting timing; `consequences/crops/14-alfalfa#AL-1` - run day compared to a Jan-based day; `consequences/crops/02-corn-early#CE-N1` - RMA final date later than full-season corn.
- Fix sketch: one planting-timing authority per crop shared by zoned and whole-field paths, convert run days with `janDayOfYearFromRunDay`, align RMA/catalog windows, and refuse or require acknowledgement when the horizon is shorter than `requiredHarvestHorizonDays`.
- Acceptance: the same planting day prices identically on both paths; a 365-day winter-wheat planting is refused or acknowledged; a 730-day run harvests in the window.
- Priority: P1 - the default zoned path and short runs produce silently different economics.

### K23. Storage and drying quality calibration ignores catalog bands (Medium/Low; 6 findings across 5 audits)
- Root cause: `mycotoxinRiskIndex` uses a fixed 14% wetness baseline, oilseed heating uses a fixed 15%/15 C gate, the potato cellar clock reuses the 7-14 day temporary-holding window, the sugar-beet clamp defaults to `protected`, the drying air ceiling is 60 C, and barley germination decay is skipped for malting/feed lots.
- Modules/files: `engine/drying.ts#mycotoxinRiskIndex`, `#MAX_DRYING_AIR_TEMP_C`, `#maxDryingAirTempCForCrop`; `engine/storage-logistics.ts#SILO_HEATING_OILSEED_THRESHOLDS`; `engine/crop-quality.ts#rootHoldingDays`, `#potatoCellarRotSharePct`, germination decay :1483-1528; `tools/registry/storage.ts` clamp condition.
- Representative findings: `consequences/crops/07-sunflower#F8` - oilseed storage risk uses grain moisture; `consequences/crops/08-canola#K2` - same for canola; `consequences/crops/12-potato#PT-2` - cellar rot clock; `consequences/crops/13-sugar-beet#SB-2` - protected clamp free.
- Fix sketch: derive moisture/heating/drying limits from each profile's `safe_storage_moisture_pct` and handling notes, give root crops their own storage-life window, derive clamp condition from persisted readings, and feed `holdingDays` into germination settlement.
- Acceptance: a 12% oilseed held warm raises heating and mycotoxin risk; 30-day potato rot stays below the ceiling; no frost argument no longer yields `protected`; a 60-day malting lot loses germination.
- Priority: P1 - storage losses are systematically under-priced or over-priced.

### K24. Rotation and pathogen history use inconsistent host models (Medium/Low; 5 findings across 5 audits)
- Root cause: rotation pressure, consecutive-crop penalties, inoculum and blight history each identify "the same crop" differently - exact id vs host group vs interval table - so related crops evade or double-count pressure; infection also never spreads to neighbours.
- Modules/files: `engine/crop-quality.ts#rotationPathogenPressure`, `#ROTATION_PATHOGEN_HOST_GROUPS`, `#ROTATION_INTERVAL_YEARS`, `#refinedRotationQualityFactor`; `crop-zones.ts` inoculum :1951-1958; `yield.ts#consecutiveCornSeasons`; `agronomy.ts` :1515-1525; `crop-completion-harvest.ts` :921-935; `pests.ts#advancePestPressure`.
- Representative findings: `consequences/crops/11-barley#BG-4` - preceding cereal adds no Fusarium inoculum; `consequences/crops/02-corn-early#CE-N2` - corn vs corn_early treated as different; `consequences/crops/17-ornamental-sunflower#OS-05` - rotation interval asymmetric; `consequences/crops/03-soybean#SB-L1` - infection does not spread to neighbours.
- Fix sketch: export one `pathogenHostGroupFor(cropId)`/interval authority and use it in rotation, inoculum, consecutive penalties and blight history; seed bounded neighbour pressure in the agronomy tick or document non-spread.
- Acceptance: corn then corn_early incurs the same penalty as corn then corn; a wheat predecessor raises barley inoculum; an adjacent infected field raises a clean field's pressure.
- Priority: P2 - small economic advantages and under-priced disease, but no invariant break.

### K25. Single-audit crop-model gaps (High/Medium/Low; 11 findings across 6 audits)
- Root cause: several crop-specific paths are incomplete or hardcode one case - barley pre-plant N is never recorded, alfalfa applies stand age twice, pumpkin has no calibrated drought Ky, sugar-beet value factor/defoliation is unreachable, soybean IP premium ignores grade/moisture, and corn-early lacks a replant trigger.
- Modules/files: `crop-operations.ts#applyFertilizerWorkOrder` :625-666; `agronomy.ts` :2001-2007 and `crop-quality.ts#alfalfaForageQuality`; `yield.ts#WATER_STRESS_KY`; `market-sale-paths.ts` :674-701; `machinery.ts` :127; `markets-specialty.ts` :1137-1165; `timing-curves.ts#REPLANT_TRIGGERS`.
- Representative findings: `consequences/crops/11-barley#BG-1` - pre-plant N never recorded; `consequences/crops/14-alfalfa#AL-2` - stand-age factor applied twice; `consequences/crops/09-pumpkin#P5` - no calibrated drought Ky; `consequences/crops/02-corn-early#E-02` - no replant trigger for the hybrid.
- Fix sketch: accumulate pre-plant N on the field, apply stand age once, add pumpkin Ky/fruit-set mapping, persist `settledValueFactor` or cap it at 1, gate the IP premium on effective grade/moisture, add a `corn_early` replant row, and add a beet defoliation step.
- Acceptance: pre-plant 80 lb N yields a malting projection; age-4 alfalfa equals one 0.76 factor; a US No.1 sugar beet with factor 1.15 can settle above quote; a sample IP lot pays no premium; a crusted hybrid stand reports `replantRecommended`.
- Priority: P1 - includes BG-1 (a whole premium programme unattainable) and AL-2 (double penalty); the rest are P2-level calibration.

## Cross-cutting root causes
- Zoned path duplicates whole-field settlement/planting logic - K3, K4, K8, K22, K23.
- Field history is written only at harvest and markers are crop-specific - K1, K13, K24.
- Authorities are split: unit conversion (pound oilseed only), contract identity (`market.contracts` vs `signedContractsFor`), and hardcoded engine constants vs catalog - K2, K5, K6, K7, K15, K16, K18, K19, K23.

## Backlog overlap hints
- Storage, drying, hauling and markets - likely overlaps CORE_BACKLOG modules: storage, drying, grain-handling, logistics, specialty markets.
- Harvest settlement, crop quality, contracts - likely overlaps CORE_BACKLOG modules: harvest settlement, crop quality, contracts.
- Perennial blocks, floriculture, cover crops, rotation - likely overlaps CORE_BACKLOG modules: perennial blocks, orchard care, floriculture, cover crops, soil nutrients, pests.

## Context notes
- Richest audits: `07-sunflower` (12 findings, 296 lines), `10-dry-bean` (the chunk's only Critical, DB1), `15-cover-mix` (3 High in one audit), `04-winter-wheat` (2 High).
- Audit inconsistency: `05-oats` declares Medium 3 but also lists NEW-01 (replant window outlives final planting day) as still-open Medium without counting it; `04-winter-wheat` W-03/W-07 were not re-adjudicated; `05-oats` O-03 severity is disputed (Medium here, Low previously). Stale claims marked resolved or invalidated: heat-dome findings (corn C-06, sorghum NEW-01), canola C2, pumpkin PK2, barley B1, dry-bean NEW-03, zoned-harvest NEW-01 in soybean/winter-wheat/sunflower (resolved in substance, not runtime-tested), plus prior flower leads in 16-cut-flowers and 17-ornamental-sunflower.
- Evidence class: every finding is source-verified or committed-artifact; no runtime was re-probed in this chunk. Owner decisions needed: pound-grain unit policy, whether fruit holding is risky, whether thinning is mandatory or beneficial, and whether cover-mix N should be watermarked per field-year.
