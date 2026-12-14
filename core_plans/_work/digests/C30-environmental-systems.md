# Digest C30 - environmental-systems
Scope: 19 audits (agent-environmental-readiness-v2). Severity totals: C0 H21 M76 L61 I0.
Audits digested: ambient-humidity-aeration-farmer, bee-foraging-weather-farmer, beekeeper-coordination-bloom-spray-farmer, bloom-calendar-farmer, cold-start-machinery-farmer, cold-wet-newborn-farmer, compound-disaster-campaign-farmer, controlled-drainage-retention-farmer, drought-heat-at-bloom-farmer, drought-pasture-failure-livestock-farmer, drought-well-capacity-irrigation-supply-farmer, dryland-water-stress-farmer, ecosystem-credit-integrity-farmer, equipment-winter-lay-up-farmer, field-microclimate-farmer, flood-machinery-emergency-farmer, flood-waterlogging-farmer, flowering-heat-shatter-farmer, frost-chain-farmer

## Clusters

### K1. Frost protection chain is consumed, priced and capped incorrectly (H5 M1 L2; 8 findings across 1 audit)
- Root cause: The frost chain has no single authority: the guard is stamped one Night after the night it should protect, the survival factor is a flat quality penalty even when no frost occurred, harvest and kill paths use private hardiness tables, resolved arms are never pruned, and the perennial-block harvest has no gate.
- Modules/files: water-rights, water-operations, agronomy, weather, crop-kill-gates, perennial-blocks; `src/farmbench/engine/water-rights.ts#frostProtectionOutcome`, `#FROST_CROP_HARDINESS_C`; `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight`; `src/farmbench/engine/weather.ts#frostHarvestGate`; `src/farmbench/engine/crop-kill-gates.ts#hardinessThresholdC`.
- Representative findings: `frost-chain-farmer#FC-06` - Frost arms never pruned; invariant cap reachable; `frost-chain-farmer#FC-01` - Frost guard consumed one day late; `frost-chain-farmer#FC-02` - Guard survival factor is an unconditional quality penalty; `frost-chain-farmer#FC-03` - Harvest gate private list, hardcoded threshold, dead delegate.
- Fix sketch: Order `advanceWaterOpsNight` before agronomy (or accept a same-day guard); grade frost first and let the guard raise graded quality toward 1; delete the private tender list and delegate to the shared hardiness table; prune resolved arms; call the field gate from `harvestBlock`; publish guard state.
- Acceptance: an armed guard protects the same night and a warm post-arm night has no penalty; a 40-arm season validates cleanly; unguarded severe frost still fails the stand.
- Priority: P0 - a reachable invariant throw can end the season and the paid guard currently does not protect.

### K2. Drought severity has no single authority across regime, event and subsystems (H1 M5 L2; 8 findings across 4 audits)
- Root cause: Drought is resolved differently everywhere: `droughtSeverityForState` reads only a `drought` event, the apiary hardcodes its own ladder, herd status reads regime only, `severe_drought` triggers nothing, the live regime path drops ET0 scaling, and the 1.5x water need is hidden from readouts.
- Modules/files: water-rights, weather, bees, events, foundation, livestock-tick-helpers; `src/farmbench/engine/water-rights.ts#droughtSeverityForState`; `src/farmbench/engine/events.ts#droughtActiveForState`; `src/farmbench/engine/weather.ts#applyClimateRegimeState`; `src/farmbench/engine/bees.ts#createApiarySystem`.
- Representative findings: `drought-well-capacity-irrigation-supply-farmer#WELL-02` - Drought severity ignores the seeded climate regime; `drought-heat-at-bloom-farmer#F34-02` - Two disagreeing drought severities; `drought-pasture-failure-livestock-farmer#LIVE-01` - Herd status drought factor is regime-only while settlement is event-or-regime; `drought-pasture-failure-livestock-farmer#LIVE-11` - Regime drought has zero severity and no well-capacity discount.
- Fix sketch: One drought-family resolver (event magnitude, else regime severity) used by irrigation feasibility/settlement, wells, apiary, herd status and notices; one id helper covering `drought` and `severe_drought`; apply the same ET0 factors in both regime functions.
- Acceptance: a regime-only drought returns non-zero severity and a 25% well-capacity discount, and apiary and herd-water readouts match settlement; a neutral year returns zero everywhere.
- Priority: P0 - it is the central environmental mechanic and spans four audits.

### K3. Bloom windows are converted on flat Jan-based 30-day months (H1 M1; 2 findings across 2 audits)
- Root cause: `(month - 1) * 30 + day` assumes a January-based flat year, but the run starts March 1 with real month lengths, so every bloom window lands about 59 days late; the math is duplicated in the apiary and the observation view.
- Modules/files: bees, observe-views, core/calendar; `src/farmbench/engine/bees.ts#apiaryBloomActive`; `src/farmbench/engine/observe-views.ts` (bloomCalendar publication); `src/farmbench/core/calendar.ts#runDayFromCalendarDate`.
- Representative findings: `bloom-calendar-farmer#F33-01` - Bloom windows converted on flat Jan-based 30-day months, not the March-start run calendar; `bee-foraging-weather-farmer#F32-01` - The bloom calendar uses flat Jan-based 30-day months against a March-start calendar.
- Fix sketch: Convert window bounds with `runDayFromCalendarDate` in both sites and emit the resolved start/end day in the published calendar.
- Acceptance: dandelion (4/15-5/20) is active on run day 46 and inactive on day 100; no day outside converted windows changes.
- Priority: P0 - a small exact fix, but it gates nectar, alerts, storage purity and contract risk.

