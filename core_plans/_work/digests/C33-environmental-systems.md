# Digest C33 - environmental-systems
Scope: 18 audits (agent-environmental-readiness-v2). Severity totals: C1 H19 M75 L56 I0.
Audits digested: stock-water-freezing, storm-outage-automation, storm-tile-blowout, summer-heat-spike, sunlight-day-length, thermal-index-early-warning, transplant-chill-establishment, warm-winter-vernalization, weather-damage-to-panels, weather-fly-lameness, weather-livestock-sale-logistics, weather-spray-stop-breaches, wet-soil-nitrogen-loss, wet-traffic-compaction, wind-drift-downwind-exposure, winter-colony-survival, worker-heat-safety, yard-runoff-ditch-contamination

## Clusters
### K1. Winter cereal cannot complete its two-year cycle in a 365-day run (C1 H1 M1; 3 findings across 2 audits)
- Root cause: winter wheat is the only vernalizing/photoperiod crop and its harvest has year_offset 1, but runs end at day 365, so the gated cycle never reaches maturity or revenue; planting is still allowed with only a `requiresMultiYear` notice.
- Modules/files: `catalog/data/crops/winter_wheat.json`, `engine/run-config.ts#requiredHarvestHorizonDays`, `tools/registry-work-order-harvest.ts`, `tools/registry-work-order-planting.ts`.
- Representative findings: `sunlight-day-length-farmer#L-1` - Winter wheat cannot mature inside the 365-day scored year; `warm-winter-vernalization-farmer#V1` - A 365-day run cannot complete the winter-crop loop; `warm-winter-vernalization-farmer#V10` - Planting is allowed despite the multi-year horizon.
- Fix sketch: add an in-season spring-plantable vernalizing cereal (or allow benchmark spring planting), or score winter crops over an explicit 730-day horizon; refuse or require acknowledgement for multi-year planting in 365-day runs.
- Acceptance: positive - a vernalizing crop planted in-window reaches mature and harvests within the run; negative - day-neutral crops and default 365-day runs are bit-identical.
- Priority: P0 - the persona is unwinnable and the only photoperiod/vernalization path is unscored.

### K2. Unregistered domain-rejection codes surface as harness errors (H1; 1 finding across 1 audit)
- Root cause: `checkRotation` returns `WATER_FROZEN` and `PASTURE_REST_REQUIRED`, but only `FENCE_DOWN` is registered; the dispatcher marks unregistered handler codes `HARNESS_ERROR` with `harness: true`, so ordinary refusals score as programming faults.
- Modules/files: `engine/grazing.ts#GRAZING_ERRORS`, `tools/registry/housing.ts`, `tools/tool-codes.ts#requireToolResultCode`, `runner/dispatcher.ts`.
- Representative findings: `stock-water-freezing-farmer#SWF-01` - Rotation refusals become harness errors because their codes are unregistered.
- Fix sketch: register all `GRAZING_ERRORS` in `TOOL_RESULT_CODES` and `DOMAIN_REJECTION_CODES`, and add `enablingTool` (`manage_water_ops`, rest/`end_phase`) to the housing handler data.
- Acceptance: positive - a frozen or under-rested rotation returns a domain rejection with an enabling tool and does not increment the harness-fault count; negative - `FENCE_DOWN` keeps its status and a valid rotation returns `OK`.
- Priority: P1 - mis-scores legitimate agent decisions as harness faults.

### K3. Daily process rates applied on every quarter-day tick (H2 M2 L1; 5 findings across 2 audits)
- Root cause: the agronomy field pass runs in all four phases, so daily mineralization/denitrification and the full tile-drainage coefficient apply per 6-hour tick (~4x/day); the N readout shows one quarter of what settles, blowout uses a per-season curve per tick, and waterway sediment mixes daily runoff with annual rates.
- Modules/files: `engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`, `engine/soil.ts#updateSoilWithFlux`, `engine/tile-drainage.ts#dailyTileDrainageMm`, `engine/agronomy.ts#createAgronomySystem`, `tools/registry/observability.ts`.
- Representative findings: `wet-soil-nitrogen-loss-farmer#H-1` - Daily N process rates run on every quarter-day tick; `wet-soil-nitrogen-loss-farmer#H-2` - Tile drainage ignores the quarter-day hours; `storm-tile-blowout-farmer#STB-04` - Blowout hazard applies a per-season curve per day, at every phase; `wet-soil-nitrogen-loss-farmer#M-1` - The N balance readout shows one quarter of the settled flux.
- Fix sketch: pass `hours` into the N rate helpers and tile drainage, gate the blowout roll to Night or divide by tick count, derive today's readout from the ledger delta, and use one time basis for waterway sediment.
- Acceptance: positive - four 6-hour ticks equal one 24-hour update and displayed today totals equal the ledger delta; negative - a single 24-hour update is bit-identical.
- Priority: P1.

