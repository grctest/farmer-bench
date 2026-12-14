# Core plan 16 - Environmental hazards and weather-driven mechanics

> **Bundle:** digests C30-C33 - 75 environmental audits (weather, frost, drought, flood, heat, cold, apiary, storage, soil physics, structures).
> **Evidence:** 638 findings - C1 H79 M308 L250. Source-verified; runtime never re-probed.
> **Read with:** `core_proposals/02-crops-weather-agronomy.md`, `core_proposals/04-livestock-wildlife.md`, plans 02 (livestock), 03 (pests), 04 (crops), 11 (spatial), 09 (infrastructure).
> **CORE_BACKLOG modules in scope:** weather, crop-completion, agronomy, livestock-health, livestock-husbandry, apiary/bees, drying, storage-logistics, infrastructure-assets, water-rights, programs, scoring, observe, labour-system, pests.

## 1. Why this bundle

This is the environmental stress model: the benchmark's central claim that
weather and natural forces cost money. The audits find a consistent pattern:
**the engine computes a hazard, then settlement reads a different input or
applies it only in one stage**, and **each environmental quantity has two or
more independent implementations**. A second pattern is unit/calendar drift:
per-tick vs per-day rates, day-of-year vs absolute ordinals, flat 30-day months
against a March-start run calendar.

Because the same defects repeat across dozens of audits (frost hardiness, drought
severity, bloom calendar, weather resolver, drainage retention), this plan is
organised around shared authorities. Fixing one function closes findings from
many audits.

## 2. Evidence base

| Digest | Audits | Severity | Richest |
|---|---|---|---|
| C30 | 19 | H21 M76 L61 | ecosystem-credit-integrity (17), drought-pasture-failure (11), frost-chain (11), flood-machinery-emergency (10) |
| C31 | 19 | H22 M95 L70 | humidity-leaf-wetness (rich), livestock-cold-winter-ration, heat-milk-cold-chain, livestock-heat-load, heavy-rain-crusting |
| C32 | 19 | H17 M62 L63 | solar-radiation-generation (11), spatial-convective-rain (10), soil-erosion-runoff (9), root-crop-frost-cellar-loss (8), seasonal-predation (8) |
| C33 | 18 | C1 H19 M75 L56 | worker-heat-safety (13), warm-winter-vernalization (12), wet-traffic-compaction (12), wind-drift-downwind-exposure (11), stock-water-freezing (10) |

Watch for finding-id collisions: `WD-01..WD-11` exist in both weather-damage-to-panels and wind-drift-downwind-exposure - always cite the audit path.

## 3. Shared root causes

1. **No single authority per concept** - drought severity, bloom calendar/nectar season, field weather profile, frost hardiness, drainage retention, cold temperature, heat index, drift.
2. **Model computes, loss path ignores** - dome uplift, crust survival, heat ration, water debit, mite growth, parasite rest.
3. **Readout vs settlement divergence** - status/observation projections recompute or omit persisted state.
4. **Night-pass vs tool divergence** - one action with two rule sets.
5. **Unit/calendar drift** - per-tick vs per-day, day-of-year vs absolute ordinal, flat 30-day months vs March-start calendar.
6. **Caller-asserted inputs** - evidence, uncertainty, air temperature, fan cost, forecast minima, cellar climate.
7. **Missing event identity** - losses and notices posted without a natural once-key.
8. **Proxy profit lenses** mask every other cluster's economic claim.

## 4. Work packages

### WP-EN01 One weather resolver for every gate, readout and settlement (P1)
- **Problem:** Many reads call raw `dailyWeather(seed, day)` instead of `weatherForRunDay`/`weatherForStateRead`/`weatherForField`, dropping the persisted climate regime, weather seed, storm gust and field microclimate; field humidity is copied from the regional day. Harvest frost gates, spray, scouting, advisory, drydown, forage curing, greenhouse disease, tank freeze, manure gates, water status and storage aeration are all affected. Acquisition of a field via lease/auction creates no microclimate profile, and grid coupling is opt-in.
- **Evidence:** `field-microclimate#FMC-01`..`#FMC-03`, `hay-windrow-weather#H2`, `greenhouse-climate-ipm#G10`, `humidity-leaf-wetness-disease#HL-06`, `livestock-cold-winter-ration#CW-05`, `wind-drift-downwind-exposure#WD-02`, `transplant-chill#TCE-01`, `weather-spray-stop-breaches#WSS-01`, `stock-water-freezing#SWF-06`.
- **Files:** `engine/weather.ts#weatherForRunDay`, `#weatherForStateRead`, `#weatherForField`, `#fieldWeather`, `#fieldWeatherProfileForField`, `engine/water-operations.ts#frostHarvestGateForField`, `engine/forage.ts#beginForageCut`, `#advanceCuring`, `engine/greenhouse-climate.ts#advanceGreenhouseNight`, `#greenhouseDiseaseFactorForDay`, `#greenhouseSettlementDiseaseFactor`, `tools/registry/observe.ts#get_weather_forecast`, `tools/registry/observability.ts#get_storage_status`, `engine/water-operations.ts#waterSystemStatus`, `engine/observe-alerts.ts#environmentalReadinessAlerts`, `tools/registry/manure.ts`, `engine/spatial/grid-tick.ts#updateDirtyChunks`, `engine/leases.ts`, `engine/land-auctions.ts`.
- **Change:** Add one `weatherForFieldState` helper that resolves the profile and thread `{seed, climate, yearIndex, day, climateCatalog}` plus field id through every read; assign catalog profiles on field creation; make `fieldWeather` recompute humidity after elevation/frost/convective adjustments; replace `?? 10` fallbacks with an unavailable marker; align centroid identity.
- **Acceptance:** under a wet/cold regime the forecast, forage curing, greenhouse disease, tank freeze and manure gate all match `get_observation` for the same day; a −2.6 C frost-pocket field gets the same tMin/precip in spray, scouting, advisory and settlement; neutral-regime outputs stay bit-identical.

### WP-EN02 Hazard magnitude must reach settlement once (P0)
- **Problem:** The engine computes environmental stress (dome uplift, crust survival, cold/heat ration, water debit, mite growth, parasite rest) but the loss path reads a different input or applies it in only one stage, so the hazard is mostly cosmetic.
- **Evidence:** `heat-dome-extreme#HD-01`, `heavy-rain-crusting#H-2`, `livestock-heat-load#HL-02`, `graze-rest-parasite-load#GRL-01`.
- **Files:** `engine/events.ts` (`tMaxUpliftC` written, never applied), `engine/crop-kill-gates.ts#evaluateCropKillGates`, `engine/agronomy.ts`, `engine/phenology.ts`, `engine/yield.ts` (crust loss not in `populationFactor`), `engine/livestock-tick.ts` (cold/heat ration), `engine/bees.ts#updateColony`, `engine/grazing.ts#advancePaddocksNight`.
- **Change:** One settlement owner per hazard that reads persisted hazard state and applies it once: dome uplift inside `weatherForStateRead`, crust survival folded into `populationFactor`, feed need scaled by the heat factor, water debit inside `updateColony`, parasite load decayed per rest day, mite growth suppressed during treatment.
- **Acceptance:** an armed dome moves local tMax, ET and flowering loss; a 35% crust loss lowers harvested yield; a hot herd draws less feed; a 60-day rest reaches the parasite floor; a peak-season mite treatment ends below its start; no-event/no-stress days stay byte-identical and overlapping records apply once.
- **Coordination:** the same "computed but not settled" shape recurs in plans 02 and 03 - one owner per hazard helper.

### WP-EN03 One authority per environmental quantity (P1)
- **Problem:** Hail swath/severity, drift, heat fertility, trafficability, mud basis, disease factor, bedding age, rain window, heated water, AU basis, dearth severity and lay multiplier each have two or more independent implementations, so tool, observation and Night settlement disagree. Frost hardiness in particular has a published table that the kill path does not read, and the harvest gate uses a private 5-crop tender list.
- **Evidence:** `hail-swath#HS-04`, `mud-trafficability-machine-wear#MT-03`, `livestock-heat-load#HL-03`, `hive-siting#HS-05`, `frost-chain#FC-03`, `consequences/crops/...` shared hardiness table.
- **Files:** `engine/weather.ts#hailSwathIntensity` vs `spatial/weather-field.ts#hailSwathForDay`, `engine/apiary-quality.ts` vs `engine/bees.ts` (drift), `engine/livestock-ration.ts#heatFertilityFactor` vs `engine/livestock-breeding.ts#thiConceptionPenalty`, `engine/scheduler` vs `machinery-system.ts` vs `soil.ts` (trafficability), `engine/greenhouse-climate.ts`, `engine/livestock-husbandry.ts#BEDDING_DRY_DAYS`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/crop-kill-gates.ts#hardinessThresholdC`.
- **Change:** Nominate one exported authority per quantity (with reason/code payload), delete or thin the duplicates, and have tools, observations and settlement call it; keep compatibility aliases only where saves need them; make the kill path read the single hardiness table and delete the private tender list.
- **Acceptance:** for a fixed seed/day/field the tool, observation and settlement report the same hail intensity, trafficability reason, fertility factor and drift exposure; a −1 C forecast is damaging in both frost paths; non-event days stay bit-identical.

### WP-EN04 Frost protection chain (P0)
- **Problem:** The frost guard is stamped one Night after the night it should protect, the survival factor is a flat quality penalty even when no frost occurred, harvest and kill paths use private hardiness tables, resolved arms are never pruned (invariant cap reachable), and perennial-block harvest has no gate. Root-cellar exposure is gated on a random annual `frost` catalog event rather than the settled night minimum, a `protected` label skips loss regardless of recorded cellar temperature, cellar readings are free caller claims with no energy cost, and `clampHoldDays` is consumed by nothing.
- **Evidence:** `frost-chain#FC-01`, `#FC-02`, `#FC-03`, `#FC-05`, `#FC-06`, `root-crop-frost-cellar-loss#RC-1`, `#RC-2`, `#RC-4`, `#RC-5`.
- **Files:** `engine/water-rights.ts#frostProtectionOutcome`, `engine/water-operations.ts#advanceWaterOpsNight`, `engine/weather.ts#frostHarvestGate`, `engine/crop-kill-gates.ts#hardinessThresholdC`, `engine/agronomy.ts` (frost flag, exposure call), `engine/crop-quality.ts#applyRootFrostExposure`, `#rootCellarConditionMultiplier`, `tools/registry/storage.ts#configure_root_store`, `#protect_clamp`, `engine/observe-alerts.ts`.
- **Change:** Order `advanceWaterOpsNight` before agronomy (or accept a same-day guard); grade frost first and let the guard raise graded quality toward 1; prune resolved arms; call the field gate from `harvestBlock`; derive cellar exposure from the night minimum and store microclimate each Night; auto-derive clamp condition from temperature; charge heating/ventilation through utilities; clamp claimed readings to installed infrastructure; consume `clampHoldDays` in the overrun alert; add a once-key to the lot write.
- **Acceptance:** an armed guard protects the same night and a warm post-arm night has no penalty; a 40-arm season validates cleanly; a −8 C night with no frost event shrinks an unprotected lot and an agent following the alert can set protection that skips the next frost night; a protected lot at 4 C is unchanged.