### K4. Bee service weather comes from competing models and ignores flowering heat (H1 M1 L2; 4 findings across 3 audits)
- Root cause: Honey foraging and pollination use different weather models, a dead helper advertises a pollination path that is not wired, 35-40 C anthesis days never reduce pollination, honey or colony health, and no apiary alert surfaces heat or drought.
- Modules/files: apiary-quality, bees, agronomy-field-weather, timing-curves, agronomy; `src/farmbench/engine/apiary-quality.ts#forageIndex`; `src/farmbench/engine/bees.ts#forageWeatherFactor`; `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`; `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor`.
- Representative findings: `drought-heat-at-bloom-farmer#F34-01` - Anthesis heat never reaches bee pollination, honey or colony health; `bee-foraging-weather-farmer#F32-02` - Two inconsistent weather-foraging models (honey vs pollination); `bee-foraging-weather-farmer#F32-05` - `pollinationForageWeather` is a dead helper; `drought-heat-at-bloom-farmer#F34-05` - No apiary heat alert; dry-streak drought invisible to reads.
- Fix sketch: One `flightabilityForWeather` authority used by honey and pollination; delete or route the dead helper; feed the flowering-heat factor into pollination and nectar flow and publish it; add apiary heat/drought alerts with enabling tools.
- Acceptance: a 10 mm rain day at 22 C gives the same value for honey and pollination; a 34 C flowering corn day scores below a 25 C day; a clear 25 C day stays 1.
- Priority: P1.

### K5. Bloom/nectar pipeline has no single authority (M5 L3; 8 findings across 2 audits)
- Root cause: Catalog season and bloom calendar disagree, `BLOOM_CROPS` differs from `CROP_POLLINATION`, the mowing blackout is stamped only by two bespoke handlers, unseamed colonies get no bloom signal, the inspect projection never applies the calendar, floral purity latches on the first tick, honey grade ignores foraging weather, and a comment misstates the temperature constant.
- Modules/files: bees, apiary-quality, bees-winter-storage, observe-views, registry-apiary-harvest; `src/farmbench/engine/bees.ts#createApiarySystem`; `src/farmbench/engine/apiary-quality.ts#BLOOM_CROPS`; `src/farmbench/engine/bees-winter-storage.ts` (purity settlement); `src/farmbench/engine/observe-views.ts#fieldNectarWindow`.
- Representative findings: `bloom-calendar-farmer#F33-02` - Two disagreeing nectar-season authorities; `bloom-calendar-farmer#F33-05` - `BLOOM_CROPS` disagrees with `CROP_POLLINATION`; `bloom-calendar-farmer#F33-04` - Wildflower calendar and bloom bonus are ignored by unseamed colonies; `bee-foraging-weather-farmer#F32-04` - Honey grade does not respond to foraging weather.
- Fix sketch: Derive one nectar season and one per-crop nectar/pollination flag; stamp cuts at the single biomass-removal point; resolve bloom for unseamed colonies; pass `bloomActive` into the projection; stop short-circuiting purity on the stored value; document or wire the weather-to-grade link.
- Acceptance: `inNectarSeason` and `apiaryBloomActive` agree every day; a flowering `cut_flowers` stand yields the 1.25 multiplier; a dearth-then-bloom colony harvests at the higher purity band.
- Priority: P1.

### K6. Newborn cold-wet protection disagrees with itself and is partly inert (H2 M1 L5; 8 findings across 1 audit)
- Root cause: The brooder chore writes a setpoint the assessment calls cold for ages 4-20, cold-wet/creep settlement ignores tracked newborn cohorts that alerts and views use, bedding dryness has four windows and no year boundary, creep warmth is herd-wide and uncosted, and the paid thermal state is unreadable.
- Modules/files: species-husbandry, livestock-ration, livestock-husbandry, care, observe-alerts, observe-views, registry-livestock-husbandry, foundation; `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`; `src/farmbench/engine/livestock-ration.ts#assessBrooder`; `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`.
- Representative findings: `cold-wet-newborn-farmer#CN-01` - The brooder chore sets a temperature the brooder assessment calls cold; `cold-wet-newborn-farmer#CN-02` - Cold-wet and creep losses ignore tracked newborn cohorts; `cold-wet-newborn-farmer#CN-03` - Bedding dryness has four windows and the view ignores the year boundary; `cold-wet-newborn-farmer#CN-09` - Brooder temperature and creep warmth are not readable from status.
- Fix sketch: Export one `assessBrooderTargetC` used by chore and assessment; compute `newbornHeadFor(herd, 0)` once and gate cold-wet/creep on cohort presence; one year-aware bedding window; charge or cap creep warmth; publish thermal settings.
- Acceptance: after `check_brooder` at every age 0-21, `assessBrooder` returns BROODER_OK; a 5-newborn swine cohort with no `daysSinceBirth` loses head when cold and none when warmed.
- Priority: P1 - the advertised husbandry action currently raises mortality.