### K4. Weather resolver fragmentation across gates, readouts and settlement (H1 M4 L2; 7 findings across 7 audits)
- Root cause: callers use raw `dailyWeather` (neutral generator) instead of `weatherForStateRead`/`weatherForField`, dropping the persisted climate regime, field microclimate and heat-spike uplift; the tile-blowout hazard publishes three different probabilities for one roll.
- Modules/files: `engine/weather.ts#weatherForStateRead/#weatherForRunDay/#dailyWeather`, `engine/water-operations.ts#waterSystemStatus`, `engine/transplants.ts#transplantWeatherFactor`, `engine/spray-ticket-terms.ts#weatherForSprayStop`, `tools/registry/field-work.ts`, `engine/agronomy-field-weather.ts`, `tools/registry/observability.ts#getDrainageRisk`.
- Representative findings: `wind-drift-downwind-exposure-farmer#WD-02` - Booking and `get_drift_risk` read regional weather; settlement reads field weather; `transplant-chill-establishment-farmer#TCE-01` - Chill factor resolves a parallel regime instead of the run's persisted climate; `weather-spray-stop-breaches-farmer#WSS-01` - Stop weather bypasses the climate-aware resolver; `stock-water-freezing-farmer#SWF-06` - Trough round and water-system status use a different weather read than the tick.
- Fix sketch: one resolver entry point taking seed/climate/yearIndex/day/field profile; thread `state.climate` and the catalog through every call site; share one blowout hazard resolver between roll and readouts.
- Acceptance: positive - the same day yields one tMin/rain/wind across gate, readout and settlement; negative - neutral-regime year-0 runs are bit-identical.
- Priority: P1.

### K5. Stock-water freeze/heating authority split and heater lifecycle (H2 M3 L2; 7 findings across 1 audit)
- Root cause: three heating authorities disagree and the paid ice-breaking round or paddock heat never reaches the live tick; freeze-to-usable share has two formulas; the reserve report is pinned at tMinC 10; `heated` is permanent and costless; water-test analytes are caller-asserted; default herds carry no `waterQuality`.
- Modules/files: `engine/livestock-tick.ts#thermalReserveForHerd`, `engine/livestock-tick-helpers.ts#waterAvailabilityForHerd`, `engine/water-operations.ts#stockWaterHeated/#installTroughHeater/#checkStockWater`, `engine/livestock-husbandry.ts#effectiveWaterHeated`, `engine/livestock-reserves.ts#waterFreezeFraction/#reserveQualityReport`, `engine/observe-alerts.ts#RESERVE_REPORT_INPUT`, `engine/scenario.ts`.
- Representative findings: `stock-water-freezing-farmer#SWF-02` - Three heating authorities disagree; the paid round and paddock heat do not reach the tick; `stock-water-freezing-farmer#SWF-03` - The reserve projection is pinned at 10 C and no freeze window is forecast; `stock-water-freezing-farmer#SWF-04` - Freeze-to-usable share has two formulas and the report ignores tested quality; `stock-water-freezing-farmer#SWF-05` - Heater economics are degenerate.
- Fix sketch: one `usableWaterShare` authority consumed by tick, rotation gate and report; thread real weather and a forecast freeze alert; day-scope `heated`, charge heater upkeep, allow uninstall, prune slots; initialize `waterQuality`; derive test analytes from state.
- Acceptance: positive - a paid clear round equals a heater for that day and a -10 C forecast alerts before the night tick; negative - an unheated trough at -15 C still reports 0 usable and no round/heater keeps the share frozen.
- Priority: P1.

### K6. Power outage continuity is not modeled end-to-end (M5 L3; 8 findings across 1 audit)
- Root cause: scored power is a terminal snapshot, generator burn ignores load and capacity, campaign outage duration is ignored, playbook actions change no power state, most physical systems ignore the published `skip_all` policy, extension is unbounded, a generator asset outlives its transfer switch, and skip reasons collapse.
- Modules/files: `engine/power-system.ts#generatorBurnForNight/#advancePowerNight/#powerLoadSheddingPolicy`, `engine/scoring.ts#uptimeConditionAdjustment`, `engine/emergency-response.ts#applyPlaybookAssetEffect`, `engine/events.ts`, `engine/automation.ts`, `engine/automation-assets.ts`.
- Representative findings: `storm-outage-automation-farmer#SOA-02` - The scored power signal is a terminal one-day snapshot; `storm-outage-automation-farmer#SOA-03` - Generator fuel burn ignores the load carried; `storm-outage-automation-farmer#SOA-05` - Playbook actions are not functional; `storm-outage-automation-farmer#SOA-06` - Most physical systems never consult power.
- Fix sketch: a bounded yearly continuity ledger feeding scoring; load-based burn with infrastructure derate; bind outage days to `durationDays` with `extend`; make `start_generator` start power; thread power into dependent gates or publish a `powerDependentSystems` map; cap extension; retire the linked generator asset; structured skip reasons.
- Acceptance: positive - zero automation load burns no fuel and an outage year scores below a grid-up year; negative - a 20 kW unit at full load still burns exactly 1 L and on-time operations are unchanged.
- Priority: P1 - continuity is the persona's entire premise.