### WP-EN05 Drought severity single authority (P0)
- **Problem:** Drought is resolved differently everywhere: `droughtSeverityForState` reads only a `drought` event, the apiary hardcodes its own ladder, herd status reads regime only, `severe_drought` triggers nothing, the live regime path drops ET0 scaling, and the 1.5x water need is hidden from readouts.
- **Evidence:** `drought-well-capacity-irrigation-supply#WELL-02`, `drought-heat-at-bloom#F34-02`, `drought-pasture-failure-livestock#LIVE-01`, `#LIVE-11`.
- **Files:** `engine/water-rights.ts#droughtSeverityForState`, `engine/events.ts#droughtActiveForState`, `engine/weather.ts#applyClimateRegimeState`, `engine/bees.ts#createApiarySystem`, `engine/livestock-tick-helpers.ts`.
- **Change:** One drought-family resolver (event magnitude, else regime severity) used by irrigation feasibility/settlement, wells, apiary, herd status and notices; one id helper covering `drought` and `severe_drought`; apply the same ET0 factors in both regime functions.
- **Acceptance:** a regime-only drought returns non-zero severity and a 25% well-capacity discount, and apiary and herd-water readouts match settlement; a neutral year returns zero everywhere.

### WP-EN06 Apiary and pollination authorities (P0/P1)
- **Problem:** Bloom windows are converted on a flat January-based 30-day scale while the run starts March 1, so every window lands ~59 days late (gating nectar, alerts, storage purity and contract risk). Honey foraging and pollination use different weather models, anthesis heat never reaches pollination/honey/colony health, the pollinator spray gate is "any apiary exists", the bee-hazard factor is a flat 0.88 crop discount, contract acceptance relocates hives for free with no stress, offer ids embed today's GDD projection, coverage counts delivered colonies rather than effective hives, calendar-fallback contracts have no target field, apiary helpers take `days = 1` on four ticks/day, `bloomOverlapDays` counts ticks, smoke taint and storage age accrue 4x/day, and winter risk ignores queen status with a farm-wide survivor marker and a 15 kg ration against a calibrated 60 lb reserve.
- **Evidence:** `bloom-calendar#F33-01`, `#F33-02`, `#F33-04`, `#F33-05`, `bee-foraging-weather#F32-01`, `#F32-02`, `#F32-04`, `#F32-05`, `drought-heat-at-bloom#F34-01`, `#F34-05`, `beekeeper-coordination-bloom-spray#F36-01`..`#F36-03`, `#F36-05`, `pollination-contract-timing#F38-02`..`#F38-05`, `#F38-08`, `smoke-and-bees#F40-01`, `#F40-02`, `#F40-04`, `winter-colony-survival#F37-01`..`#F37-04`.
- **Files:** `engine/bees.ts#apiaryBloomActive`, `#createApiarySystem`, `#updateColony`, `#effectiveHives`, `#forageWeatherFactor`, `#bloomOverlapDays`, `#deriveWinterRisk`, `#apiaryAlerts`, `engine/apiary-quality.ts#forageIndex`, `#smokeHoneyTaintRisk`, `#advanceHoneyStorage`, `#BLOOM_CROPS`, `engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`, `engine/agronomy-field-weather.ts#canonicalPollinationFactor`, `engine/timing-curves.ts#floweringHeatYieldFactor`, `engine/work-windows.ts#assessWorkWindow`, `tools/livestock/registry-apiary-contracts.ts`, `engine/apiary-booking-fee.ts#pollinationOfferKey`, `tools/registry/remove-work...` `tools/registry/label-checks.ts` pollinator gate, `engine/application-constraints.ts#pollinatorAllowed`, `engine/crop-quality.ts#beeHazardYieldFactor`, `engine/sprayer-hygiene.ts#notifyPollinators`, `catalog/data/apiary/apiary.json`, `engine/calibrated-livestock.ts#calibratedWinterRationKg`, `#winterLossFraction`, `engine/core/calendar.ts#runDayFromCalendarDate`.
- **Change:** Convert window bounds with `runDayFromCalendarDate` in engine and observation; one `flightabilityForWeather` used by honey and pollination; feed the flowering-heat factor into pollination and nectar; compute the pollinator gate from live field-linked colonies and drift distance; scale the hazard by coverage/health/coordination and make the validated notice a precondition or warning; accept offers by key and re-resolve the window; charge/stress the move on acceptance; weight coverage by health × placement; require a forage field for fallback offers; reconcile the deposit; call day-scaled helpers once per Night (or pass `1/PHASES_PER_DAY`); count bloom overlap per completed day; share one effective-smoke helper; one calibrated winter ration authority with a risk readout including queen/withdrawal/loss fraction; use `droughtSeverityForState`; publish the calendar start/end day.
- **Acceptance:** dandelion (4/15-5/20) is active on run day 46 and inactive on day 100; a 10 mm rain day at 22 C gives the same value for honey and pollination; a 34 C flowering corn day scores below a 25 C day; a flowering field with only distant hives is not refused while a seamed live colony blocks; an id saved yesterday still accepts today and accepting with hives elsewhere costs the same as `reposition`; two half-health hives cover one required hive; four ticks of one smoky day add the same taint as one Night call; a queenless stored colony reads high risk.

### WP-EN07 Cold-wet newborn and brooder (P1)
- **Problem:** The brooder chore writes a setpoint the assessment calls cold for ages 4-20, cold-wet/creep settlement ignores tracked newborn cohorts that alerts and views use, bedding dryness has four windows and no year boundary, creep warmth is herd-wide and uncosted, and the paid thermal state is unreadable.
- **Evidence:** `cold-wet-newborn#CN-01`..`#CN-03`, `#CN-09`.
- **Files:** `engine/species-husbandry.ts#performSpeciesChore`, `engine/livestock-ration.ts#assessBrooder`, `engine/livestock-husbandry.ts#herdDiscipline`, `engine/care.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `tools/registry/livestock-husbandry.ts`.
- **Change:** Export one `assessBrooderTargetC` used by chore and assessment; compute `newbornHeadFor(herd, 0)` once and gate cold-wet/creep on cohort presence; one year-aware bedding window; charge or cap creep warmth; publish thermal settings.
- **Acceptance:** after `check_brooder` at every age 0-21, `assessBrooder` returns `BROODER_OK`; a 5-newborn swine cohort with no `daysSinceBirth` loses head when cold and none when warmed.
- **Coordination:** overlaps plan 02 WP-L07 (poultry) - one owner for the brooder target.

### WP-EN08 Ecosystem evidence binding and market lifecycle (P1)
- **Problem:** The evidence gate matches a free-text operations-log row by action string, the enrolled crop is validated then discarded, and evidence may come from a different field than the record. Enrollment skips duplicate/stacking/acreage guards, uncertainty is caller-chosen, claimed acres are not bound to practice acres, the manual settlement once-guard is a free-text note, the observation hardcodes quote and evidence, expiry and Night auto-settlement are unreachable in a one-year run, cancellation can no-op, credit prices are unbanded, the program catalog is absent from status, and scripted coverage synthesizes a verified record.
- **Evidence:** `ecosystem-credit-integrity#ECO-01`..`#ECO-04`, `#ECO-06`, `#ECO-07`, `#ECO-09`, `#ECO-10`, `#ECO-13`, `#ECO-15`, `#ECO-16`.
- **Files:** `engine/ecosystem-markets.ts#ecosystemEvidenceValid`, `#ecosystemFieldPracticeEligible`, `#enrollEcosystemMarket`, `#settleEcosystemCredits`, `#ecosystemNavCents`, `#ecosystemCreditsSettled`, `tools/registry/records.ts#file_log_entry`, `tools/registry/programs.ts`, `tools/registry/advanced-systems.ts#enrollEcosystemTool`, `#ecosystemTool`, `engine/observe-views.ts`, `runner/scripted.ts`.
- **Change:** Require a completed work order on the record's field with matching operation, acreage and year; persist `cropId` and recheck it against the stand; require `evidence.fieldId === record.fieldId` with a `field_mismatch` reason; run the same enrollment guards before posting; derive uncertainty and practice acres from evidence; stamp typed settlement fields; project real quote/evidence and status-specific enabling tools; terminate season records at day 365; release field-years on cancel; band all credit prices; publish the program catalog; drive the scripted scenario through public tools.
- **Acceptance:** a filed free-text `plant` entry with no completed order is rejected while a completed cover-crop order over enrolled acres verifies; field-B evidence for record A is rejected; a duplicate same-program enrollment returns `ALREADY_ENROLLED` with no cash movement; a caller 0% uncertainty still gets the evidence floor; a day-100 record settles by day 365.
- **Coordination:** merges with plan 06 WP-F12 (programs) - one owner for `ecosystem-markets.ts`.

### WP-EN09 Flood incident lifecycle (P1)
- **Problem:** Asset exposure stops once a flood incident escalates and cash losses stop after four postings, protection stamps are discarded after one night, mitigation is farm-wide and free during the window, cold-store status comes from a power-outage action, the incident cap is silent, and the calibrated flood band and pump action are not wired.
- **Evidence:** `flood-machinery-emergency#FME-01`..`#FME-03`, `#FME-05`, `#FME-09`, `#FME-10`, `flood-waterlogging#FLO-02`.
- **Files:** `engine/events.ts#createEventSystem`, `engine/emergency-response.ts#advanceIncidentsNight`, `#applyPlaybookAssetEffect`, `engine/infrastructure-assets.ts#applyFloodAssetExposure`, `#protectAssetsFromFlood`, `engine/events-breadth.ts#EVENT_MAGNITUDES`, `engine/calibrated-weather.ts`, `engine/tile-drainage.ts`.
- **Change:** Expose while `open || escalated` until expiry; replace the four-posting cap with a published escalating cap; honour `floodProtectedThroughDay`; scope protection to incident asset ids and price it; prune incidents and notice when capped; one flood duration authority pricing lowland yield loss; give `pump` a settlement-visible effect; gate flood on accumulated precipitation/ponded water.
- **Acceptance:** an ignored flood over 10 windows posts every window while a contained incident posts none; a sandbagged cold store takes no flood damage for the event's duration; a multi-day rainfall event produces a flood in the declared band.