### K7. Ecosystem verification accepts evidence not bound to the enrolled record (H3; 3 findings across 1 audit)
- Root cause: The evidence gate only matches a free-text operations-log row by action string, the enrolled crop is validated and then discarded, and evidence may come from a different field than the record, so credits can be substantiated without a real practice on the enrolled acres.
- Modules/files: ecosystem-markets, records, programs; `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceValid`, `#ecosystemFieldPracticeEligible`; `src/farmbench/tools/registry/records.ts#file_log_entry`; `src/farmbench/tools/registry/programs.ts` (enrollment).
- Representative findings: `ecosystem-credit-integrity-farmer#ECO-01` - Verification accepts agent-authored free-text log entries as stewardship evidence; `ecosystem-credit-integrity-farmer#ECO-02` - Eligible crop is caller-declared and never rechecked; `ecosystem-credit-integrity-farmer#ECO-15` - Verification evidence may come from a different field than the enrolled record.
- Fix sketch: Require a completed work order on the record's field with matching operation, acreage and year; persist `cropId` and recheck it against the stand; require `evidence.fieldId === record.fieldId` and return a `field_mismatch` reason.
- Acceptance: a filed free-text `plant` entry with no completed order is rejected while a completed cover-crop order over the enrolled acres verifies; field-B evidence for record A is rejected.
- Priority: P1 - integrity of every credit claim.

### K8. Flood incident lifecycle makes neglect free and protection one night long (H2 M4 L3; 9 findings across 2 audits)
- Root cause: Asset exposure stops once a flood incident escalates and cash losses stop after four postings, protection stamps are discarded after one night, mitigation is farm-wide and free during the window, cold-store status comes from a power-outage action, the incident cap is silent, and the calibrated flood band and pump action are not wired.
- Modules/files: events, emergency-response, infrastructure-assets, events-breadth, calibrated-weather, tile-drainage; `src/farmbench/engine/events.ts#createEventSystem`; `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight`, `#applyPlaybookAssetEffect`; `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure`, `#protectAssetsFromFlood`.
- Representative findings: `flood-machinery-emergency-farmer#FME-01` - Neglect becomes cheap: exposure stops on escalation and losses stop after four; `flood-machinery-emergency-farmer#FME-02` - Flood protection lasts one exposure night; the through-day stamp is inert; `flood-machinery-emergency-farmer#FME-03` - Mitigation is farm-wide and free during the window; cold stores can never be fully protected; `flood-waterlogging-farmer#FLO-02` - The calibrated major-flood band is not wired to settlement.
- Fix sketch: Expose while `open || escalated` until expiry; replace the four-posting cap with a published escalating cap; honour `floodProtectedThroughDay`; scope protection to incident asset ids and price it; prune incidents and emit a notice when capped; use one flood duration authority and price lowland yield loss; give `pump` a settlement-visible effect.
- Acceptance: an ignored flood over 10 windows posts every window while a contained incident posts none; a sandbagged cold store takes no flood damage for the event's duration.
- Priority: P1.

### K9. Field-local weather is not resolved on decision paths (M6 L6; 12 findings across 4 audits)
- Root cause: `fieldWeather` applies elevation/frost/rain effects only when a profile is passed, but harvest frost gates, spray, scouting, advisory, drydown and some bee/frost/drainage readouts call regional or profile-less weather while agronomy and observation use the profile; acquired fields get no profile, grid coupling is opt-in, and frost/hail identity use different hash bases.
- Modules/files: weather, agronomy-field-weather, crop-operations, scouting, spray-ticket-terms, crop-interventions, grid-tick, leases, land-auctions, water-operations; `src/farmbench/engine/weather.ts#fieldWeatherProfileForField`; `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`; `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks`.
- Representative findings: `field-microclimate-farmer#FMC-01` - Harvest frost gate ignores field microclimate; field delegate is dead; `field-microclimate-farmer#FMC-03` - Live operational paths resolve field weather without the profile; `field-microclimate-farmer#FMC-02` - Fields acquired by lease/auction get no microclimate profile; `frost-chain-farmer#FC-05` - Frost forecasts in arm/harvest paths use regional weather, not field microclimate.
- Fix sketch: Add one `weatherForFieldState` helper resolving the profile and replace the six direct calls plus harvest/drydown/readout paths; assign catalog profiles on field creation; wire `standardCellWeatherFor` or pass profile options unconditionally; align centroid identity.
- Acceptance: a -2.6 C frost-pocket field gets the same tMin/precip in spray, scouting, advisory and settlement; a neutral profile is byte-identical to today.
- Priority: P1.