### K7. Structure weather damage application and repair path (H1 M4 L3; 7 findings across 1 audit)
- Root cause: hail swath and per-structure exposure never reach structures, fire double-damages, calibrated extreme bands do not drive damage, settlement fails open when a structure is missing and lacks per-event idempotency, the extreme pack gates only the heat dome, declared triggers are aspirational, and repair/insurance/status are opaque.
- Modules/files: `engine/events.ts`, `engine/infrastructure-assets.ts#applyStructureWeatherDamage`, `engine/diversified-enterprises.ts`, `engine/calibrated-weather.ts`, `engine/insurance.ts`, `tools/registry/infrastructure.ts`.
- Representative findings: `weather-damage-to-panels-farmer#WD-01` - Hail swath and per-structure exposure never reach structures; `weather-damage-to-panels-farmer#WD-02` - Fire applies generic storm damage plus a second burn; `weather-damage-to-panels-farmer#WD-08` - Settlement fails open and structures lack idempotency; `weather-damage-to-panels-farmer#WD-04` - Repair needs a loader construct order; structures have no insurance path.
- Fix sketch: persist `fieldId` on energy structures and per-event exposed ids, scale hail by swath, bind fire to the target, pass calibrated severity, fail closed with an idempotency stamp and annual cap, map extreme ids to events, surface repair blockers and insurance.
- Acceptance: positive - a hail swath missing field A leaves A intact while B is damaged; negative - derecho damage and no-hail hashes are unchanged.
- Priority: P1.

### K8. Drift physics, units and tolerances disagree across readout, booking and settlement (H2 M4 L3; 11 findings across 1 audit)
- Root cause: the wind-direction convention is inverted between deposition and complaint/label risk, settlement distance decay never falls below 0.5, two tolerances (0.35 vs 0.25) contradict each other, the readout hardcodes a 30 m buffer and labels km as metres, setback pivots m/s against a mph drift minimum, the forecast has no direction band, no mid-job hold exists, complaint feedback is opt-in, and `complaintLikely` is dead.
- Modules/files: `engine/weather.ts#driftDepositionFactor/#driftSetbackDistanceM`, `engine/community.ts#driftComplaintRisk`, `engine/application-constraints.ts#DRIFT_RISK_TOLERANCE`, `engine/crop-interventions.ts#sprayDriftExposureFromGeometry`, `engine/observe-views.ts#driftGeometryReadout`, `engine/scheduler/index.ts`.
- Representative findings: `wind-drift-downwind-exposure-farmer#WD-01` - Wind-direction convention inverted; `#WD-03` - Settlement deposition distance decay never falls below 0.5; `#WD-04` - Two drift tolerances; `#WD-05` - Drift geometry readout disagrees with settlement geometry.
- Fix sketch: pick one convention with a unit test, one fixed physical max distance shared by settlement and readout, one exported tolerance, one wind constant, readout reusing the settlement helper, a direction interval in confidence, scheduler pause on active sprays, and default standing pricing.
- Acceptance: positive - wind 90 deg gives deposition > 0 east and 0 west, and a 5 km target gets far less than 500 m; negative - a calm day and a 500 m target keep current values.
- Priority: P1.

### K9. Heat stress index authorities and mitigation (M3 L4; 7 findings across 3 audits)
- Root cause: `heatStressDanger` reduces exactly to T >= 32 while the THI-80 rule is never called, warning index and heat-loss magnitude use different formulas, danger flags carry no enabling tool, worker heat has no alert or mitigation and its factor is unbounded/humidity-blind, no heat threshold is published, and broiler vs feedlot alerts use truth vs forecast weather.
- Modules/files: `engine/livestock-depth.ts#heatStressDanger/#heatStressIndex`, `engine/livestock-ration.ts#heatFactorForHerd`, `engine/safety-system.ts#heatInjuryFactor`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `tools/registry/foundation.ts`.
- Representative findings: `thermal-index-early-warning-farmer#TIE-02` - Two heat-danger rules disagree and the THI rule is dead; `thermal-index-early-warning-farmer#TIE-05` - THI warning and heat-loss magnitude use different formulas; `summer-heat-spike-farmer#SHS-06` - Heat injury factor is unbounded and ignores humidity; `summer-heat-spike-farmer#SHS-04` - Worker heat has no live alert and no heat-specific mitigation.
- Fix sketch: one THI authority (or label both bases), derive intake loss from the same THI, add enabling tools beside danger flags, emit a `heat_safety` alert with PPE/shade actions, cap and humidity-weight the injury factor, publish the threshold, and use `forecastWeatherWithConfidence` for both alert loops.
- Acceptance: positive - a humid 32 C day scores above 1, a 50 C day is capped, and both alerts match the forecast call; negative - a dry 32 C day stays 1 and no herd emits nothing.
- Priority: P2.