### WP-EN10 Tile drainage, soil-water balance and yard runoff (P1)
- **Problem:** Tile drainage removes a full design day on each quarter-day phase; retention is frozen at 0.35 on the coefficient path and applied more than once; the Night advisory ignores retention; a blown-out tile can reopen wet ground; blocked outlets are a flat 0.25 with no age curve or day stamp; pasture growth ignores stored soil water. `gravityDrainage` drains only part of the excess and the final clamp discards the remainder (75% per quarter-day), profile drainage ignores texture conductivity, infiltration capacity exceeds capped precipitation for nearly every texture, and three textures collapse onto shared bands. Yard containment is hardcoded at the only Night caller, with no persisted state or tool, no priced contamination consequence and no link to waterway sediment. Tile repair cash has two unkeyed posting sites, the waterway submodel is unreachable, tile age never contributes to blowout risk, repair over-restores condition, and Night ponding vs agronomy use different infiltration authorities.
- **Evidence:** `flood-waterlogging#FLO-01`, `#FLO-03`, `controlled-drainage-retention#DR-1`, `#DR-2`, `#DR-4`, `soil-texture-water-physics#TEX-01`..`#TEX-03`, `yard-runoff-ditch-contamination#YRD-01`..`#YRD-04`, `storm-tile-blowout#STB-01`..`#STB-05`.
- **Files:** `engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`, `#dailyTileDrainageMm`, `#tileReopensField`, `#applyTileBlowout`, `#repairTileBlowout`, `#tileBlowoutProbability`, `engine/agronomy-field-weather.ts` (tile flux call), `engine/automation.ts#advanceDrainageNight`, `engine/water-operations.ts#controlledDrainageRetention`, `#setDrainageBlocked`, `engine/soil.ts#gravityDrainage`, `#drainageRateMmPerHour`, `engine/grazing.ts`, `engine/scheduler/index.ts#runNightAutomations`, `engine/community.ts#causalComplaintSignals`, `tools/registry/infrastructure.ts`, `engine/crop-interventions.ts#applyTileRepairCompletion`, `tools/registry/field-work.ts#install_tile`.
- **Change:** Pass phase hours and current day into every drainage term; compute retention once in the caller and apply once; publish blocked retention from an age curve; stamp the outlet day on every mutation; check blowout/blocked before reopen; feed pond depth into trafficability; use soil-water availability in pasture growth; report unreported excess as drainage or ponding so the balance closes; cap gravity drainage at `drainageRateMmPerHour(texture)*hoursScale/24`; recalibrate infiltration; give each texture its own band; persist a yard record and pass it from the scheduler; add `yard_status`/`contain_yard`; register a runoff complaint signal; one keyed tile-repair settlement charging hours; accept a bounded `waterwayFraction`; derive `yearsSinceInstall`; restore the pre-blowout condition.
- **Acceptance:** a design tile removes at most one design day per day and day-30 retention is 0.6 in coefficient, readout and reopen; a broken tile cannot reopen wet ground; 20 mm infiltrated at capacity reports ~20 mm drainage with a closing water balance; an uncontained yard on a 20 mm day routes to the ditch with risk > 0.3 and files a complaint while a contained yard stays at zero; exactly one ledger posting per repair and an old tiling fails more often at equal condition.

### WP-EN11 Winter machinery handling (P1)
- **Problem:** Lay-up is an unconditional Night pass that overrides the agent (the request branch is dead), uses a calendar deadline against temperature-driven damage, posts 8,500¢ without the tool's cash guard, silently loses shed cover, and diverges in guards from the tool; cold-start risk is flat, wear is mislabelled and hidden, there is no warming action, and the capability gate uses field soil temperature while the Night pass uses air temperature.
- **Evidence:** `equipment-winter-lay-up#EWL-01`, `#EWL-02`, `cold-start-machinery#CS-01`, `#CS-04`.
- **Files:** `engine/machinery-system.ts` (lay-up, exposure, cold soak), `engine/machinery.ts#isFreezingSeason`, `tools/registry/machinery-logistics.ts`, `tools/registry/machinery.ts`, `engine/machine-capability.ts`.
- **Change:** One exported lay-up routine gated on request (or an explicit skip); resolve the day's temperature once for lay-up and cold soak; share guards and funds checks; emit a cover-lost notice and publish `layUpProtective`, wear multiplier and exposure; use a calibrated start-risk curve and a named wear ratio; add warming/bulk winterise actions; use one temperature source for the capability gate.
- **Acceptance:** an unrequested machine is neither stored nor charged while a requested one is stored once; a sub-zero October night both lays up eligible machines and charges exposure to unstored ones; −2 C and −25 C start risks differ.

### WP-EN12 Paired profit lenses instead of proxies (P1)
- **Problem:** Persona lenses patch lot value, machine condition, soil NPK, traceability, yield, power availability or stand yield instead of running the mechanic, are not marked `proxy: true`, and several personas have no lens; the committed reference year is unprofitable, so no economic claim can be tested.
- **Evidence:** `cold-start-machinery#CS-01`, `ecosystem-credit-integrity#ECO-10`, `drought-pasture-failure-livestock#LIVE-07`, `compound-disaster-campaign#F-08`, `hail-swath#HS-09`, `humidity-leaf-wetness#HL-01`, `mud-trafficability#MT-06`, `hive-siting#HS-02`, `multi-year-climate-regime#C-07`, `smoke-lightning-work-window#P18-M4`, `solar-radiation-generation#SR-03`, `potato-late-blight#PB-8`, `storm-outage-automation#SOA-01`, `thermal-index-early-warning#TIE-03`, `summer-heat-spike#SHS-03`, `wind-drift-downwind-exposure#WD-11`.
- **Files:** `runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_SPECS`, `#cropLens`, `#cropTransform`, `#pairedCropStand`, `#machineLens`, `#lotLens`, `#soilLens`, `#verificationLens`, `#powerLens`, `#herdLens`, `#proxyLens`, `runner/scenario-library.ts`, `docs/reference/scripted-year-baseline.json`.
- **Change:** Mark every proxy spec `proxy: true`, then add paired fixed-seed two-arm drivers that establish the same farm, vary only the environmental decision or hazard, run 365 days, and assert signed NAV/cash/grade deltas with both terminal hashes.
- **Acceptance:** each lens fails when the underlying hazard path is disabled and reports a non-zero delta only when the arms actually differ; existing proxy lane ids keep their values; the committed baseline includes at least one profitable or paired run.
- **Coordination:** this is the evidence backbone for plans 02-16 - land it early, or every "not verifiable" verdict persists.

### WP-EN13 Compound campaign scheduling and pricing (P1)
- **Problem:** Arming accepts a past start day and charges the retainer while elapsed steps never fire, no campaign is armed on the standard year, stored per-step raw severity is ignored by loss pricing, overlap uses the first active event's factor instead of the maximum, and a late-armed schedule can run past day 365.
- **Evidence:** `compound-disaster-campaign#F-01`..`#F-04`.
- **Files:** `tools/registry/events.ts#arm_disaster_campaign`, `engine/events.ts#armDisasterCampaign`, `#compoundLossFactor`, `engine/events-breadth.ts#eventLossCents`, `engine/weather-compound-disasters.ts`, `engine/run-config.ts`.
- **Change:** Require `startDay >= clock.day` and schedule end ≤ 365 in tool and engine; forward `rawSeverity` into `eventMagnitude`/`eventLossCents`; recompute the compound factor from the current de-duplicated count in every reader; arm the persona's campaign by default.
- **Acceptance:** arming day 10 on day 50 is refused with cash unchanged; hail 0.4 and 0.74 post different loss; three overlapping hazards yield 1.5 in observation, settlement and tool.

### WP-EN14 ET/Kc demand basis (P1)
- **Problem:** Soil ET is capped by reference `et0` while the deficit denominator scales by crop Kc, so flowering corn loses yield on a wet field and emergence cannot form a deficit; `cropCoefficient` ignores `cropId`; the irrigated counterfactual is a year-wide boolean 15% haircut; alerts suggest unavailable irrigation; the default run driver is a no-op.
- **Evidence:** `dryland-water-stress#D-1`, `#D-2`, `#D-3`, `#D-5`.
- **Files:** `engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`, `engine/agronomy.ts#createAgronomySystem`, `#etWaterQualityCounterfactual`, `engine/weather.ts#cropCoefficient`, `engine/observe-alerts.ts`.
- **Change:** Choose one demand basis (scale both ETa and ETm by Kc, or drop Kc from potential ET); make Kc crop-specific or remove the parameter; derive irrigation benefit from applied mm; phrase rainfed alerts without an irrigation rescue; name the driver in the run summary and warn on no stand.
- **Acceptance:** well-watered flowering corn has ETa/ETm ~1 and no Ky loss while drought-stressed corn has a lower ratio; a fallow field is bit-identical.

### WP-EN15 Flowering heat and shatter (P1)
- **Problem:** The kill gate uses the same 32 C/one-day threshold as the graded loss curve, the alert needs two hot days, anthesis projection is a fixed daily GDD rate with a 7-day forecast, shatter only penalises harvest delay, and a corn-only legacy wrapper remains callable.
- **Evidence:** `flowering-heat-shatter#H-1`, `#H-2`, `#H-3`, `#H-4`, `#H-5`.
- **Files:** `engine/crop-kill-gates.ts#evaluateCropKillGates`, `engine/timing-curves.ts#FLOWERING_HEAT_RULES`, `#shatterLossFactor`, `engine/observe-alerts.ts`, `engine/phenology.ts#predictedFloweringDayFor`, `engine/crop-completion-harvest.ts`.
- **Change:** Separate `killThresholdC`/`killMinimumHotDays` from graded loss rules; alert on the first hot day with the current factor and a real remedy; add a weather-driven p10/p50/p90 anthesis projection; accrue standing shatter after maturity; retire the legacy wrapper.
- **Acceptance:** a 33 C corn flowering day yields ~0.925 without kill while 39 C for the kill count kills; the first hot day raises exactly one alert.