### K10. Soil-water and drainage flux are applied inconsistently (M5 L4; 9 findings across 3 audits)
- Root cause: Tile drainage removes a full design day on each quarter-day phase, retention is frozen at 0.35 on the coefficient path and applied more than once, the Night advisory ignores retention, a blown-out tile can reopen wet ground, blocked outlets are a flat 0.25 with no age curve or day stamp, and pasture growth ignores stored soil water.
- Modules/files: tile-drainage, agronomy-field-weather, automation, water-operations, grazing; `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`, `#tileReopensField`; `src/farmbench/engine/agronomy-field-weather.ts` (tile flux call); `src/farmbench/engine/automation.ts#advanceDrainageNight`; `src/farmbench/engine/water-operations.ts#setDrainageBlocked`.
- Representative findings: `flood-waterlogging-farmer#FLO-01` - Tile drainage is applied at full daily capacity every quarter-day tick; `controlled-drainage-retention-farmer#DR-2` - The coefficient path uses a frozen 0.35 retention, and retention is applied more than once; `controlled-drainage-retention-farmer#DR-1` - A blocked outlet is a flat 0.25 derate, not a growing retained share; `flood-waterlogging-farmer#FLO-03` - A blown-out tile can reopen a field.
- Fix sketch: Pass phase hours and current day into every drainage term, compute retention once in the caller and apply once, publish blocked retention from an age curve, stamp the outlet day on every mutation, check blowout/blocked before reopen, feed pond depth into trafficability, and use soil-water availability in pasture growth.
- Acceptance: a design tile removes at most one design day per day and day-30 retention is 0.6 in coefficient, readout and reopen; a broken tile cannot reopen wet ground.
- Priority: P1.

### K11. Winter machinery handling is automatic, inconsistent and unobservable (H2 M8 L6; 16 findings across 2 audits)
- Root cause: Lay-up is an unconditional Night pass that overrides the agent (the request branch is dead), uses a calendar deadline against temperature-driven damage, posts 8,500 c without the tool's cash guard, silently loses shed cover, and diverges in guards from the tool; cold-start risk is flat, wear is mislabelled and hidden, and there is no warming action.
- Modules/files: machinery-system, machinery, machinery-logistics, machine-capability; `src/farmbench/engine/machinery-system.ts` (lay-up, exposure, cold soak); `src/farmbench/engine/machinery.ts#isFreezingSeason`; `src/farmbench/tools/registry/machinery-logistics.ts` (lay-up tools); `src/farmbench/tools/registry/machinery.ts` (status row).
- Representative findings: `equipment-winter-lay-up-farmer#EWL-01` - Night lay-up is hard-coded automatic; the agent's request seam is dead; `equipment-winter-lay-up-farmer#EWL-02` - Lay-up deadline is calendar-only while cold damage is temperature-driven; `cold-start-machinery-farmer#CS-01` - Cold-start "365-day" evidence is a static fleet transform; `cold-start-machinery-farmer#CS-04` - The capability gate uses field soil temperature while the Night pass uses air temperature.
- Fix sketch: One exported lay-up routine gated on request (or an explicit skip); resolve the day's temperature once for lay-up and cold soak; share guards and funds checks; emit a cover-lost notice and publish `layUpProtective`, wear multiplier and exposure; use a calibrated start-risk curve and a named wear ratio; add warming/bulk winterise actions.
- Acceptance: an unrequested machine is neither stored nor charged while a requested one is stored once; a sub-zero October night both lays up eligible machines and charges exposure to unstored ones; -2 C and -25 C start risks differ.
- Priority: P1.

### K12. Profit evidence is static proxy lenses, not 365-day paired runs (H1 M6 L5; 12 findings across 10 audits)
- Root cause: Persona lenses patch lot value, machine condition, soil NPK, traceability or yield on one state instead of running the mechanic; several personas have no lens and the committed reference year is unprofitable, so no economic claim can be tested.
- Modules/files: runner/lifecycle-drivers-environmental, docs/reference/scripted-year-baseline.json; `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_SPECS`, `#machineLens`, `#lotLens`, `#soilLens`, `#verificationLens`.
- Representative findings: `cold-start-machinery-farmer#CS-01` - Cold-start "365-day" evidence is a static fleet transform plus condition/repair projection; `ecosystem-credit-integrity-farmer#ECO-10` - Matched persona counterfactual prices a traceability proxy, not ecosystem credits; `drought-pasture-failure-livestock-farmer#LIVE-07` - The persona counterfactual prices soil fertility, not pasture failure; `compound-disaster-campaign-farmer#F-08` - The compound-campaign reference lens is a machinery-condition proxy.
- Fix sketch: Replace proxy lenses with paired arms on one seed that exercise the mechanic (aeration strategy, lay-up/cold start, campaign response, herd reserves under drought, outlet control, water supply, ecosystem verify/settle, frost arm) and publish terminal NAV with signed assertions.
- Acceptance: each persona id resolves to a lens whose delta disappears when the mechanic is disabled; the committed baseline includes at least one profitable or paired run.
- Priority: P1 - without it no persona's economic claim is measurable.