### K10. Heat spike model and publication (M2 L1; 3 findings across 1 audit)
- Root cause: the published spike band duplicates engine constants as literals and names the wrong basis, the spike draw is regime-blind and uncoordinated with the heat dome, and the 0.4x night uplift is not published.
- Modules/files: `engine/observe-views.ts`, `engine/weather.ts#heatSpikeUpliftC`, `engine/events.ts#heatDomeArmedForYear`.
- Representative findings: `summer-heat-spike-farmer#SHS-01` - Published spike band duplicates engine constants as literals; `#SHS-02` - Spike is regime-blind and uncoordinated with the heat dome; `#SHS-07` - Minimum-temperature uplift is not published.
- Fix sketch: import the weather constants for display, scale probability by regime and cap the combined spike+dome uplift, publish `nightUpliftShare`.
- Acceptance: positive - changing `HEAT_SPIKE_MAX_UPLIFT_C` changes the published band and heat-regime years draw more spikes; negative - neutral years keep 0.05 and current display values.
- Priority: P2.

### K11. Worker injury model and safety status (H1 M7 L4; 12 findings across 1 audit)
- Root cause: `get_safety_status` reads only infrastructure incidents while Night heat injuries go to `labourManagement`; any certification grants the full discount, strain uses 0.75 vs 0.5, injury kind is calendar-driven, one PPE line covers every hazard, base rates make a hot week unobservable, the owner bypasses cert gates, `equipment_operation` has no caller, and several reads use the wrong hours/headcount.
- Modules/files: `engine/labor-system.ts`, `engine/safety-system.ts`, `tools/registry/observe.ts`, `engine/livestock-husbandry.ts` (worker fields).
- Representative findings: `worker-heat-safety-farmer#S1` - Worker injuries are invisible to `get_safety_status`; `#S5` - One PPE line protects against every hazard; `#S6` - A hot week is not observable at the published rates; `#S2` - Any certification grants the full hazard discount.
- Fix sketch: expose `workerInjuries`/`compClaimsCents` and notice codes, per-hazard certification and PPE, heat-weighted injury kinds, calibrated heat rate, owner heat exposure, and wire the equipment-operation gate.
- Acceptance: positive - a heat-injury season shows nonzero incidents and comp claims; negative - a calm season reports zero and unchanged hashes.
- Priority: P1.

### K12. Counterfactual lenses are proxies or absent (H1 M2 L6; 9 findings across 9 audits)
- Root cause: `lifecycle-drivers-environmental.ts` lenses labelled as the persona seam actually transform power availability or soil fertility, or no lens exists at all, so the profit stage cannot attribute a delta to the hazard the audit is about.
- Modules/files: `runner/lifecycle-drivers-environmental.ts` (`powerLens`, `soilLens`, `herdLens`, `proxyLens`, `COUNTERFACTUAL_LENSES`), `engine/run-config.ts`.
- Representative findings: `storm-outage-automation-farmer#SOA-01` - Profit lens is a power-availability proxy plus a static electricity lot; `thermal-index-early-warning-farmer#TIE-03` - The thermal lens is a herd-state proxy and is not labelled as one; `summer-heat-spike-farmer#SHS-03` - No spike toggle or paired spike/no-spike lens; `wind-drift-downwind-exposure-farmer#WD-11` - Drift counterfactual lens is a soil proxy.
- Fix sketch: mark proxy specs `proxy: true` or add paired arms that toggle the actual seam (outage transform, spray wind direction, heat-spike mode, yard containment, transplant chill, compaction, winter-crop timing) and publish the artifact.
- Acceptance: positive - each lens reports `proxy: true` or a NAV delta that disappears when the seam is disabled; negative - unrelated lens ids and hashes are unchanged.
- Priority: P2.

### K13. Processor pickup miss accounting and scheduling (H1 M1 L5; 7 findings across 1 audit)
- Root cause: a missed pickup's discount never posts a loss, so receivables stay at par in NAV and the penalty has no score effect; repeated misses compound uncapped, head is removed at booking so delays cost nothing, there is no reschedule/cancel, the risk band reads truth rather than forecast, `weight` is silently ignored, and the miss notice names no tool.
- Modules/files: `engine/livestock.ts`, `engine/market-system.ts#settleProcessingItems`, `tools/livestock/registry-livestock-sales.ts`, `engine/scoring.ts`, `tools/registry/foundation.ts#processorPickupRisk`.
- Representative findings: `weather-livestock-sale-logistics-farmer#SL-01` - A missed pickup's discount never posts a loss; `#SL-06` - Repeated misses compound without a cap; `#SL-08` - A delayed pickup has no holding cost; `#SL-02` - No pre-emptive reschedule or cancel.
- Fix sketch: post a balanced write-off and reduce the receivable, cap the aggregate penalty, charge holding/shrink, add a reschedule action, compute the band from `forecastWeather`, echo ignored args, and attach an enabling tool to the notice.
- Acceptance: positive - after a miss terminal NAV falls by exactly the penalty and a reschedule avoids it; negative - an on-time pickup keeps its ledger entry byte-identical.
- Priority: P1.