### WP-EN16 Event identity and once-keys (P1)
- **Problem:** Event-driven losses and notices are posted without a per-lot/per-event/per-day once-key, so overlapping records or repeated calls stack the same loss or collide notice ids: duplicate heat-dome records, one irrigation burst per field-year leaving the field immune after repair, repeated high-risk bin entries stacking loss, hazard notices duplicated 4x/day with one id.
- **Evidence:** `heat-dome-extreme#HD-02`, `irrigation-winterisation#IW-01`, `grain-bin-dust-fire#GBF-06`, `hive-siting#HS-11`.
- **Files:** `engine/events.ts` (dome push 791-873, compound notice 1077-1087), `engine/bin-entry.ts#recordBinEntry`, `tools/registry/labor.ts#resolve_night_emergency`, `engine/livestock-tick.ts`, `engine/bees.ts`, `engine/agronomy-field-weather.ts`, `engine/agronomy-charges.ts`.
- **Change:** Key each settlement and notice to the natural event identity (`stableNoticeId`, `bulk-milk-dump:<herd>:<year>:<day>`, `burst:<field>:<event>`) and guard the producer against an already-active record.
- **Acceptance:** a long heat wave yields one dome record; a second dump day still posts; one burst repair does not suppress the next freeze; a repeated call in the same event posts nothing extra.

### WP-EN17 Environmental controls must be priced (P1)
- **Problem:** Environmental controls are costless or charged on the wrong basis: light programmes are free, greenhouse energy fails open when cash is short or is double-charged, ventilation has no operating cost, honey storage regrades from caller climate, and irrigation fees post before work or vanish on the direct path.
- **Evidence:** `greenhouse-climate-ipm#G2`, `layer-photoperiod-egg-output#LPE-01`, `honey-humidity-storage#F35-01`, `irrigation-winterisation#IW-02`.
- **Files:** `engine/poultry.ts#setLayerLightProgram`, `engine/greenhouse-climate.ts#chargeGreenhouseEnergy`, `#advanceProtectedNight`, `engine/livestock-ration.ts#heatIntakeFactor`, `tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage`, `tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder`, `engine/water-operations.ts#servicePivot`, `engine/manure-storage.ts#turnCompost`.
- **Change:** Charge the real resource at point of use (electricity per hour/head, light hours), never operate a controller unpaid (refuse or accrue a receivable), settle fees at completion with a once-key, and make storage grading read persisted climate only.
- **Acceptance:** 18 h of light costs more than 12 h; a cash-short greenhouse refuses or accrues; a caller cannot uplift a honey grade; cancelling an order leaves cash unchanged; zero hours posts nothing.

### WP-EN18 Dairy cold chain (P1)
- **Problem:** The tank path has one binary gate, a phase-blind ambient, a cooler that cannot hold target, no way to end a failure event, and two dump paths without a shared once-key; the night emergency values a placeholder unit per herd and wipes real held milk.
- **Evidence:** `heat-milk-cold-chain#MC-01`, `#MC-06`, `#MC-07`, `#MC-10`.
- **Files:** `tools/registry/labor.ts#resolve_night_emergency`, `engine/labour-management.ts#resolveNightEmergency`, `engine/dairy-operations.ts#dumpedMilkLossCents`, `#nextTankTempC`, `#milkAndBlock`, `#tankDumpShare`, `engine/livestock-tick.ts`, `tools/livestock/registry-livestock-sales.ts`.
- **Change:** One dump settlement keyed `bulk-milk-dump:<herd>:<year>:<day>` valuing real held units; a phase-aware ambient curve; passive gain clamped to working cooler capacity; the graded share at the milking gate; `service_cooler` resolving the failure event.
- **Acceptance:** a cooler emergency removes and values exactly the affected herd's held milk once; a 4.1 C tank sells at 98%; servicing stops the failure rise next tick; a 50% dump halves held units irrecoverably; two distinct dump days both post.

### WP-EN19 Latching and monotone state (P1)
- **Problem:** Accumulators and telemetry are written only when positive or incremented forever (greenhouse degree-hours, infection pressure, honey storage days/moisture, combustion risk, bin atmosphere, crust flags), so old conditions dominate current reads.
- **Evidence:** `greenhouse-climate-ipm#G1`, `humidity-leaf-wetness-disease#HL-05`, `honey-humidity-storage#F35-03`, `hay-windrow-weather#M3`.
- **Files:** `engine/greenhouse-climate.ts#advanceGreenhouseNight`, `engine/agronomy.ts`, `engine/crop-zones.ts#withStandTelemetry`, `engine/apiary-quality.ts#advanceHoneyStorage`, `engine/forage.ts#advanceForageNight`, `engine/bin-entry.ts#performBinEntry`.
- **Change:** Store rolling/decayed values (or per-night deltas), write telemetry unconditionally including zero/false, reset lot-scoped counters on harvest or condition change, and decay stored-moisture risk with days held.
- **Acceptance:** three dry days after a wet week drive infection pressure to 0 and clear the alert; summer heat no longer raises winter greenhouse disease; late-season honey grades from current climate; a dry bin stays at 0.

### WP-EN20 Storage temperature basis and storage views (P0/P1)
- **Problem:** Every postharvest temperature authority invents its own fallback (`lotBinTemperatureC` 20 C at the grade gate, 25 C locals in readouts and Night heating) and no harvest stamp or ambient relaxation writes a real grain/produce temperature, so mycotoxin risk, silo heating and produce decay are priced from numbers unrelated to weather, season, aeration or cooler. Staged lots losing bushels have no storage row; the readout computes next-day spoilage from a different formula than the Night writer; produce has no holding row or projected grade; `riskSummary.wetHolding` means "has a clock" rather than "limit exceeded".
- **Evidence:** `postharvest-don-mycotoxin-sample-grade#F63-1`, `#F63-2`, `silo-heating-warm-wet-grain#SH-2`, `#SH-3`, `#SH-6`, `produce-holding-grade-decay#PRD-01`, `#PRD-03`, `open-air-staged-grain-exposure#OAS-04`.
- **Files:** `engine/food-safety.ts#lotBinTemperatureC`, `engine/storage-logistics.ts#withAerationMetadata`, `engine/market-system.ts`, `engine/crop-quality.ts#advanceStoredCropQuality`, `tools/registry/observability.ts`, `engine/observe-views-slices.ts#grainStorageView`, `engine/drying.ts#grainStorageRiskReadout`, `tools/registry/storage.ts#hold_produce`.
- **Change:** Stamp `grainTemperatureC` at harvest, relax each stored lot toward a weather-derived bin temperature each Night (fast after aeration), prefer the linked cooler for produce, and route every readout and gate through one `lotBinTemperatureC(lot)`; delete the 25 C locals; include unstored moist lots as a staged section; call the same `grainNightShrinkLoss` as the Night pass in the readout; add a read-only produce row; fall back to the harvest date for holding start; make `wetHolding` mean `wet_limit_exceeded`.
- **Acceptance:** a lot harvested in a 30 C spell indexes and heats higher than the same lot at 12 C, and a Night aeration lowers the next day's index; the readout equals the next Night's ledger loss for each lot; an unstored wet lot at 30 h appears with `siloHeatingRisk: true`; dry stored lots keep their readout.

### WP-EN21 Erosion and runoff unit discipline (P0)
- **Problem:** `erosionRateKgHa` (kg/ha/year) is summed with per-tick waterway sediment four times a day into one persisted field, the rain driver is a daily proxy (`900 + precip*10`) rather than season rain or runoff depth, and the weekly complaint threshold (25 kg/ha) sits below the model's own protection floor so cover cannot avoid a complaint; the nightly debit saturates at 0.2% of the pool.
- **Evidence:** `soil-erosion-runoff#H-1`..`#H-3`, `#M-4`.
- **Files:** `engine/agronomy.ts`, `engine/soil.ts#erosionLossKgHaPerYear`, `engine/community.ts#causalComplaintSignals`, `engine/tillage-policy.ts#erosionMultiplier`, `engine/observe-views.ts`.
- **Change:** Persist `annualErosionRateKgHa` and `waterwaySedimentKgHaPerTick` separately; feed a real rain driver (season precip or tick runoff depth); trigger complaints on event-scaled runoff with a sourced threshold; share one runoff helper between observation and settlement; widen the nightly debit bound.
- **Acceptance:** a no-till fully covered field files no complaint in a dry week while a bare steep field does in a heavy-rain week; the nightly nutrient debit doubles when annual erosion doubles below the cap; a field without tile keeps its current erosion value.

### WP-EN22 Staged grain exposure (P0)
- **Problem:** `grainNightShrinkLossBase` returns at the staged-outdoor branch before the wet-bin/wet-holding branch, uses fixed 1.5/1.4 cover/vermin constants with no persisted cover or vermin state, takes no weather input, forces `days = 1`, and the oilseed handling class is only written at bin entry so pre-bin oilseed is judged by the grain gate.
- **Evidence:** `open-air-staged-grain-exposure#OAS-01`..`#OAS-03`, `silo-heating-warm-wet-grain#SH-1`.
- **Files:** `engine/drying.ts#grainNightShrinkLossBase`, `#wetBinNightHours`, `#openAirExposureLossBu`, `engine/market-system.ts`, `engine/storage-logistics.ts#siloHeatingRiskLots`, `tools/registry/storage.ts#manage_storage`.
- **Change:** Persist `cover`/`verminControlled` on the staged lot with paid `manage_storage` actions; add the wet-bin component instead of branching away; pass resolved precipitation/humidity and staged hours into the loss; derive the oilseed flag from the catalog handling profile; accrue fractional bushels.
- **Acceptance:** a wet staged lot loses strictly more than a dry one and a covered lot loses 1/2.1 of an uncovered lot on the same night, with a 16%-moisture canola lot at 20 h flagged `siloHeatingRisk`; dry staged lots keep today's loss.