### K13. Compound campaign scheduling and pricing are unbound (H1 M4; 5 findings across 1 audit)
- Root cause: Arming accepts a past start day and charges the retainer while elapsed steps never fire, no campaign is armed on the standard year, stored per-step raw severity is ignored by loss pricing, overlap uses the first active event's factor instead of the maximum, and a late-armed schedule can run past day 365.
- Modules/files: tools/registry/events, engine/events, events-breadth, weather-compound-disasters, run-config; `src/farmbench/tools/registry/events.ts#arm_disaster_campaign`; `src/farmbench/engine/events.ts#armDisasterCampaign`, `#compoundLossFactor`; `src/farmbench/engine/events-breadth.ts#eventLossCents`.
- Representative findings: `compound-disaster-campaign-farmer#F-01` - Arming a campaign with a past start day charges the retainer and silently skips elapsed steps; `compound-disaster-campaign-farmer#F-04` - The applied overlap factor is the first active event's, not the maximum; `compound-disaster-campaign-farmer#F-03` - Campaign step raw severity is stored but not used for loss pricing; `compound-disaster-campaign-farmer#F-02` - No campaign is scheduled on the standard seeded year.
- Fix sketch: Require `startDay >= clock.day` and schedule end <= 365 in both tool and engine; forward `rawSeverity` into `eventMagnitude`/`eventLossCents`; recompute the compound factor from the current de-duplicated count in every reader; arm the persona's campaign by default.
- Acceptance: arming day 10 on day 50 is refused with cash unchanged; hail 0.4 and 0.74 post different loss; three overlapping hazards yield 1.5 in observation, settlement and tool.
- Priority: P1.

### K14. Dryland ET mixes reference and crop-scaled demand (H1 M2 L2; 5 findings across 1 audit)
- Root cause: Soil ET is capped by reference `et0` while the deficit denominator scales by crop Kc, so flowering corn loses yield on a wet field and emergence cannot form a deficit; `cropCoefficient` ignores `cropId`; the irrigated counterfactual is a year-wide boolean 15% haircut; alerts suggest unavailable irrigation; the default run driver is a no-op.
- Modules/files: agronomy-field-weather, agronomy, weather, yield, observe-alerts; `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`; `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `#etWaterQualityCounterfactual`; `src/farmbench/engine/weather.ts#cropCoefficient`.
- Representative findings: `dryland-water-stress-farmer#D-1` - Crop Kc scales potential ET only; soil ET uses reference et0; `dryland-water-stress-farmer#D-2` - `cropCoefficient` ignores `cropId`; `dryland-water-stress-farmer#D-3` - `irrigated` counterfactual is a fixed 15% haircut selected by a boolean; `dryland-water-stress-farmer#D-5` - Default run driver is a no-op.
- Fix sketch: Choose one demand basis (scale both ETa and ETm by Kc, or drop Kc from potential ET); make Kc crop-specific or remove the parameter; derive irrigation benefit from applied mm; phrase rainfed alerts without an irrigation rescue; make the run summary name the driver and warn on no stand.
- Acceptance: well-watered flowering corn has ETa/ETm ~1 and no Ky loss while drought-stressed corn has a lower ratio; a fallow field is bit-identical.
- Priority: P1.

### K15. Flowering heat kills at the loss threshold and is warned too late (H1 M3 L1; 5 findings across 1 audit)
- Root cause: The kill gate uses the same 32 C/one-day threshold as the graded loss curve, the alert needs two hot days, anthesis projection is a fixed daily GDD rate with a 7-day forecast, shatter only penalizes harvest delay, and a corn-only legacy wrapper remains callable.
- Modules/files: crop-kill-gates, timing-curves, observe-alerts, phenology, crop-completion-harvest; `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`; `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`, `#shatterLossFactor`; `src/farmbench/engine/phenology.ts#predictedFloweringDayFor`.
- Representative findings: `flowering-heat-shatter-farmer#H-1` - Flowering-heat kill fires at the 32 C loss threshold after one hot day; `flowering-heat-shatter-farmer#H-2` - Heat alert threshold is above the corn kill threshold and suggests irrigation; `flowering-heat-shatter-farmer#H-4` - Flowering projection is fixed-rate; planting steer is blind past 7 days; `flowering-heat-shatter-farmer#H-5` - Shatter is a harvest-delay penalty, not a standing-crop loss.
- Fix sketch: Separate `killThresholdC`/`killMinimumHotDays` from graded loss rules; alert on the first hot day with the current factor and a real remedy; add a weather-driven p10/p50/p90 anthesis projection; accrue standing shatter after maturity; retire the legacy wrapper.
- Acceptance: a 33 C corn flowering day yields ~0.925 without kill while 39 C for the kill count kills; the first hot day raises exactly one alert.
- Priority: P1.