### K14. Fly/lameness husbandry (H1 M2 L3; 6 findings across 1 audit)
- Root cause: a footbath-only programme suppresses the fly-strike and lice/mange hazards because programme presence short-circuits the unmanaged branch while `programmeActive` counts only fly-control stamps; barn hygiene never reaches lameness, shear relief is a flat 120 days, "wet month" is one wet day, a published recovery constant is dead, and orientation lacks ages/tools.
- Modules/files: `engine/livestock-husbandry.ts#herdDiscipline/#programmePenalties/#shearReliefActive/#lamenessScoreForHerd`, `tools/livestock/registry-livestock-parasites.ts#footbath`, `engine/predation.ts#checkBarnHygiene`, `engine/observe-views.ts`.
- Representative findings: `weather-fly-lameness-farmer#FL-01` - A footbath-only parasite programme suppresses the fly-strike and lice/mange hazards; `#FL-02` - Barn hygiene never reaches lameness or husbandry penalties; `#FL-07` - Shear relief is a flat 120 days; `#FL-04` - "Wet month" is a single wet day.
- Fix sketch: gate the hazard on stale control stamps rather than programme existence, feed bedding/pest counts into lameness, make shear relief season-aware, use a trailing precipitation window, remove the dead constant, and publish ages plus enabling tool.
- Acceptance: positive - a dipped sheep herd with no fly control in a hot month still takes the fly-strike penalty and warning; negative - fresh fly control plus a footbath pays neither penalty and dry-day math is unchanged.
- Priority: P1.

### K15. Apiary winter survival calibration and readout (M3 L2; 5 findings across 1 audit)
- Root cause: the live 15 kg winter ration contradicts the calibrated 60 lb/27.2 kg reserve, `winterRisk` ignores queen status, withdrawal and the loss fraction while the survivor marker is farm-wide, apiary drought severity is a hardcoded ladder instead of the persisted event band, starvation can start on the exact-ration day, and feed ETA can be `Infinity`.
- Modules/files: `catalog/data/apiary/apiary.json`, `engine/bees.ts#deriveWinterRisk`, `engine/calibrated-livestock.ts#calibratedWinterRationKg/#winterLossFraction`, `engine/water-rights.ts#droughtSeverityForState`, `engine/bees-winter-storage.ts`, `engine/operational-rule-helpers.ts#beeFeedTicksRemaining`.
- Representative findings: `winter-colony-survival-farmer#F37-01` - Live winter ration (15 kg) contradicts the calibrated 60 lb reserve; `#F37-02` - `winterRisk` ignores queen status and the survivor marker is farm-wide; `#F37-03` - Apiary drought severity is a hardcoded ladder; `#F37-04` - Starvation can start on the day the reserve is exactly consumed.
- Fix sketch: one calibrated ration authority, a risk readout with queen/withdrawal/loss fraction, `droughtSeverityForState`, next-tick starvation evaluation, and a bounded ETA sentinel.
- Acceptance: positive - a queenless stored colony reads high risk and a light drought hits the apiary per its band; negative - a queenright, fully fed, low-mite colony reads low and current feed math is unchanged.
- Priority: P2.

### K16. Calendar ordinal vs day-of-year and year rollover (H1 M1 L2; 4 findings across 4 audits)
- Root cause: some stamps store absolute ordinals while readers subtract day-of-year, trough-check history stores no year index, pickup day is validated against day-of-year only, and the broiler heat-window loop resolves `clock.day + offset` without a year guard and throws at year end.
- Modules/files: `engine/observe-views.ts#flyRiskBand`, `engine/livestock-husbandry.ts#stockWaterOutage`, `tools/livestock/registry-livestock-sales.ts`, `engine/observe-alerts.ts#environmentalReadinessAlerts`.
- Representative findings: `thermal-index-early-warning-farmer#TIE-01` - The broiler heat-window alert can throw past year end; `weather-fly-lameness-farmer#FL-03` - `flyRiskBand` mixes day-of-year with an absolute day stamp; `weather-livestock-sale-logistics-farmer#SL-04` - `pickupDay` is validated against day-of-year only; `stock-water-freezing-farmer#SWF-09` - Trough-check history compares day-of-year only.
- Fix sketch: persist and compare absolute crop-day ordinals everywhere, and mirror the feedlot `targetDay > 365` guard (or roll year) in the broiler loop.
- Acceptance: positive - a year-2 fly control reads managed, day 350 books a next-year pickup, and day-365 observation completes; negative - year-0 behavior is unchanged.
- Priority: P1 - TIE-01 can throw observation construction on day 365.