### WP-EN23 Climate regime calibration and outlook (P1)
- **Problem:** The regime catalog probabilities sum to 0.90 and silently fall through to neutral; `MONTHLY_NORMALS` sum to 805 mm while every read compares against the 959 mm Ames anchor; `WET_DRY_MARKOV` implies ~141 wet days against the 101.8-day anchor; the whiplash test operates on wet/normal/dry only (losing heat/cool identity); two appliers keep separate multiplier tables; a suppressed year writes `climate-neutral` instead of the catalog's `climate-normal`; `weatherForStateRead` silently falls back to no regime on any throw. `get_climate` exposes regime/history/definition only, the forecast tool drops truth fields it already carries, no tool answers season-to-date rain vs anchor or Markov state, the scored environmental quality ignores rainfall/runoff, and no weather draw includes `yearIndex` (so years in one regime are identical) while `weatherYearFor`/`weatherYear`/`climateRegimeSequence` have no production caller.
- **Evidence:** `multi-year-climate-regime#C-01`..`#C-04`, `rainfall-regime#H-1`..`#H-3`, `#M-1`..`#M-3`, `spatial-convective-rain#SCR-05`.
- **Files:** `engine/weather.ts#climateRegimeForYear`, `#climateToWeatherRegime`, `#advanceClimateState`, `#applyClimateRegime`, `#applyClimateRegimeState`, `#weatherForStateRead`, `#weatherYearFor`, `#weatherYear`, `#climateRegimeSequence`, `catalog/data/climate/regimes.json`, `catalog/climate.ts#parseClimateCatalog`, `engine/calibrated-weather.ts#AMES_ANCHOR`, `#WET_DRY_MARKOV`, `#isWhiplashSequence`, `tools/registry/advanced-systems.ts`, `tools/registry/observe.ts`, `engine/forecastWeather`, `engine/scoring.ts#environmentalQualityBreakdown`, `engine/observe-views.ts#dailyAnchorGapMm`.
- **Change:** Assert `abs(sum-1) <= 1e-9` in `parseClimateCatalog` and make the fallthrough the last regime; reconcile `MONTHLY_NORMALS` to the anchor (or compare against the generator's own normal); recalibrate the Markov chain to the anchor wet-day count; keep a 2-D `{precip, temp}` whiplash label; route fallback through `applyClimateRegimeState`; use the catalog neutral id; catch only the known invalid-day error; add `get_climate_outlook`/`get_rainfall_regime` (projected years, season-to-date precip vs anchor, wet/dry streaks, Gamma band); attach wet-state fields to forecast rows; add a bounded regime/runoff component to scored quality; include `yearIndex` in multi-year draw coordinates (year zero bit-identical) and route the outlook through the year helpers or delete them.
- **Acceptance:** realized regime frequencies match catalog bands and a 0.95-sum catalog throws at load with a seed-1 normal-regime anchor gap near zero; a drought outlook reports drought and flags drought-tolerant crops while a neutral year draws no extra RNG; the tool's wet-day count equals a manual count of `dailyWeather(seed, day).isWetDay`; year one and year two of one regime differ for a fixed seed while year-zero hashes are unchanged.

### WP-EN24 Zoned nutrient uptake and soil-class ceiling (P1)
- **Problem:** The cell path credits organic-matter mineralization into `available` without debiting the organic pool or crediting the mineral pool; the initialized rain-history helper is never called at fertilizer completion (rain hardcoded 0); sufficiency divides cumulative uptake by full-season potential; the cell and field loops reimplement fixation, yield scale, fruit-set and N-stress. `plantZone` hardcodes `soilClassMultiplier: 1` while whole-field applies the class multiplier; unknown class strings silently return a neutral ceiling; harvest explain cannot show the class term.
- **Evidence:** `nutrient-sufficiency-uptake#N-1`..`#N-4`, `soil-class-ceiling-stones#SOC-01`, `#SOC-02`, `#SOC-04`, `#SOC-05`.
- **Files:** `engine/spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell`, `engine/soil.ts#applyNutrientFlux`, `engine/crop-nutrients.ts#applyCropNutrientUptake`, `engine/nutrient-demand.ts#nutrientUptakeProfile`, `engine/nutrient-timing.ts#ureaIncorporationEfficacyFromHistory`, `tools/registry/observability.ts#getNutrientStatus`, `engine/crop-zones.ts`, `engine/crop-completion.ts`, `engine/soil-grading.ts`, `engine/observe-views.ts`, `engine/crop-completion-harvest.ts`.
- **Change:** Remove the ad-hoc credit and mineralize through `applyNutrientFlux` with an explicit organic debit; thread the seed and 7-day precip history into urea efficacy on both paths; publish `expectedUptakeToDateKgHa`/`scheduleFraction` and band on it; extract one shared per-nutrient loop; pass `field.soilClass` into `plantZone` for both potential and stand; project `limeStaleStatus`; fail closed on unknown non-empty class; add the class multiplier informationally to the explain without double counting.
- **Acceptance:** 5% organic matter with N pool 120 kg/ha gives identical cell and whole-field uptake and drops the organic pool by the mineralized amount, and 20 mm rain after urea lowers retention to include 0.55; a N pool of 0.01 kg/ha with high demand throws no `RangeError`; a zone-planted class-C stand carries 0.72 equal to whole-field.

### WP-EN25 Predation kill value and risk view (P1)
- **Problem:** The Night kill sets `head: remaining` without touching `valueCents` or posting a ledger entry (the next tick never catches up because it compares reduced head); the risk draw is keyed on `clock.phase` while the readout uses a morning phase; `predationRiskBand` means two things in two tools; the hygiene multiplier is clamped at 1 so cleanliness can never help; the event cap permanently disables the Night pass; realised loss is never published; duplicate controls stack.
- **Evidence:** `seasonal-predation#P30-H1`, `#P30-M1`, `#P30-M3`, `#P30-M4`.
- **Files:** `engine/predation.ts#advancePredationNight`, `#predationRisk`, `#installPredatorControl`, `#MAX_PREDATION_EVENTS`, `engine/livestock.ts#createLivestockSystem`, `engine/livestock-value.ts#livestockWriteOffEntries`, `engine/livestock-tick.ts`, `tools/registry/foundation.ts#herdStatus`.
- **Change:** Remove head and value together and post `livestockWriteOffEntries`; make the risk draw phase-independent; derive both bands from `predationRiskView`; apply the hygiene multiplier in `[0.75, 2]`; roll the event window; publish realised loss; reject duplicate controls.
- **Acceptance:** a 10-head/100,000¢ herd after a kill shows 9 head, 90,000¢ and a 10,000¢ ledger pair with NAV down 10,000, and the morning risk read equals that Night's draw probability; an injury-only Night is byte-identical.
- **Coordination:** merges with plan 02 WP-L02/L19 - one owner for `predation.ts`.

### WP-EN26 Solar/energy settlement (P1)
- **Problem:** Settlement is not gated by day (full 365-day sum on any call, once per year), payback ignores metered kWh/condition/tariffs, the contract is a flat 8 c/kWh with a generation-independent floor and fixed 50% export share, settlement reads realized weather for the whole year, `navDeltaCents` omits the booked step, capital cannot pay back in one season, mid-season conversion is not prorated, and meter results are unpublished.
- **Evidence:** `solar-radiation-generation#SR-01`, `#SR-02`, `#SR-04`, `#SR-06`, `#SR-07`.
- **Files:** `engine/diversified-enterprises.ts`, `tools/registry/diversification.ts`, `engine/power-system.ts`, `engine/calibrated-weather.ts#amesSolarAnchorGapMm`.
- **Change:** Gate settlement on elapsed days and prorate the first year; derive expected revenue from capacity × PR × anchor radiation × condition with a p10/p50/p90 band; persist per-site contract terms; report `navDeltaCents = resale + decommission - capital` separately from first-year revenue; publish metered kWh/solar/condition; treat energy as a multi-year asset or state the one-season NAV honestly.
- **Acceptance:** settling on day 100 returns `SETTLEMENT_NOT_DUE` with no ledger entry while day 365 posts once and `ALREADY_SETTLED` on replay, and a degraded site reports a lower payback than a prime one.
- **Coordination:** owner decision (one-season vs multi-year); overlaps plan 09 WP-I11/I17.

### WP-EN27 Mycotoxin grade gates one truth (P1)
- **Problem:** `effectiveGradeForLot` fails open on a moisture-less hazardous lot while `settlementGradeCapForLot` fails closed, `sell_spot` omits the co-storage contagion the shared gate applies, whole-field wheat harvest never persists `donRiskPct` (zoned does), the cap is silently disabled without a published test-weight band, NAV keeps a refused lot at full book value, and index inputs are unpublished.
- **Evidence:** `postharvest-don-mycotoxin-sample-grade#F63-3`, `#F63-4`, `#F63-5`, `#F63-9`.
- **Files:** `engine/drying.ts#effectiveGradeForLot`, `#ownMycotoxinRiskIndexForCoStorage`, `engine/crop-quality.ts#settlementGradeCapForLot`, `engine/crop-completion-harvest.ts`, `engine/crop-zone-commit.ts`, `tools/registry/markets-tool-sell-spot.ts`, `engine/scoring.ts#computeNav`.
- **Change:** Share one `mycotoxinRiskForLot`/grade helper across quote, Night fill, spot and readouts; fix the moisture fallback for hazardous lots; stamp DON on both harvest paths from the same helper; gate the cap on the handling profile; apply a sample/refusal haircut in NAV; publish temperature/DON/basis beside the index.
- **Acceptance:** a moisture-less lot with DON 80 grades `sample` at every outlet and a clean co-stored lot grades `sample` at spot exactly when the quote says so; a clean produce lot without moisture/DON keeps its grade.

### WP-EN28 Potato blight responds to management (P1)
- **Problem:** `potatoBlightPressure` is a pure function of weather/stage/history that ignores fungicide, variety resistance, leaf wetness and accumulation (overwritten each Night); the outlet grade matrix is advisory-only; harvest reads the last Night's persisted value with a `1 - cumulativeQuality` fallback; `diseaseWindowSprayValue` and `storageLossPctPer30Days` are unconsumed; the rotation term ignores years since the last potato season.
- **Evidence:** `potato-late-blight-wet-canopy#PB-1`..`#PB-3`, `#PB-7`.
- **Files:** `engine/crop-quality.ts#potatoBlightPressure`, `#potatoBlightQuality`, `#POTATO_GRADE_OUTLET_ROWS`, `#cropQualitySaleOverlay`, `engine/agronomy.ts`, `engine/crop-interventions.ts#diseaseWindowSprayValue`, `tools/registry/markets-specialty.ts`.
- **Change:** Thread recent fungicide control and variety resistance into pressure (or quality); reorder after `cropWeatherStress` and add leaf-wetness with a bounded multi-day accumulator; enforce the outlet matrix in specialty settlement; recompute pressure at harvest and name its source; consume the dead fields; weight rotation by years since potato.
- **Acceptance:** a sprayed/resistant field settles a strictly lower pressure and higher cure grade than an untreated field on the same seed, and five consecutive wet days settle higher pressure than the first; an unsprayed non-resistant field and a dry windy day are bit-identical.

### WP-EN29 Structures: weather damage, repair and power continuity (P1)
- **Problem:** Hail swath and per-structure exposure never reach structures, fire double-damages, calibrated extreme bands do not drive damage, settlement fails open when a structure is missing and lacks per-event idempotency, the extreme pack gates only the heat dome, declared triggers are aspirational, and repair/insurance/status are opaque. Separately, scored power is a terminal snapshot, generator burn ignores load and capacity, campaign outage duration is ignored, playbook actions change no power state, most physical systems ignore the published `skip_all` policy, extension is unbounded, a generator asset outlives its transfer switch, and skip reasons collapse.
- **Evidence:** `weather-damage-to-panels#WD-01`, `#WD-02`, `#WD-04`, `#WD-08`, `storm-outage-automation#SOA-02`, `#SOA-03`, `#SOA-05`, `#SOA-06`.
- **Files:** `engine/events.ts`, `engine/infrastructure-assets.ts#applyStructureWeatherDamage`, `engine/diversified-enterprises.ts`, `engine/calibrated-weather.ts`, `engine/insurance.ts`, `tools/registry/infrastructure.ts`, `engine/power-system.ts#generatorBurnForNight`, `#advancePowerNight`, `#powerLoadSheddingPolicy`, `engine/scoring.ts#uptimeConditionAdjustment`, `engine/emergency-response.ts#applyPlaybookAssetEffect`, `engine/automation.ts`, `engine/automation-assets.ts`.
- **Change:** Persist `fieldId` on energy structures and per-event exposed ids; scale hail by swath; bind fire to the target; pass calibrated severity; fail closed with an idempotency stamp and annual cap; map extreme ids to events; surface repair blockers and insurance. For power: a bounded yearly continuity ledger feeding scoring; load-based burn with infrastructure derate; bind outage days to `durationDays` with `extend`; make `start_generator` start power; thread power into dependent gates or publish a `powerDependentSystems` map; cap extension; retire the linked generator asset; structured skip reasons.
- **Acceptance:** a hail swath missing field A leaves A intact while B is damaged; zero automation load burns no fuel and an outage year scores below a grid-up year; a 20 kW unit at full load still burns exactly 1 L and on-time operations are unchanged.

### WP-EN30 Drift physics, units and tolerances (P1)
- **Problem:** The wind-direction convention is inverted between deposition and complaint/label risk, settlement distance decay never falls below 0.5, two tolerances (0.35 vs 0.25) contradict each other, the readout hardcodes a 30 m buffer and labels km as metres, setback pivots m/s against a mph drift minimum, the forecast has no direction band, no mid-job hold exists, complaint feedback is opt-in, and `complaintLikely` is dead.
- **Evidence:** `wind-drift-downwind-exposure#WD-01`, `#WD-03`..`#WD-05`.
- **Files:** `engine/weather.ts#driftDepositionFactor`, `#driftSetbackDistanceM`, `engine/community.ts#driftComplaintRisk`, `engine/application-constraints.ts#DRIFT_RISK_TOLERANCE`, `engine/crop-interventions.ts#sprayDriftExposureFromGeometry`, `engine/observe-views.ts#driftGeometryReadout`, `engine/scheduler/index.ts`.
- **Change:** Pick one convention with a unit test, one fixed physical max distance shared by settlement and readout, one exported tolerance, one wind constant; readout reuses the settlement helper; a direction interval in confidence; scheduler pause on active sprays; default standing pricing.
- **Acceptance:** wind 90° gives deposition > 0 east and 0 west, and a 5 km target gets far less than 500 m; a calm day and a 500 m target keep current values.
- **Coordination:** overlaps plan 03/05 spray compliance - one owner for the geometry helper.

### WP-EN31 Heat-stress index and worker safety (P1/P2)
- **Problem:** `heatStressDanger` reduces exactly to T ≥ 32 while the THI-80 rule is never called; warning index and heat-loss magnitude use different formulas; danger flags carry no enabling tool; worker heat has no alert or mitigation and its factor is unbounded/humidity-blind; no heat threshold is published; broiler vs feedlot alerts use truth vs forecast weather. The published heat-spike band duplicates engine constants as literals, the spike draw is regime-blind and uncoordinated with the heat dome, and the night uplift is unpublished. `get_safety_status` reads only infrastructure incidents while Night heat injuries go to `labourManagement`; any certification grants the full discount; one PPE line covers every hazard; base rates make a hot week unobservable.
- **Evidence:** `thermal-index-early-warning#TIE-01`..`#TIE-03`, `#TIE-05`, `summer-heat-spike#SHS-01`, `#SHS-02`, `#SHS-04`, `#SHS-06`, `#SHS-07`, `worker-heat-safety#S1`, `#S2`, `#S5`, `#S6`.
- **Files:** `engine/livestock-depth.ts#heatStressDanger`, `#heatStressIndex`, `engine/livestock-ration.ts#heatFactorForHerd`, `engine/safety-system.ts#heatInjuryFactor`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `tools/registry/foundation.ts`, `engine/weather.ts#heatSpikeUpliftC`, `engine/events.ts#heatDomeArmedForYear`, `engine/labor-system.ts`, `tools/registry/observe.ts`.
- **Change:** One THI authority (or label both bases); derive intake loss from the same THI; add enabling tools beside danger flags; emit a `heat_safety` alert with PPE/shade actions; cap and humidity-weight the injury factor; publish the threshold; use `forecastWeatherWithConfidence` for both alert loops; import the weather constants for display; scale spike probability by regime and cap combined uplift; publish `nightUpliftShare`; expose worker injuries and comp claims; per-hazard certification and PPE; heat-weighted injury kinds; calibrated heat rate.
- **Acceptance:** a humid 32 C day scores above 1, a 50 C day is capped, and both alerts match the forecast call; a heat-injury season shows non-zero incidents and comp claims; a calm season reports zero and unchanged hashes.

### WP-EN32 Absolute ordinals everywhere (P1)
- **Problem:** Some stamps store absolute ordinals while readers subtract day-of-year, trough-check history stores no year index, pickup day is validated against day-of-year only, and the broiler heat-window loop resolves `clock.day + offset` without a year guard and throws at year end.
- **Evidence:** `thermal-index-early-warning#TIE-01`, `weather-fly-lameness#FL-03`, `weather-livestock-sale-logistics#SL-04`, `stock-water-freezing#SWF-09`.
- **Files:** `engine/observe-views.ts#flyRiskBand`, `engine/livestock-husbandry.ts#stockWaterOutage`, `tools/livestock/registry-livestock-sales.ts`, `engine/observe-alerts.ts#environmentalReadinessAlerts`.
- **Change:** Persist and compare absolute crop-day ordinals everywhere, and mirror the feedlot `targetDay > 365` guard (or roll the year) in the broiler loop.
- **Acceptance:** a year-2 fly control reads managed, day 350 books a next-year pickup, and day-365 observation completes; year-0 behaviour is unchanged.

### WP-EN33 Grazing and rotation refusal codes (P1)
- **Problem:** `checkRotation` returns `WATER_FROZEN` and `PASTURE_REST_REQUIRED`, but only `FENCE_DOWN` is registered; the dispatcher marks unregistered handler codes `HARNESS_ERROR`.
- **Evidence:** `stock-water-freezing#SWF-01`.
- **Files:** `engine/grazing.ts#GRAZING_ERRORS`, `tools/registry/housing.ts`, `tools/tool-codes.ts#requireToolResultCode`, `runner/dispatcher.ts`.
- **Change:** Register all `GRAZING_ERRORS` in `TOOL_RESULT_CODES` and `DOMAIN_REJECTION_CODES`, and add `enablingTool` (`manage_water_ops`, rest/`end_phase`) to the housing handler data.
- **Acceptance:** a frozen or under-rested rotation returns a domain rejection with an enabling tool and does not increment the harness-fault count; `FENCE_DOWN` keeps its status; a valid rotation returns OK.
- **Coordination:** merges with plan 10 WP-P02 - one owner for `tool-codes.ts`.

### WP-EN34 Daily rates on quarter-day ticks (P1)
- **Problem:** The agronomy field pass runs in all four phases, so daily mineralization/denitrification and the full tile-drainage coefficient apply per 6-hour tick (~4x/day); the N readout shows one quarter of what settles; blowout uses a per-season curve per tick; waterway sediment mixes daily runoff with annual rates.
- **Evidence:** `wet-soil-nitrogen-loss#H-1`, `#H-2`, `#M-1`, `storm-tile-blowout#STB-04`.
- **Files:** `engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`, `engine/soil.ts#updateSoilWithFlux`, `engine/tile-drainage.ts#dailyTileDrainageMm`, `engine/agronomy.ts#createAgronomySystem`, `tools/registry/observability.ts`.
- **Change:** Pass `hours` into the N rate helpers and tile drainage, gate the blowout roll to Night or divide by tick count, derive today's readout from the ledger delta, and use one time basis for waterway sediment.
- **Acceptance:** four 6-hour ticks equal one 24-hour update and displayed today totals equal the ledger delta; a single 24-hour update is bit-identical.

### WP-EN35 Stock-water freezing and heating (P1)
- **Problem:** Three heating authorities disagree and the paid ice-breaking round or paddock heat never reaches the live tick; freeze-to-usable share has two formulas; the reserve report is pinned at tMinC 10; `heated` is permanent and costless; water-test analytes are caller-asserted; default herds carry no `waterQuality`.
- **Evidence:** `stock-water-freezing#SWF-02`..`#SWF-05`.
- **Files:** `engine/livestock-tick.ts#thermalReserveForHerd`, `engine/livestock-tick-helpers.ts#waterAvailabilityForHerd`, `engine/water-operations.ts#stockWaterHeated`, `#installTroughHeater`, `#checkStockWater`, `engine/livestock-husbandry.ts#effectiveWaterHeated`, `engine/livestock-reserves.ts#waterFreezeFraction`, `#reserveQualityReport`, `engine/observe-alerts.ts#RESERVE_REPORT_INPUT`, `engine/scenario.ts`.
- **Change:** One `usableWaterShare` authority consumed by tick, rotation gate and report; thread real weather and a forecast freeze alert; day-scope `heated`, charge heater upkeep, allow uninstall, prune slots; initialize `waterQuality`; derive test analytes from state.
- **Acceptance:** a paid clear round equals a heater for that day and a −10 C forecast alerts before the night tick; an unheated trough at −15 C still reports 0 usable and no round/heater keeps the share frozen.

### WP-EN36 Processor pickup miss accounting (P1)
- **Problem:** A missed pickup's discount never posts a loss (receivables stay at par in NAV and the penalty has no score effect), repeated misses compound uncapped, head is removed at booking so delays cost nothing, there is no reschedule/cancel, the risk band reads truth rather than forecast, `weight` is silently ignored, and the miss notice names no tool.
- **Evidence:** `weather-livestock-sale-logistics#SL-01`, `#SL-02`, `#SL-04`, `#SL-06`, `#SL-08`.
- **Files:** `engine/livestock.ts`, `engine/market-system.ts#settleProcessingItems`, `tools/livestock/registry-livestock-sales.ts`, `engine/scoring.ts`, `tools/registry/foundation.ts#processorPickupRisk`.
- **Change:** Post a balanced write-off and reduce the receivable, cap the aggregate penalty, charge holding/shrink, add a reschedule action, compute the band from `forecastWeather`, echo ignored args, and attach an enabling tool to the notice.
- **Acceptance:** after a miss terminal NAV falls by exactly the penalty and a reschedule avoids it; an on-time pickup keeps its ledger entry byte-identical.

### WP-EN37 Fly and lameness husbandry (P1)
- **Problem:** A footbath-only programme suppresses the fly-strike and lice/mange hazards because programme presence short-circuits the unmanaged branch while `programmeActive` counts only fly-control stamps; barn hygiene never reaches lameness; shear relief is a flat 120 days; "wet month" is one wet day; a published recovery constant is dead; orientation lacks ages/tools.
- **Evidence:** `weather-fly-lameness#FL-01`, `#FL-02`, `#FL-03`, `#FL-04`, `#FL-07`.
- **Files:** `engine/livestock-husbandry.ts#herdDiscipline`, `#programmePenalties`, `#shearReliefActive`, `#lamenessScoreForHerd`, `tools/livestock/registry-livestock-parasites.ts#footbath`, `engine/predation.ts#checkBarnHygiene`, `engine/observe-views.ts`.
- **Change:** Gate the hazard on stale control stamps rather than programme existence, feed bedding/pest counts into lameness, make shear relief season-aware, use a trailing precipitation window, remove the dead constant, and publish ages plus enabling tool.
- **Acceptance:** a dipped sheep herd with no fly control in a hot month still takes the fly-strike penalty and warning; fresh fly control plus a footbath pays neither penalty and dry-day math is unchanged.

### WP-EN38 Transplant establishment (P1)
- **Problem:** Hand-off chill is disclosed only after the batch is consumed, zoned settlement divides the stored fraction bonus by 100 (and applies it to capped seed quality), the weather factor is stepwise night-min only, and there is no one-consumption guard.
- **Evidence:** `transplant-chill-establishment#TCE-01`..`#TCE-03`, `#TCE-05`, `#TCE-06`.
- **Files:** `engine/transplants.ts#transplantWeatherFactor`, `#useTransplantBatch`, `engine/observe-views.ts`, `engine/crop-zone-commit.ts#applyZoneDECommit`, `engine/yield.ts#establishmentBonusPct`, `tools/registry-work-order-planting.ts`.
- **Change:** Use fraction units in `applyZoneDECommit` and apply the bonus to zone yield potential, publish `forecastNightMinC`/projected factor before planting, use a continuous bounded curve, and add `BATCH_ALREADY_BOUND`.
- **Acceptance:** a zoned pumpkin transplant at seed quality 1.0 shows ~2% yield uplift; the whole-field path is unchanged.

### WP-EN39 Winter cereal two-year cycle and vernalization authorities (P0/P1)
- **Problem:** Winter wheat is the only vernalizing/photoperiod crop and its harvest has `year_offset 1`, but runs end at day 365, so the gated cycle never matures; planting is still allowed with only a `requiresMultiYear` notice. Solar GDD scaling is passed only for long-day stands while a day-neutral sensitivity is published; two chilling constants exist; the winter-survival haircut is planting-date-only; vernalization fallbacks differ between GDD and stage; zoned chill uses air temperature while whole fields use soil; chilling hours are applied retroactively; warm winters always accrue 15% chill. The observation publishes vernalization/photoperiod numbers for every crop, `get_climate` exposes no day length/solar/GDD/base temperature, no chilling band or projection is published, no failed-winter alert exists, and `vernalizationSatisfied` has two shapes.
- **Evidence:** `sunlight-day-length#L-1`..`#L-4`, `warm-winter-vernalization#V1`, `#V3`..`#V7`, `#V10`.
- **Files:** `catalog/data/crops/winter_wheat.json`, `engine/run-config.ts#requiredHarvestHorizonDays`, `tools/registry-work-order-harvest.ts`, `tools/registry-work-order-planting.ts`, `engine/agronomy.ts#quarterlyCropGdd`, `#chillingHoursSincePlanting`, `engine/phenology.ts#solarGddModifier`, `#effectiveGddForDay`, `#stageForStandGdd`, `engine/crop-zones.ts#advanceAllZones`, `engine/timing-curves.ts#calibratedPlantingYieldFactor`, `engine/observe-views.ts`, `tools/registry/advanced-systems.ts#get_climate`.
- **Change:** Add an in-season spring-plantable vernalizing cereal (or allow benchmark spring planting) or score winter crops over an explicit 730-day horizon; refuse or require acknowledgement for multi-year planting in 365-day runs. Always pass realized solar and gate only vernalization/photoperiod on long-day; make `allowCeiling` explicit; re-export one chilling constant; integrate daily soil temperature; use one vernalization predicate. Gate published fields on response class (or `applied:false` with reason), add a `growingConditions` block, publish the chilling band and projection, raise a failed-vernalization alert with terminate/replant tools, and share one readout shape.
- **Acceptance:** a vernalizing crop planted in-window reaches mature and harvests within the run (or the 730-day run does); day-neutral crops and default 365-day runs are bit-identical; corn on one seed accumulates at most 10% less GDD when solar is halved and a cold snap no longer fakes full chilling; an empty farm returns climate fields without throwing.

### WP-EN40 Spray stop policy and rainfast (P2)
- **Problem:** Rainfast is checked only before application, a mid-job stop exists only under the opt-in strict ticket policy with no auto-resume, a ticket without a stop rule can never breach (omission is rewarded), the breach penalty is flat and names no resolution, and drift complaint magnitude is not derived from deposition.
- **Evidence:** `weather-spray-stop-breaches#WSS-02`..`#WSS-05`.
- **Files:** `engine/application-constraints.ts#rainfastMet`, `engine/scheduler/index.ts#strictStopRuleBreach`, `engine/spray-ticket-terms.ts#sprayStopBreach`, `engine/crop-operations.ts`, `engine/crop-interventions.ts#applySprayDriftComplaints`.
- **Change:** Check rain since application at Night with efficacy debit and rework, enforce declared stop rules for every ticket with auto-resume, require a stop rule (or derive one from the label), scale the penalty and name the resolution, and derive complaint magnitude from deposition.
- **Acceptance:** rain inside the rainfast window revokes efficacy and posts rework, and a no-cutoff spray is refused; a clean ticket posts nothing.

### WP-EN41 Nuisance complaint targeting and history (P2)
- **Problem:** `applyCommunityComplaintEvents` targets the first neighbour for odour/noise/trespass/crop damage instead of `complaintTargetForKind`, a fixed 7-day per-kind dedup suppresses worsening nuisances, the spray standing multiplier is advisory and neighbour-gated, only an aggregate count is persisted, the documented default dock differs from the magnitude-scaled live delta, and mitigation price ignores applied magnitude.
- **Evidence:** `nuisance-complaint#NC-01`, `#NC-02`, `#NC-04`, `#NC-06`.
- **Files:** `engine/community.ts#applyCommunityComplaintEvents`, `#complaintTargetForKind`, `#recordNeighbourComplaint`, `#averageCommunityStanding`, `engine/state/community-state.ts#NeighbourState`, `tools/registry/community.ts`, `tools/work-order-planning.ts#sprayBillPricing`.
- **Change:** Route every complaint through `complaintTargetForKind` with distance weighting, use a per-source cooldown or weekly cap, persist a bounded history with kind/magnitude/day, make the spray multiplier a settlement input, align docs with the live delta, and price mitigation from the applied delta.
- **Acceptance:** a noise event docks the town while a single-neighbour farm behaves as today, and a worsening nuisance produces extra complaints inside the week while an unchanged one stays at one per source per week.

### WP-EN42 Produce clamp and grade semantics (P2)
- **Problem:** `protect_clamp` accepts produce lots and charges cash but the produce Night branch never reads `clampCondition` (only the root branch does), and `produceHoldingLoss` returns the `chilled` grade from temperature alone even at zero injury hours.
- **Evidence:** `produce-holding-grade-decay#PRD-02`, `#PRD-04`.
- **Files:** `engine/crop-quality.ts#produceHoldingLoss`, `#advanceStoredCropQuality`, `#protectClampLot`, `tools/registry/storage.ts#protectClampPaid`.
- **Change:** Read `clampCondition` in the produce branch (or refuse produce clamp with `NO_ROOT_QUALITY`) and gate the chilled grade on `chillingPct > 0`/`timeFactor > 0`.
- **Acceptance:** a protected produce clamp loses strictly less than a warm one and a zero-hour cold reading keeps the prior grade; root-lot behaviour is unchanged.

### WP-EN43 Grain drying and aeration guards (P2)
- **Problem:** Heat damage is unreachable because the persisted dryer sits at the 60 C ceiling and callers cannot set temperature, equilibrium is one generic formula and aeration can silently wet grain, air overrides and fan cost are caller inputs, a stale equilibrium target suppresses mycotoxin risk, air is a regional daily mean with no timing window, and the quoted estimate uses a different capacity than the live batch.
- **Evidence:** `ambient-humidity-aeration#AHA-01`, `#AHA-02`, `#AHA-05`, `#AHA-07`.
- **Files:** `engine/drying.ts#heatDamageShare`, `#effectiveDryingAirTempC`, `#aerationEquilibriumMoisturePct`, `#aerateGrainLot`, `tools/registry/storage.ts#dry_batch`, `#withAerationMetadata`.
- **Change:** Add a bounded dryer temperature control and quote heat share before the batch; use per-crop EMC and refuse or warn wetting runs; derive air from persisted weather and keep fan rates engine-owned; expire the equilibrium stamp; expose an hourly air split; share one dryer capacity.
- **Acceptance:** a dryer set above 60 C produces a heat share and lower grade while at/below the ceiling stays 0; a humid-day aeration reports wetting and does not silently raise moisture.

### WP-EN44 Water, well and NAV readouts (P2)
- **Problem:** Drought never raises pumping energy; the lazy default well is 3,000 LPM rather than the 150 LPM catalog domestic well; water status omits severity and undiscounted capacity; refusals name the failing tool; the energy projection ignores stage weight and uniformity. Installed tile has no NAV bucket; water-right residual is a flat per-acre estimate far below purchase cost; ecosystem market NAV keeps counting settled cash; the fallback settled check disagrees with the shared helper.
- **Evidence:** `drought-well-capacity-irrigation-supply#WELL-01`, `#WELL-03`, `#WELL-05`..`#WELL-07`, `controlled-drainage-retention#DR-4`, `ecosystem-credit-integrity#ECO-06`, `#ECO-13`.
- **Files:** `engine/water-rights.ts#irrigationEnergyKwh`, `#DEFAULT_WELL_FLOW_LPM`, `#defaultWell`, `tools/registry/water.ts`, `engine/scoring.ts#NavBreakdown`, `#WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE`, `engine/ecosystem-markets.ts#ecosystemNavCents`, `#ecosystemCreditsSettled`.
- **Change:** Add and persist a published drought lift factor in energy; create lazy wells at catalog reliable flow; publish severity, capacity factor and pre-discount capacity per field; name non-circular enabling tools; fold stage weight and uniformity into the projection; add drainage, water-right and ecosystem buckets priced from persisted state; export and reuse one settled predicate.
- **Acceptance:** the same mm/acres cost strictly more at severity 1 than 0 while severity 0 is byte-identical; a home-yard field without a purchased well reports about 138 LPM; installing tile raises NAV by roughly its basis while a blown outlet lowers it; buying a 40-acre right does not book an immediate 77,500¢ loss.

### WP-EN45 Provider schemas and fallback tables (P1/P2)
- **Problem:** `replant` is not exposed for `plant_field`; `manage_bees place` does not persist the chosen site; `recordId` cannot be expressed for the settle tool; `manage_microclimate` is advertised but unregistered; `payForSandbags` is read by the handler but absent from the provider schema; `get_bee_treatment_guard` does not exist though an audit tells the agent to call it.
- **Evidence:** `heavy-rain-crusting#H-1`, `hive-siting#HS-01`, `ecosystem-credit-integrity#ECO-09`, `cold-wet-newborn#CN-07`, `flood-machinery-emergency#FME-09`, `mite-seasonality#F39-05`.
- **Files:** `tools/input-schema-fallbacks.ts`, `tools/registry/advanced-systems.ts#settleEcosystemTool`, `tools/registry/infrastructure.ts`, `tools/registry/records.ts`, `tools/livestock/registry-livestock-bees-actions.ts`, `tools/registry/field-work.ts#plant_field`, `tools/registry/quotes.ts#assess_hive_siting`.
- **Change:** Declare every handler-read argument in the fallback inventory (or a hand-written schema), validate enumerated values against engine kind tables, persist the seam on every placement path, clamp forecast offsets at the year boundary, and add the missing guard read.
- **Acceptance:** a native caller can send `replant`, `siteKind` and siting kinds; day-365 status succeeds; the guard tool answers pre-flight; unknown args still `VALIDATION_ERROR`.
- **Coordination:** generalises across plans 02, 09, 10, 15 - one owner for `input-schema-fallbacks.ts`.

### WP-EN46 Readouts must carry the actionable signal (P2)
- **Problem:** Readouts and notices publish a number without the code/reason/enabling tool, drop fields the engine already computes, truncate to the first few notices, or echo expired/stub values - so the agent cannot tell which hazard it faces or which action clears it. Examples: heat-loss notice points at predation control, greenhouse status omits energy rate and mould threshold, `get_field_microclimate` shows no hail exposure, `predictedThresholdDay` is a permanent stub.
- **Evidence:** `livestock-heat-load#HL-07`, `greenhouse-climate-ipm#G9`, `hail-swath#HS-11`, `mite-seasonality#F39-03`.
- **Files:** `engine/bees.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `tools/registry/foundation.ts`, `tools/registry/observability.ts`, `tools/registry/manure-storage.ts`, `engine/livestock-husbandry.ts#herdDiscipline`, `engine/pests.ts#pestObservationAlerts`.
- **Change:** Derive and publish the hazard code and enabling tool from the same authority the settlement uses, return structured alert objects, sort notices by loss before truncating with a dropped count, and compute stub fields or remove them.
- **Acceptance:** a heat-only loss names the shelter/microclimate tool; a siting hazard names stock/water/sprayer; a warm tank read includes `service_cooler`; the observation and the tool agree.

### WP-EN47 Calibration and provenance gaps (P2)
- **Problem:** Provisional constants (dome realized rate, hail background share, winterisation/burst costs, varroa peak day, hazard magnitudes, greenhouse fault window, forage horizon) have no documented basis or disagree with the published calibration; the heat dome declares 35 C for 5 July days but arms at 32 C.
- **Evidence:** `heat-dome-extreme#HD-04`, `hail-swath#HS-02`, `irrigation-winterisation#IW-05`, `mite-seasonality#F39-02`, `drought-heat-at-bloom#F34-04`, `flowering-heat-shatter#H-3`.
- **Files:** `engine/events.ts#heatDomeArmedForYear`, `#createEventSystem`, `engine/agronomy.ts#HAIL_BACKGROUND_INTENSITY_SHARE`, `engine/water-rights.ts#WINTERISATION_COST_CENTS`, `#BURST_PIPE_REPAIR_COST_CENTS`, `engine/apiary-quality.ts#VARROA_BROOD_PEAK_DAY`, `catalog/data/crops/alfalfa.json`, `catalog/data/products/livestock.json`, `engine/calibrated-weather.ts#CALIBRATED_EXTREMES`, `#extremeTriggerBasis`, `engine/events.ts#HEAT_DOME_TRIGGER_TEMP_C`.
- **Change:** Publish a calibration table with source notes, derive costs from system size/type, document day bases and convert, widen or clamp windows at year boundaries, and implement declared triggers as live bands or mark each row aspirational and publish the live band beside it.
- **Acceptance:** a many-seed reachability check matches the documented dome rate; a field 5 km out has zero hail damage; a 500-acre pivot pays proportionally more; every extreme row reports either a live trigger or an aspirational flag matching enforcement.

## 5. Suggested session split (context-optimised)

The bundle is large; each sub-session should take **one cluster group** and read only the named digests plus the files it touches.

| Sub-session | Work packages | Digest sources | Why together |
|---|---|---|---|
| A - Weather authority | WP-EN01, WP-EN23, WP-EN47 | C30 K9, C32 K5/K6/K19, C31 K7/K9, C33 K4 | All resolve through `weather.ts`; one resolver change |
| B - Hazard settlement | WP-EN02, WP-EN03, WP-EN04, WP-EN05 | C30 K1/K2, C31 K1/K2, C32 K2 | "Computed but not settled" + hardiness/drought authorities |
| C - Crop hazard | WP-EN14, WP-EN15, WP-EN21, WP-EN24, WP-EN27, WP-EN28 | C30 K14/K15, C32 K3/K7/K12/K13/K17 | Crop-completion/quality paths |
| D - Storage & drying | WP-EN20, WP-EN22, WP-EN43, WP-EN42 | C32 K1/K4/K18/K22, C30 K17 |
| E - Water & structures | WP-EN07, WP-EN10, WP-EN29, WP-EN35, WP-EN44 | C30 K8/K10/K16/K18, C33 K5/K6/K7/K18 |
| F - Apiary & pollination | WP-EN06, WP-EN30 (apiary half) | C30 K3/K4/K5, C32 K14/K15, C33 K15 |
| G - Livestock weather | WP-EN07, WP-EN25, WP-EN31, WP-EN36, WP-EN37 | C30 K6, C32 K9, C33 K9/K11/K13/K14 |
| H - Settlement hygiene | WP-EN16, WP-EN17, WP-EN18, WP-EN19, WP-EN26 | C31 K4/K5/K6/K8, C32 K10 |
| I - Calendar/unit fixes | WP-EN32, WP-EN33, WP-EN34, WP-EN38, WP-EN39, WP-EN45 | C33 K2/K3/K16/K19/K21, C31 K3 |
| J - Evidence & readouts | WP-EN12, WP-EN13, WP-EN41, WP-EN46 | C30 K12/K13, C31 K10/K11, C32 K11/K21, C33 K12 |

## 6. Coordination and deferral notes

- **Backlog contention:** this bundle overlaps heavily with the `core_backlog.json` work your other session is finishing (weather, crop-completion, livestock, apiary, storage, infrastructure, water-rights modules). Before touching any file, check for an in-progress claim and `git status`; if the item is being edited elsewhere, **put it at the back of your queue** and take another WP (see `00-coordination-and-deferral-protocol.md`).
- **`core_proposals/02` and `/04`** already cover the backlog framing - read them first and reference them instead of duplicating proposals.
- **Owner decisions needed:** honey grade vs foraging weather; standing vs delay-only shatter; Kc water-uptake-only; microclimate grid-coupling default; catalog season vs bloom calendar; water-right NAV disclosure; one-year ecosystem settlement; winter-crop horizon; heater payback; power continuity as a scored integral; heat-danger basis (32 C dry-bulb vs THI-80); solar one-season vs multi-year; potato outlet matrix advisory vs enforced; proxy lenses marked vs replaced; MONTHLY_NORMALS vs anchor; frost-event vs temperature exposure; clamp protection default.

## 7. Definition of done

- Each P0/P1 WP lands with a targeted test implementing its positive and negative scenario, and the representative audit is re-read to confirm closure.
- Only targeted checks (`biome` on touched files, the specific test files); **never the full suite or full check chain**.
- Record closed finding ids and audit paths in the session progress note; update the ledger through its official script if the workflow requires it.