### K16. Water, well and irrigation readouts are not the modeled system (M2 L3; 5 findings across 1 audit)
- Root cause: Drought never raises pumping energy, the lazy default well is 3,000 LPM rather than the 150 LPM catalog domestic well, the water status omits severity and undiscounted capacity, refusals name the failing tool, and the energy projection ignores stage weight and uniformity.
- Modules/files: water-rights, tools/registry/water, catalog/water; `src/farmbench/engine/water-rights.ts#irrigationEnergyKwh`, `#DEFAULT_WELL_FLOW_LPM`, `#defaultWell`; `src/farmbench/tools/registry/water.ts` (status projection, enabling tools).
- Representative findings: `drought-well-capacity-irrigation-supply-farmer#WELL-01` - Drought never raises pumping energy; `drought-well-capacity-irrigation-supply-farmer#WELL-03` - The implied default well is 3,000 LPM, not the 150 LPM domestic well; `drought-well-capacity-irrigation-supply-farmer#WELL-07` - The named enabling tool is the failing tool, and the clamp notice has none; `drought-well-capacity-irrigation-supply-farmer#WELL-06` - `get_water_status` does not publish drought severity at top level or the undiscounted capacity.
- Fix sketch: Add and persist a published drought lift factor in energy; create lazy wells at catalog reliable flow; publish severity, capacity factor and pre-discount capacity per field; name non-circular enabling tools and remedies; fold stage weight and uniformity into the projection.
- Acceptance: the same mm/acres cost strictly more at severity 1 than 0 while severity 0 is byte-identical; a home-yard field without a purchased well reports about 138 LPM.
- Priority: P2.

### K17. Grain drying/aeration model is provisional and unguarded (M2 L4; 6 findings across 1 audit)
- Root cause: Heat damage is unreachable because the persisted dryer sits at the 60 C ceiling and callers cannot set temperature, equilibrium is one generic formula and aeration can silently wet grain, air overrides and fan cost are caller inputs, a stale equilibrium target suppresses mycotoxin risk, air is a regional daily mean with no timing window, and the quoted estimate uses a different capacity than the live batch.
- Modules/files: drying, storage-logistics, tools/registry/storage; `src/farmbench/engine/drying.ts#heatDamageShare`, `#effectiveDryingAirTempC`, `#aerationEquilibriumMoisturePct`, `#aerateGrainLot`; `src/farmbench/tools/registry/storage.ts` (`dry_batch`, `withAerationMetadata`).
- Representative findings: `ambient-humidity-aeration-farmer#AHA-01` - Heat-damage dockage is unreachable in the live path; `ambient-humidity-aeration-farmer#AHA-02` - Equilibrium is a generic provisional formula and aeration can wet grain unguarded; `ambient-humidity-aeration-farmer#AHA-05` - A stale aeration equilibrium target can suppress mycotoxin risk; `ambient-humidity-aeration-farmer#AHA-07` - `estimateDrying` and the live batch use different dryer capacity.
- Fix sketch: Add a bounded dryer temperature control and quote heat share before the batch; use per-crop EMC and refuse or warn wetting runs; derive air from persisted weather and keep fan rates engine-owned; expire the equilibrium stamp; expose an hourly air split; share one dryer capacity.
- Acceptance: a dryer set above 60 C produces a heat share and lower grade while at/below the ceiling stays 0; a humid-day aeration reports wetting and does not silently raise moisture.
- Priority: P2.

### K18. NAV does not price the assets and exclusions consistently (M3 L1; 4 findings across 3 audits)
- Root cause: Installed tile has no NAV bucket, water-right residual is a flat per-acre estimate far below purchase cost, ecosystem market NAV keeps counting settled cash, and the fallback settled check disagrees with the shared helper.
- Modules/files: scoring, tools/registry/water, ecosystem-markets; `src/farmbench/engine/scoring.ts#NavBreakdown`, `#WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE`; `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents`, `#ecosystemCreditsSettled`.
- Representative findings: `controlled-drainage-retention-farmer#DR-4` - Installed tile is not represented in NAV; `drought-well-capacity-irrigation-supply-farmer#WELL-05` - Water-right residual NAV is a flat per-acre estimate far below purchase cost; `ecosystem-credit-integrity-farmer#ECO-06` - `get_ecosystem_markets` NAV includes settled records and disagrees with scoring; `ecosystem-credit-integrity-farmer#ECO-13` - Fallback NAV settled check is inconsistent with the shared helper.
- Fix sketch: Add drainage, water-right and ecosystem buckets priced from persisted state and remaining basis or allocation; export and reuse one settled predicate in every path.
- Acceptance: installing tile raises NAV by roughly its basis while a blown outlet lowers it; buying a 40-acre right does not book an immediate 77,500 c loss; settled credits drop out of market NAV.
- Priority: P2.