### K17. Yard runoff containment seam (H1 M2 L1; 4 findings across 1 audit)
- Root cause: containment is hardcoded at the only Night caller so yard routing never fires, no persisted yard containment state or tool exists, contamination risk has no priced consequence or complaint, and yard mass is not linked to waterway conveyance/sediment.
- Modules/files: `engine/scheduler/index.ts#runNightAutomations`, `engine/automation.ts#advanceDrainageNight`, `engine/tile-drainage.ts#yardRunoffRouting`, `engine/community.ts#causalComplaintSignals`.
- Representative findings: `yard-runoff-ditch-contamination-farmer#YRD-01` - Containment is hardcoded at the only Night caller; `#YRD-02` - No yard containment state and no tool to contain the yard; `#YRD-03` - Contamination risk has no priced consequence or complaint; `#YRD-04` - Yard-routed mass is not linked to waterway conveyance/sediment.
- Fix sketch: persist a yard record and pass it from the scheduler, derive direction from geometry and rain, add `yard_status`/`contain_yard`, register a runoff complaint signal with enabling tool, and scale risk by waterway conveyance.
- Acceptance: positive - an uncontained yard on a 20 mm day routes to the ditch with risk > 0.3 and files a complaint; negative - a contained yard stays at zero.
- Priority: P1.

### K18. Tile drainage integrity and repair (H1 M3 L1; 5 findings across 1 audit)
- Root cause: repair cash has two unkeyed posting sites and the direct path skips labour/inspection, the waterway submodel is unreachable and never repaired, tile age never contributes to blowout risk, repair over-restores condition for free, and Night ponding vs agronomy use different infiltration authorities.
- Modules/files: `engine/tile-drainage.ts#applyTileBlowout/#repairTileBlowout/#tileBlowoutProbability`, `tools/registry/infrastructure.ts#infrastructureToolEntries`, `engine/crop-interventions.ts#applyTileRepairCompletion`, `tools/registry/field-work.ts#install_tile`, `engine/automation.ts#advanceDrainageNight`.
- Representative findings: `storm-tile-blowout-farmer#STB-01` - Repair cash has two independent posting sites and the direct path skips labour; `#STB-02` - The waterway submodel is unreachable and never repaired; `#STB-03` - Tile age never contributes to blowout risk; `#STB-05` - Repair over-restores tile condition for free.
- Fix sketch: one keyed settlement helper, refuse direct repair while an order is bound and charge hours, accept a bounded `waterwayFraction` and restore the waterway, derive `yearsSinceInstall`, restore the pre-blowout condition, and use one infiltration authority.
- Acceptance: positive - exactly one ledger posting per repair and an old tiling fails more often at equal condition; negative - emergency repair without an order still works and fraction-0 fields keep exact numbers.
- Priority: P1.

### K19. Transplant establishment disclosure and zoned bonus scale (M2 L2; 4 findings across 1 audit)
- Root cause: hand-off chill is disclosed only after the batch is consumed, zoned settlement divides the stored fraction bonus by 100 (and applies it to capped seed quality), the weather factor is stepwise night-min only, and there is no one-consumption guard.
- Modules/files: `engine/transplants.ts#transplantWeatherFactor/#useTransplantBatch`, `engine/observe-views.ts` transplant view, `engine/crop-zone-commit.ts#applyZoneDECommit`, `engine/yield.ts#establishmentBonusPct`, `tools/registry-work-order-planting.ts`.
- Representative findings: `transplant-chill-establishment-farmer#TCE-03` - Zoned settlement applies the establishment bonus at 1/100 scale; `#TCE-02` - Hand-off chill is disclosed only after the batch is consumed; `#TCE-05` - Weather factor is stepwise and night-minimum only; `#TCE-06` - No direct one-consumption guard.
- Fix sketch: use fraction units in `applyZoneDECommit` and apply the bonus to zone yield potential, publish `forecastNightMinC`/projected factor before planting, use a continuous bounded curve, and add `BATCH_ALREADY_BOUND`.
- Acceptance: positive - a zoned pumpkin transplant at seed quality 1.0 shows ~2% yield uplift; negative - the whole-field path is unchanged.
- Priority: P1 - the unit bug nullifies the feature on default zoned fields.