### K19. Provider schemas and fallback tables diverge from handlers (M1 L2; 3 findings across 3 audits)
- Root cause: `recordId` cannot be expressed for the settle tool, `manage_microclimate` is advertised but unregistered, and `payForSandbags` is read by the handler but absent from the provider schema.
- Modules/files: tools/input-schema-fallbacks, tools/registry/advanced-systems, tools/registry/infrastructure, tools/registry/records; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `#COMMON_TOOL_ARG_KEYS`; `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool`; `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`.
- Representative findings: `ecosystem-credit-integrity-farmer#ECO-09` - `settle_ecosystem_credits` provider schema does not advertise `recordId`; `cold-wet-newborn-farmer#CN-07` - Fallback schema lists a `manage_microclimate` tool that is not registered; `flood-machinery-emergency-farmer#FME-09` - `payForSandbags` is read by the handler but absent from the provider schema.
- Fix sketch: Add the three keys to `TOOL_ARG_KEYS_BY_NAME`/fallback entries or give the tools closed hand-written schemas, and delete or alias the dead microclimate entry.
- Acceptance: a native call with `recordId` reaches the handler; every tool name in the fallback table resolves to a registered tool or alias.
- Priority: P2.

### K20. Bloom-spray coordination changes consequences but not timing or legality (M3 L2; 5 findings across 1 audit)
- Root cause: The pollinator gate is "any apiary exists", the bee-hazard factor is a flat 0.88 crop discount ignoring hive coverage, health and distance, notifying changes fallout but not spray timing or legality, contract evidence requires flowering on the settlement day, and drift geometry uses a placement standoff.
- Modules/files: work-order-label-checks, application-constraints, crop-quality, crop-completion-harvest, sprayer-hygiene, bees, apiary-gates; `src/farmbench/tools/work-order-label-checks.ts` (pollinator gate); `src/farmbench/engine/application-constraints.ts#pollinatorAllowed`; `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor`; `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators`.
- Representative findings: `beekeeper-coordination-bloom-spray-farmer#F36-01` - Pollinator spray gate uses "any apiary exists" instead of real foraging adjacency; `beekeeper-coordination-bloom-spray-farmer#F36-02` - `beeHazardYieldFactor` is a flat 0.88 crop penalty, not a bee-protection measure; `beekeeper-coordination-bloom-spray-farmer#F36-03` - Coordination changes consequences but not spray timing or legality; `beekeeper-coordination-bloom-spray-farmer#F36-05` - Drift geometry uses hive placement standoff, not actual field distance.
- Fix sketch: Compute foraging from live field-linked colonies and drift distance, scale the hazard by coverage/health/coordination, make the validated notice a precondition or warning, use the spray-day stage for contract evidence, and use hive seam to sprayed-field geometry.
- Acceptance: a flowering field with only distant hives is not refused while a seamed live colony blocks; more coordinated hives produce a smaller crop discount; a valid notice suppresses fallout.
- Priority: P2.

### K21. Ecosystem market lifecycle has unguarded and unobservable paths (M6 L4; 10 findings across 1 audit)
- Root cause: The advanced-systems enrollment skips duplicate/stacking/acreage guards, uncertainty is caller-chosen, claimed acres are not bound to practice acres, the manual settlement once-guard is a free-text note, the observation hardcodes quote and evidence, expiry and Night auto-settlement are unreachable in a one-year run, cancellation can no-op, credit prices are unbanded, the program catalog is absent from status, and scripted coverage synthesizes a verified record.
- Modules/files: tools/registry/advanced-systems, tools/registry/programs, ecosystem-markets, observe-views, validity/calibration-bands-late, runner/scripted; `src/farmbench/tools/registry/advanced-systems.ts#enrollEcosystemTool`, `#ecosystemTool`; `src/farmbench/engine/ecosystem-markets.ts` (enrollment, settlement, expiry).
- Representative findings: `ecosystem-credit-integrity-farmer#ECO-03` - Catalog-term enrollment skips duplicate, stacking and acreage guards; `ecosystem-credit-integrity-farmer#ECO-04` - Measurement uncertainty is caller-chosen; `ecosystem-credit-integrity-farmer#ECO-16` - Expiry and Night auto-settlement are unreachable inside a 365-day season; `ecosystem-credit-integrity-farmer#ECO-07` - Manual settlement once-guard is a free-text note.
- Fix sketch: Run the same enrollment guards before posting, derive uncertainty and practice acres from evidence, stamp typed settlement fields, project real quote/evidence and status-specific enabling tools, terminate season records at day 365, release field-years on cancel, band all credit prices, publish the program catalog, and drive the scripted scenario through public tools.
- Acceptance: a duplicate same-program enrollment returns ALREADY_ENROLLED with no cash movement; a caller 0% uncertainty still gets the evidence floor; a day-100 season record settles by day 365.
- Priority: P2.

### K22. Declared extremes are metadata, not the live mechanics (M3 L1; 4 findings across 3 audits)
- Root cause: The heat dome declares 35 C for 5 July days but arms at 32 C, `severe_drought` has no live trigger, derecho is aspirational, flood is not precipitation-driven, and the flood magnitude band is provisional.
- Modules/files: calibrated-weather, events, events-breadth; `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`, `#extremeTriggerBasis`; `src/farmbench/engine/events.ts#HEAT_DOME_TRIGGER_TEMP_C`; `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES`.
- Representative findings: `drought-heat-at-bloom-farmer#F34-04` - Calibrated extremes are metadata; declared heat/drought triggers are not the live ones; `flowering-heat-shatter-farmer#H-3` - Declared heat extreme is aspirational; live dome band is much milder; `flood-machinery-emergency-farmer#FME-05` - Flood is not precipitation-driven and its declared extreme is unmodelled; `flood-machinery-emergency-farmer#FME-10` - Flood magnitude is provisional and uncalibrated.
- Fix sketch: Implement the declared triggers as live bands or mark each metadata-only row aspirational and publish the live band beside it; gate flood on accumulated precipitation/ponded water and derive duration; route incident loss through `eventMagnitude`.
- Acceptance: every extreme row reports either a live trigger or an aspirational flag matching enforcement; a multi-day rainfall event produces a flood in the declared band.
- Priority: P2.

### K23. Dead or mis-aimed replant authority (L3; 3 findings across 2 audits)
- Root cause: `applyReplantFieldCompletion` is reachable only through a caller-less alias, and the playbook replant consumes any seed-replant lot for the first failed stand globally, so the dead path looks live and the live path can spend the wrong seed on the wrong field.
- Modules/files: water-operations, emergency-response; `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion`, `#replantFieldWorkOrderAlias`; `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect`.
- Representative findings: `compound-disaster-campaign-farmer#F-06` - `applyReplantFieldCompletion` is reachable only through a caller-less alias; `flood-waterlogging-farmer#FLO-05` - `applyReplantFieldCompletion` has no production caller; `compound-disaster-campaign-farmer#F-07` - Replant consumes a seed lot regardless of crop and targets the first failed stand.
- Fix sketch: Delete the dead alias or register it as a tool; bind the incident to a field and crop, match `lot.productId === 'seed-' + failedCropId` before consuming, and refuse with a code when no matching lot exists.
- Acceptance: one live replant authority per path; a corn lot is not consumed by a soybean replant and a field-B incident replants field B.
- Priority: P2.

## Cross-cutting root causes
- No single authority per concept - drought severity (K2), bloom calendar/nectar season (K3, K5), field weather profile (K9), frost hardiness (K1), drainage retention (K10), cold temperature (K11).
- Readout vs settlement divergence - status/observation projections recompute or omit persisted state (K2, K5, K6, K11, K16, K18, K21).
- Night-pass vs tool divergence - one action with two rule sets (K6, K8, K10, K11).
- Unbound or caller-supplied inputs - evidence, uncertainty, air temperature, fan cost, forecast minima (K4, K7, K12, K17, K21).
- Proxy profit evidence - K12 masks every other cluster's economic claim.

## Backlog overlap hints
- weather / field microclimate - likely overlaps CORE_BACKLOG modules: weather (B060, B082, B133, B191, B272, B591).
- apiary / pollination - likely overlaps CORE_BACKLOG modules: livestock-husbandry, livestock-health (B058, B113, B121, B164, B226, B300).
- drying / storage - likely overlaps CORE_BACKLOG modules: drying, storage-logistics (B083, B211, B238, B401).
- drainage / flood infrastructure - likely overlaps CORE_BACKLOG modules: infrastructure-assets, weather (B474, B476, B478, B480, B510, B511, B512).
- emergency / disaster response - likely overlaps CORE_BACKLOG modules: weather, machinery, programs (B405, B409, B698).
- ecosystem credits / programs - likely overlaps CORE_BACKLOG modules: programs, scoring (B681, B682, B684, B1062, B1063).
- newborn / livestock health - likely overlaps CORE_BACKLOG modules: livestock-health, livestock-husbandry (B044, B053, B062, B064).
- frost / crop completion - likely overlaps CORE_BACKLOG modules: crop-completion, weather (B205, B220, B379, B387).
- counterfactuals / scoring - likely overlaps CORE_BACKLOG modules: scoring, finance (B567, B571, B682).

## Context notes
- Richest audits: ecosystem-credit-integrity-farmer (17 findings), drought-pasture-failure-livestock-farmer (11), frost-chain-farmer (11), flood-machinery-emergency-farmer (10).
- Evidence quality: every audit is source-first with runtime not re-probed; no finding here is a runtime-probed outcome. Committed-artifact evidence appears in DR-7, F-08, WELL-04, WELL-09, LIVE-10, ECO-17 and FC-09 (mixed).
- Audit inconsistencies: dryland-water-stress-farmer and flowering-heat-shatter-farmer have no severity summary block (counts derived from labels); H-2 is labelled "Medium-High" and counted as Medium here.
- Prior-run reconciliations: bee-foraging F32-01..07 still reproduce; drought-pasture LIVE-01..10 still reproduce and LIVE-11 is new; controlled-drainage retention is now consumed and published but the blocked-outlet derate and frozen coefficient remain; drought-well order-time refusal and clamp notices improved while WELL-02 remains; field-microclimate resolved the read/write tools and harvest override notices while FMC-01..08 remain.
- Owner decisions needed: whether honey grade should follow foraging weather (F32-04); whether shatter is standing or delay-only (H-5); whether Kc is water-uptake-only (D-1); the microclimate grid-coupling default (FMC-04); catalog season vs bloom calendar as nectar authority (F33-02); water-right NAV disclosure (WELL-05); one-year ecosystem settlement semantics (ECO-16).