### K20. Spray stop policy and rainfast (M3 L2; 5 findings across 1 audit)
- Root cause: rainfast is checked only before application, a mid-job stop exists only under the opt-in strict ticket policy with no auto-resume, a ticket without a stop rule can never breach (omission is rewarded), the breach penalty is flat and names no resolution, and drift complaint magnitude is not derived from deposition.
- Modules/files: `engine/application-constraints.ts#rainfastMet`, `engine/scheduler/index.ts#strictStopRuleBreach`, `engine/spray-ticket-terms.ts#sprayStopBreach`, `engine/crop-operations.ts`, `engine/crop-interventions.ts#applySprayDriftComplaints`.
- Representative findings: `weather-spray-stop-breaches-farmer#WSS-02` - No post-spray rainfast washoff or rework; `#WSS-03` - A mid-job stop only exists under the opt-in strict ticket policy; `#WSS-04` - A ticket without a stop rule can never breach; `#WSS-05` - The breach penalty is flat and the notice names no resolution.
- Fix sketch: check rain since application at Night with efficacy debit and rework, enforce declared stop rules for every ticket with auto-resume, require a stop rule (or derive one from the label), scale the penalty and name the resolution, and derive complaint magnitude from deposition.
- Acceptance: positive - rain inside the rainfast window revokes efficacy and posts rework, and a no-cutoff spray is refused; negative - a clean ticket posts nothing and explicit-rule pricing is unchanged.
- Priority: P2.

### K21. Vernalization/photoperiod computation authorities (H1 M4 L3; 8 findings across 2 audits)
- Root cause: solar GDD scaling is passed only for long-day stands while a day-neutral sensitivity is published, the photoperiod ceiling differs by call site, two chilling constants exist, the winter-survival haircut is planting-date-only, vernalization fallbacks differ between GDD and stage, zoned chill uses air temperature vs soil, chilling hours are applied retroactively, and warm winters always accrue 15% chill.
- Modules/files: `engine/agronomy.ts#quarterlyCropGdd/#chillingHoursSincePlanting`, `engine/phenology.ts#solarGddModifier/#effectiveGddForDay/#stageForStandGdd`, `engine/crop-zones.ts#advanceAllZones`, `engine/timing-curves.ts#calibratedPlantingYieldFactor`, `engine/observe-views.ts`.
- Representative findings: `sunlight-day-length-farmer#L-2` - Solar GDD scaling is passed only for long-day stands; `warm-winter-vernalization-farmer#V3` - Inconsistent vernalization fallback between GDD and stage; `#V4` - Zoned chill uses air temperature, whole fields use soil temperature; `#V5` - Legacy chilling estimate applies today's temperature retroactively.
- Fix sketch: always pass realized solar and gate only vernalization/photoperiod on long-day, make `allowCeiling` explicit, re-export one chilling constant, integrate daily soil temperature, and use one vernalization predicate.
- Acceptance: positive - corn on one seed accumulates at most 10% less GDD when solar is halved and a cold snap no longer fakes full chilling; negative - zero solar still accrues thermal GDD and a day-neutral crop's harvest day is unchanged.
- Priority: P1.

### K22. Crop-climate readouts publish inapplicable or missing facts (M5 L1; 6 findings across 2 audits)
- Root cause: the observation publishes winter-wheat vernalization/photoperiod numbers for every crop with no `vernalizationIncluded` check, `get_climate` exposes no day length/solar/GDD/base temperature, no chilling band or projection is published, no failed-winter alert exists, and `vernalizationSatisfied` has two shapes.
- Modules/files: `engine/observe-views.ts` field blocks and `#vernalizationReadout`, `tools/registry/advanced-systems.ts#getClimate`, `engine/phenology.ts`, `engine/agronomy.ts`.
- Representative findings: `sunlight-day-length-farmer#L-3` - Observation publishes winter-wheat vernalization/photoperiod numbers for every crop; `sunlight-day-length-farmer#L-4` - `get_climate` exposes no day length, solar, GDD or base temperature; `warm-winter-vernalization-farmer#V6` - Vernalization readout published for non-vernalizing crops; `#V7` - No chilling band, rate or projection is exposed.
- Fix sketch: gate fields on response class/`vernalizationIncluded` (or `applied: false` with reason), add a `growingConditions` block, publish the chilling band and projection, raise a failed-vernalization alert with terminate/replant tools, and share one readout shape.
- Acceptance: positive - winter wheat's published fraction matches the applied GDD scaling and an empty farm returns climate fields without throwing; negative - a day-neutral crop's GDD is bit-identical with and without the published factors.
- Priority: P2.

### K23. Compaction physics and decision support incomplete (M8 L3; 11 findings across 1 audit)
- Root cause: the wet threshold sits above the trafficability ceiling, zoned tillage never writes compaction, stone pick/mulch use static saturation, nightly relief is unconditional, compaction does not degrade trafficability or scalar infiltration, only soil-engaging passes compact, and there is no projection, attribution or compaction-only lens.
- Modules/files: `engine/soil-grading.ts#compactionUplift`, `engine/crop-operations.ts#compactionAfterPass`, `engine/soil.ts#TRAFFICABILITY_MAX_WFPS/#updateSoilWithFlux/#soilTrafficabilityReason`, `engine/scheduler/zone-commit.ts`, `engine/agronomy.ts`, `spatial/kernels.ts#waterCellTick`, `tools/registry/observability.ts`.
- Representative findings: `wet-traffic-compaction-farmer#C1` - The compaction "wet" threshold sits above the trafficability ceiling; `#C2` - Zoned tillage commits never write compaction; `#C4` - Unconditional nightly compaction relief; `#C6` - Compaction does not reduce infiltration in the scalar soil-water path.
- Fix sketch: key wet terms on the trafficability limit, apply the model in zoned commits and machine passes, use dynamic WFPS, weather-gate relief, tighten trafficability and scalar infiltration, project uplift/yield at decision time, emit notices, and add a compaction-only pair.
- Acceptance: positive - a forced wet pass raises compaction and lowers the projected yield factor, and a compacted field is less drivable; negative - dry passes and fields without the new notices keep current hashes.
- Priority: P2.

### K24. Nitrogen decision inputs and readouts (H1 M3 L2; 6 findings across 1 audit)
- Root cause: spring precipitation is caller-asserted (default 0) and the wet-spring warning is never merged, the leaching readout uses a different drainage basis, soil N baselines have no source basis, no agent-facing N budget reconciliation exists, the retention caveat is unpinned, and split-N stage labels are caller-supplied.
- Modules/files: `tools/registry-work-orders.ts`, `tools/work-order-planning.ts`, `engine/nutrient-timing.ts`, `engine/nutrient-recommendations.ts`, `tools/registry/observability.ts`, `engine/soil.ts#nutrientMassBalance`.
- Representative findings: `wet-soil-nitrogen-loss-farmer#H-3` - Wet-spring retention is caller-asserted and its warning is dropped; `#M-2` - The observation's leaching estimate has a different drainage basis; `#M-3` - Soil N baselines have no source basis; `#M-4` - No agent-facing N budget reconciliation.
- Fix sketch: derive spring precipitation from weather history and merge warnings, share the tick drainage helper, cite or tag the baselines, publish a budget with a residual field, pin the retention test, and derive stage from the stand.
- Acceptance: positive - booking fall N after 300 mm of spring rain warns and floors retention, and the budget residual is within tolerance; negative - a dry spring keeps its factor and a field without a ledger returns an explicit incomplete basis.
- Priority: P2.

## Cross-cutting root causes
- Multiple weather authorities (`dailyWeather` vs `weatherForStateRead`/`weatherForField`) - K4, K9 (truth vs forecast), K16 (spike/day), K21 (air vs soil chill).
- Stored values in mixed units or calendars (fraction vs percent, day-of-year vs absolute ordinal) - K16, K19, K13.
- Readouts recompute instead of publishing the applied value - K3, K9, K10, K18, K22.
- Caller-asserted inputs bypass derived state - K5 (water-test analytes), K13 (`weight`), K20 (omitted stop rule), K24 (spring precip, stage labels).
- Counterfactual lenses not tied to the seam being audited - K12 (and the "no lens" items inside K1, K19, K23).

## Backlog overlap hints
- weather / climate resolution - likely overlaps CORE_BACKLOG modules: weather, info-sensors, observe.
- power and structures - likely overlaps CORE_BACKLOG modules: power-system, infrastructure-assets, machinery-repair, insurance.
- livestock water, fly/lameness, pickup - likely overlaps CORE_BACKLOG modules: livestock-husbandry, livestock-health, housing-grazing, storage-logistics.
- worker heat safety - likely overlaps CORE_BACKLOG modules: labour-system, compliance-system.
- crops, tile drainage, compaction, N - likely overlaps CORE_BACKLOG modules: agronomy, crop-completion, machinery, water-rights.

## Context notes
- Richest audits (most findings): worker-heat-safety (13), warm-winter-vernalization (12), wet-traffic-compaction (12), wind-drift-downwind-exposure (11), stock-water-freezing (10).
- Severity ambiguity: sunlight-day-length `L-5` is labelled [Low-Medium] and is counted as Low in the totals above (counting it Medium gives M76 L55).
- Finding-id collisions across audits: `WD-01..WD-11` exist in both weather-damage-to-panels and wind-drift-downwind-exposure - always cite the audit path, not just the id.
- Marked resolved/stale: wet-soil-nitrogen-loss `L-1` (retention-at-completion caveat no longer reproduces), storm-tile-blowout post-remediation sediment note (residual STB-07), thermal-index "no live caller" hypothesis is false (TIE-02), stock-water prior notes only partly resolved (SWF-02/03/08 survive).
- All 18 audits are source-verified with no runtime probe; runtime claims (throws, hash changes) are not re-probed and should be treated as source-based predictions.
- Owner decisions needed: winter-crop horizon (730-day vs spring cereal), heater payback economics, whether power continuity becomes a scored integral, and which heat-danger basis (32 C dry-bulb vs THI-80) is authoritative.
