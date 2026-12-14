# Digest C31 - environmental-systems
Scope: 19 audits (agent-environmental-readiness-v2). Severity totals: C0 H22 M95 L70 I0.
Audits digested: grain-bin-dust-fire, graze-rest-parasite-load, greenhouse-climate-ipm, hail-swath, hay-windrow-weather, heat-dome-extreme, heat-milk-cold-chain, heavy-rain-crusting, hive-siting-environmental-hazards, hive-water-stress-forage-dearth, honey-humidity-storage, humidity-leaf-wetness-disease, irrigation-winterisation, layer-photoperiod-egg-output, livestock-cold-winter-ration, livestock-heat-load, manure-storage-weather, mite-seasonality, mud-trafficability-machine-wear

## Clusters
### K1. Environmental hazard magnitude never reaches settlement (High 4, Medium 15, Low 4; 23 findings across 12 audits)
- Root cause: The engine computes environmental stress (dome uplift, crust survival, cold/heat ration, water debit, mite growth, parasite rest) but the loss path reads a different input or applies it only in one stage, so the hazard is mostly cosmetic.
- Modules/files: `engine/events.ts` (`tMaxUpliftC` written, never applied to weather); `engine/crop-kill-gates.ts#evaluateCropKillGates`; `engine/agronomy.ts`/`phenology.ts`/`yield.ts` (crust loss not in `populationFactor`); `engine/livestock-tick.ts` (cold/heat ration); `engine/bees.ts#updateColony`; `engine/grazing.ts#advancePaddocksNight`.
- Representative findings: `heat-dome-extreme#HD-01` - Dome temperature uplift is published but never applied; `heavy-rain-crusting#H-2` - Crust emergence loss never reaches the harvested population; `livestock-heat-load#HL-02` - The heat intake cut never reduces feed demand or consumption; `graze-rest-parasite-load#GRL-01` - Nightly rest does not decay parasite load.
- Fix sketch: one settlement owner per hazard that reads persisted hazard state and applies it once: dome uplift in `weatherForStateRead`, crust survival folded into `populationFactor`, feed need scaled by the heat factor, water debit inside `updateColony`, parasite load decayed per rest day, mite growth suppressed during treatment.
- Acceptance: an armed dome moves local tMax, ET and flowering loss; a 35% crust loss lowers harvested yield; a hot herd draws less feed; a 60-day rest reaches the parasite floor; a peak-season mite treatment ends below its start. Negative: no-event/no-stress days stay byte-identical and overlapping records apply once.
- Priority: P0 - the lens's core promise (environmental stress costs money) is not settled.

### K2. Duplicated authorities compute one environmental quantity differently (High 4, Medium 24, Low 15; 43 findings across 15 audits)
- Root cause: Each environmental quantity (hail swath/severity, drift, heat fertility, trafficability, mud basis, disease factor, bedding age, rain window, heated water, AU basis, dearth severity, lay multiplier) has two or more independent implementations, so tool, observation and Night settlement disagree.
- Modules/files: `engine/weather.ts#hailSwathIntensity` vs `spatial/weather-field.ts#hailSwathForDay`; `engine/apiary-quality.ts` vs `engine/bees.ts` (drift); `engine/livestock-ration.ts#heatFertilityFactor` vs `engine/livestock-breeding.ts#thiConceptionPenalty`; `engine/scheduler` vs `machinery-system.ts` vs `soil.ts` (trafficability); `engine/greenhouse-climate.ts` (three disease numbers); `engine/livestock-husbandry.ts#BEDDING_DRY_DAYS` vs care/view/alert windows.
- Representative findings: `hail-swath#HS-04` - Two independent hail-swath geometry authorities; `mud-trafficability-machine-wear#MT-03` - Multiple authorities and vocabularies; `livestock-heat-load#HL-03` - Three heat-fertility authorities disagree across reproduction paths; `hive-siting-environmental-hazards#HS-05` - Two disagreeing drift models.
- Fix sketch: nominate one exported authority per quantity (with reason/code payload where relevant), delete or thin the duplicates, and have tools, observations and settlement call it; keep compatibility aliases only where saves need them.
- Acceptance: for a fixed seed/day/field the tool, observation and settlement report the same hail intensity, trafficability reason, fertility factor and drift exposure. Negative: non-event days and neutral regimes stay bit-identical; an explicit override still works.
- Priority: P1 - pervasive correctness drift, but each individual discrepancy is bounded.

### K3. Tool and code contracts reject or silently ignore valid calls (High 3, Medium 3, Low 4; 10 findings across 5 audits)
- Root cause: Handlers read arguments the provider schema never declares, tools look up a different key than the documented one, and year-end or partial-path calls fail or no-op after resources are spent.
- Modules/files: `tools/input-schema-fallbacks.ts` (no `replant`); `tools/registry/field-work.ts#plant_field`; `tools/registry/quotes.ts#assess_hive_siting`; `tools/livestock/registry-livestock-bees-actions.ts` (`place`/`reposition`); `tools/registry-work-order-forage.ts` (mow/status `dailyWeather(day + offset)`); `engine/bees.ts` (site kind).
- Representative findings: `heavy-rain-crusting#H-1` - `plant_field` does not expose the `replant` flag; `hive-siting-environmental-hazards#HS-01` - `manage_bees place` does not persist the chosen site; `hay-windrow-weather#H1` - End-of-season forecast overflow crashes orientation reads; `mite-seasonality#F39-05` - `get_bee_treatment_guard` does not exist.
- Fix sketch: declare every handler-read argument in the fallback inventory (or a hand-written schema), validate enumerated values against the engine's kind tables, persist the seam on every placement path, clamp forecast offsets at the year boundary, and add the missing guard read.
- Acceptance: a native caller can send `replant`, `siteKind` and siting kinds; day-365 status succeeds; the guard tool answers pre-flight. Negative: unknown args still `VALIDATION_ERROR` and a non-crusted stand still refuses without `replant`.
- Priority: P1 - the agent cannot perceive or act on the hazard through the advertised contract.

### K4. Missing once-keys let one event settle repeatedly (High 3, Low 2; 5 findings across 4 audits)
- Root cause: Event-driven losses and notices are posted without a per-lot/per-event/per-day once-key, so overlapping records or repeated calls stack the same loss or collide notice ids.
- Modules/files: `engine/events.ts` (dome push 791-873, compound notice 1077-1087); `engine/bin-entry.ts#recordBinEntry`; `tools/registry/labor.ts#resolve_night_emergency` + `engine/livestock-tick.ts` (milk dump); `engine/bees.ts` (hazard notice); `engine/agronomy-field-weather.ts`/`agronomy-charges.ts` (burst once per field-year).
- Representative findings: `heat-dome-extreme#HD-02` - Duplicate dome records stack on consecutive qualifying nights; `irrigation-winterisation#IW-01` - One burst per field-year leaves the field immune after repair; `grain-bin-dust-fire#GBF-06` - Repeated high-risk entries stack the same loss with no cooldown; `hive-siting-environmental-hazards#HS-11` - Hazard notice duplicated 4x/day with one id.
- Fix sketch: key each settlement and notice to the natural event identity (`stableNoticeId`, `bulk-milk-dump:<herd>:<year>:<day>`, `burst:<field>:<event>`) and guard the producer against an already-active record.
- Acceptance: a long heat wave yields one dome record; a second dump day still posts; one burst repair does not suppress the next freeze. Negative: a repeated call in the same event posts nothing extra and a distinct event still posts.
- Priority: P1 - double-charging/double-loss and an invariant throw can abort a run.

### K5. Free or mispriced environmental actions (High 2, Medium 12, Low 5; 19 findings across 9 audits)
- Root cause: Environmental controls are costless or charged on the wrong basis: light programmes are free, greenhouse energy fails open or is double-charged, ventilation has no operating cost, honey storage regrades from caller climate, and irrigation fees post before work or vanish on the direct path.
- Modules/files: `engine/poultry.ts#setLayerLightProgram`; `engine/greenhouse-climate.ts#chargeGreenhouseEnergy`/`advanceProtectedNight`; `engine/livestock-ration.ts#heatIntakeFactor` + husbandry airflow; `tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage`; `tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder`; `water-operations.ts#servicePivot`; `engine/manure-storage.ts#turnCompost`.
- Representative findings: `greenhouse-climate-ipm#G2` - Night energy fails open when cash is short; `layer-photoperiod-egg-output#LPE-01` - Light programme is free; `honey-humidity-storage#F35-01` - Storage tool regrades and revalues honey lots from caller-supplied climate; `irrigation-winterisation#IW-02` - The winterisation fee posts before the work is done and is not once-keyed.
- Fix sketch: charge the real resource at point of use (electricity per hour/head, light hours), never operate a controller unpaid (refuse or accrue a receivable), settle fees at completion with a once-key, and make storage grading read persisted climate only.
- Acceptance: 18 h of light costs more than 12 h; a cash-short greenhouse refuses or accrues; a caller cannot uplift a honey grade; cancelling an order leaves cash unchanged. Negative: zero hours/zero airflow posts nothing and a funded farm's numbers are unchanged.
- Priority: P1 - economically exploitable and corrupts the lens's profit signal.

### K6. Dairy cold chain settles the wrong milk loss (High 1, Medium 6, Low 1; 8 findings across 1 audit)
- Root cause: The tank path has one binary gate, a phase-blind ambient, a cooler that cannot hold target, no way to end a failure event, and two dump paths without a shared once-key; the night emergency values a placeholder unit per herd and wipes real held milk.
- Modules/files: `tools/registry/labor.ts#resolve_night_emergency`; `engine/labour-management.ts#resolveNightEmergency`; `engine/dairy-operations.ts#dumpedMilkLossCents`/`nextTankTempC`/`milkAndBlock`/`tankDumpShare`; `engine/livestock-tick.ts` (ambient `runWx.tMaxC`, dump finalize); `tools/livestock/registry-livestock-sales.ts` (sale gate).
- Representative findings: `heat-milk-cold-chain#MC-10` - The night-emergency cooler path fabricates and multiplies the dump loss; `heat-milk-cold-chain#MC-01` - Partial dump removes no held milk; `heat-milk-cold-chain#MC-06` - The binary milking gate bypasses the graded dump discount; `heat-milk-cold-chain#MC-07` - No action ends an active cooler-failure event.
- Fix sketch: one dump settlement keyed `bulk-milk-dump:<herd>:<year>:<day>` valuing real held units; a phase-aware ambient curve; passive gain clamped to working cooler capacity; the graded share at the milking gate; `service_cooler` resolving the failure event.
- Acceptance: a cooler emergency removes and values exactly the affected herd's held milk once; a 4.1 C tank sells at 98%; servicing stops the failure rise next tick; a 50% dump halves held units irrecoverably. Negative: a cool tank is untouched, a 9 C tank is still refused, and two distinct dump days both post.
- Priority: P1 - a High-severity fabricated loss plus a dead mitigation path.

### K7. Regime-aware weather authority bypassed (High 1, Medium 5, Low 2; 8 findings across 6 audits)
- Root cause: Several environmental reads and settlements call `dailyWeather(seed, day)` directly instead of `weatherForRunDay`/`weatherForStateRead`/`weatherForField`, so the persisted climate regime, weather seed, storm gust and field microclimate are ignored; field humidity is also copied from the regional day.
- Modules/files: `engine/weather.ts#weatherForRunDay`/`#weatherForStateRead`/`#weatherForField`/`#fieldWeather`; callers `engine/forage.ts#beginForageCut`/`#advanceCuring`, `engine/greenhouse-climate.ts#advanceGreenhouseNight`/`#greenhouseDiseaseFactorForDay`/`#greenhouseSettlementDiseaseFactor`, `tools/registry/observe.ts#get_weather_forecast`, `tools/registry/observability.ts#get_storage_status`, `engine/water-operations.ts#waterSystemStatus`, `engine/observe-alerts.ts#environmentalReadinessAlerts`, `tools/registry/manure.ts`.
- Representative findings: `hay-windrow-weather#H2` - Cut moisture, curing and cut window bypass the regime-aware weather authority; `greenhouse-climate-ipm#G10` - Weather reads bypass regime and microclimate; `humidity-leaf-wetness-disease#HL-06` - Free weather forecast and storage aeration read are regime-blind; `livestock-cold-winter-ration#CW-05` - `get_herd_status` water read is regime-blind and falls back to +10 C.
- Fix sketch: thread `{ seed: runConfig.weatherSeed, climate: state.climate, yearIndex, day, climateCatalog }` and the field id into every weather read; make `fieldWeather` recompute humidity after elevation/frost/convective adjustments; replace `?? 10` fallbacks with an unavailable marker.
- Acceptance: under a wet/cold regime the forecast, forage curing, greenhouse disease, tank freeze and manure gate all match `get_observation` for the same day. Negative: neutral-regime outputs stay bit-identical and a field without a profile keeps its centroid.
- Priority: P1 - silently wrong planning signals in every regime year.

### K8. Monotone or latching state never resets (High 1, Medium 4, Low 1; 6 findings across 6 audits)
- Root cause: Accumulators and telemetry are written only when positive or incremented forever (greenhouse degree-hours, infection pressure, honey storage days/moisture, combustion risk, bin atmosphere, crust flags), so old conditions dominate current reads.
- Modules/files: `engine/greenhouse-climate.ts#advanceGreenhouseNight` (`degreeHours`); `engine/agronomy.ts` (infection spread); `engine/crop-zones.ts#withStandTelemetry`; `engine/apiary-quality.ts#advanceHoneyStorage`; `engine/forage.ts#advanceForageNight` (combustion); `engine/bin-entry.ts#performBinEntry` (atmosphere).
- Representative findings: `greenhouse-climate-ipm#G1` - Degree-hour accumulator never resets, saturating heat carry and sticky pressure; `humidity-leaf-wetness-disease#HL-05` - Stand leaf-wetness/infection telemetry latches and never clears; `honey-humidity-storage#F35-03` - Storage days ratchet all year and moisture/purity latch on first tick; `hay-windrow-weather#M3` - Wet-bale combustion risk is frozen at baling and never decays.
- Fix sketch: store rolling/decayed values (or per-night deltas), write telemetry unconditionally including zero/false, reset lot-scoped counters on harvest or condition change, and decay stored-moisture risk with days held.
- Acceptance: three dry days after a wet week drive infection pressure to 0 and clear the alert; summer heat no longer raises winter greenhouse disease; late-season honey grades from current climate. Negative: consecutive wet days reproduce today's values and a dry bin stays at 0.
- Priority: P1 - a High greenhouse defect plus wrong agent decisions from stale reads.

### K9. Calibration, provenance and window gaps (High 2, Medium 5, Low 5; 12 findings across 9 audits)
- Root cause: Provisional constants (dome realized rate, hail background share, winterisation/burst costs, varroa peak day, hazard magnitudes, greenhouse fault window, forage horizon) have no documented basis or disagree with the published calibration.
- Modules/files: `engine/events.ts#heatDomeArmedForYear`/`createEventSystem`; `engine/agronomy.ts#HAIL_BACKGROUND_INTENSITY_SHARE`; `engine/water-rights.ts#WINTERISATION_COST_CENTS`/`#BURST_PIPE_REPAIR_COST_CENTS`; `engine/apiary-quality.ts#VARROA_BROOD_PEAK_DAY`; `catalog/data/crops/alfalfa.json`; `catalog/data/products/livestock.json`.
- Representative findings: `heat-dome-extreme#HD-04` - Realized dome rate is far below the calibrated 1-in-6 and unpublished; `hail-swath#HS-02` - Out-of-swath fields take the 0.3 background share; `irrigation-winterisation#IW-05` - Burst and winterisation costs are flat and uncalibrated; `mite-seasonality#F39-02` - Seasonal peak constant has no documented day basis.
- Fix sketch: publish a calibration table with source notes, derive costs from system size/type, document day bases (run day vs Jan day) and convert, and widen or clamp windows at year boundaries.
- Acceptance: a many-seed reachability check matches the documented dome rate; a field 5 km out has zero hail damage; a 500-acre pivot pays proportionally more; the varroa alert matches the growth path. Negative: default scenarios keep today's numbers where the owner has not re-decided.
- Priority: P2 - real but needs owner/calibration decisions before code changes.

### K10. Agent-facing readouts and alerts omit the actionable signal (Medium 12, Low 19; 31 findings across 17 audits)
- Root cause: Readouts and notices publish a number without the code/reason/enabling tool, drop fields the engine already computes, truncate to the first few notices, or echo expired/stub values; the agent cannot tell which hazard it faces or which action clears it.
- Modules/files: `engine/bees.ts` (siting code, notices); `engine/observe-alerts.ts`; `engine/observe-views.ts`; `tools/registry/foundation.ts`; `tools/registry/observability.ts`; `tools/registry/manure-storage.ts` (alert ids only); `engine/livestock-husbandry.ts#herdDiscipline` (slice 3); `engine/pests.ts#pestObservationAlerts`.
- Representative findings: `livestock-heat-load#HL-07` - The heat-loss notice points at predation control; `greenhouse-climate-ipm#G9` - Status omits the energy rate and mould threshold; `hail-swath#HS-11` - `get_field_microclimate` shows no hail exposure; `mite-seasonality#F39-03` - `predictedThresholdDay` is a permanent stub.
- Fix sketch: derive and publish the hazard code and enabling tool from the same authority the settlement uses, return structured alert objects, sort notices by loss before truncating with a dropped count, and compute stub fields or remove them.
- Acceptance: a heat-only loss names the shelter/microclimate tool; a siting hazard names stock/water/sprayer; a warm tank read includes `service_cooler`; the observation and the tool agree. Negative: healthy/quiet states keep their existing payload keys.
- Priority: P2 - high volume, low risk per fix, and it gates every other decision.

### K11. Profit lenses are static proxies, not paired settled runs (High 1, Medium 4, Low 8; 13 findings across 13 audits)
- Root cause: The registered counterfactual lenses patch lot/stand values or yields instead of arming the environmental mechanism in one arm and comparing a settled season, so they would produce the same delta with the hazard code removed.
- Modules/files: `runner/lifecycle-drivers-environmental.ts#cropLens`/`lotLens`/`fieldLens`/`soilLens` and per-persona registrations; `runner/scenario-library.ts`; `docs/reference/scripted-year-baseline.json`.
- Representative findings: `hail-swath#HS-09` - Hail counterfactual lenses are yield proxies, not swath evidence; `humidity-leaf-wetness-disease#HL-01` - The humidity-leaf-wetness reference lens is a synthetic yield patch; `mud-trafficability-machine-wear#MT-06` - The persona profit lens patches a field with machine keys - the machine-wear half is inert; `hive-siting-environmental-hazards#HS-02` - No 365-day fixed-seed siting profit comparison.
- Fix sketch: add fixed-seed two-arm drivers that establish the same farm, vary only the environmental decision or hazard, run 365 days, and assert signed NAV/cash/grade deltas with both terminal hashes.
- Acceptance: each lens fails when the underlying hazard path is disabled and reports a non-zero delta only when the arms actually differ. Negative: control runs stay bit-identical and existing proxy lane ids keep their values.
- Priority: P2 - evidence gap; no runtime behavior changes.

### K12. Storage and mass accounting holes (Medium 5, Low 4; 9 findings across 3 audits)
- Root cause: Storage paths skip or double-count mass/value: wet-holding is skipped without a limit, spoilage floors to zero, compost credits nitrogen twice, the herd pool floods a new facility, and settled lots/drawdowns are not retired.
- Modules/files: `engine/storage-logistics.ts#advanceWetHoldingClocks`; `engine/forage.ts#advanceForageNight`/`#baleForage`; `engine/manure-storage.ts#applyFinishedCompost`/`#advanceManureStorageNight`; `engine/livestock.ts` (manure pool); `tools/registry/manure.ts#apply_manure`.
- Representative findings: `grain-bin-dust-fire#GBF-07` - Wet-holding spoilage is skipped when the limit is missing; `hay-windrow-weather#M2` - Integer-floored spoilage never fires for ordinary lots; `manure-storage-weather#N7` - Compost nitrogen is credited twice; `manure-storage-weather#N2` - Stored manure cannot be applied after the herd pool empties.
- Fix sketch: stamp a wet-holding limit on any wet storage, carry fractional spoilage, use a zero-N amendment variant for on-farm compost, initialise the herd-pool baseline at registration, and retire settled lots at Night.
- Acceptance: every wet lot accrues holding time; a 1,000 kg barn lot loses spoilage; compost N equals one credit; a herdless store can still be applied. Negative: dry lots and recently registered facilities are unchanged.
- Priority: P2 - bounded accounting errors, no invariant break.

## Cross-cutting root causes
- No single environmental authority - duplicated derivations (K2) also feed the readout gaps (K10), the calibration drift (K9) and the weather bypass (K7).
- Settlement reads a different input than the model computes - K1, K8 and K12 share the "model computes it, loss path ignores it" pattern.
- Missing event identity - K4 and K6 both post losses without a natural once-key, so retries and overlapping records double-settle.
- Readouts are not derived from the settlement authority - K10 repeats in 17 of 19 audits.
- Proxy lenses - K11 masks all of the above by measuring a yield patch instead of the hazard.

## Backlog overlap hints
- Greenhouse climate/energy - likely overlaps CORE_BACKLOG modules: B413 (energy/water rules), B077 (barn temperature/humidity).
- Livestock heat/cold stress - likely overlaps CORE_BACKLOG modules: B053 (dairy heat/cold stress), B041 (feedlot THI), B036 (pasture growth/THI).
- Dairy cold chain - likely overlaps CORE_BACKLOG modules: B334 (bulk-milk dump verb), B932 (cold-chain spoilage), B071 (tank temperature/mastitis).
- Weather and forecasts - likely overlaps CORE_BACKLOG modules: B191 (weather simulation/accuracy), B133 (forecast precision), B591 (per-zone weather/microclimate).
- Hail and microclimate - likely overlaps CORE_BACKLOG modules: B591, B594 (per-zone environmental effects).
- Mud/trafficability - likely overlaps CORE_BACKLOG modules: B761 (trafficability effect on machine work), B760 (storm intensity/soil temperature).
- Irrigation - likely overlaps CORE_BACKLOG modules: B764 (soil-water response), B322 (pivot fuel/reserve).
- Forage - likely overlaps CORE_BACKLOG modules: B257 (forage-cutter machine scope), B133 (baling forecast).
- Apiary/hives - likely overlaps CORE_BACKLOG modules: B060 (bloom/weather/drift), B061 (honey-bee crop yield), B113 (hive health/pollination), B300 (drift/bee hazard), B941 (treatment withdrawal).
- Layer/poultry - likely overlaps CORE_BACKLOG modules: B027 (layer hen), B937 (egg shell quality), B087 (flock production/health).
- Manure storage - likely overlaps CORE_BACKLOG modules: B616 (storm runoff), B704 (digester nutrient/handling).
- Varroa/mites - likely overlaps CORE_BACKLOG modules: B100 (disease-pressure modelling), B941 (treatment withdrawal).

## Context notes
- Every audit is source-verified against the current tree; no runtime probe was run. Findings marked not re-probed: `heat-dome-extreme#HD-04` (mechanism verified, realized rate not measured) and the hive-siting hazard magnitudes (`HS-08`, provisional constants).
- All 19 findings files were present and readable; no audit in this chunk was missing or unreadable.
- Richest audits: humidity-leaf-wetness-disease (209 lines), livestock-cold-winter-ration (194), heat-milk-cold-chain (188), livestock-heat-load (186), heavy-rain-crusting (169).
- Stale claims marked resolved: `heat-milk-cold-chain#MC-05` no longer reproduces (status now reads tank condition/thermostat), and the prompt note that `headWeightedTankTempC` has no live caller is stale. livestock-cold and livestock-heat each carry a verified-correct section (ration helpers, mortality, housing capacity).
- Audit inconsistencies: hive-siting judges severity for agent perceptibility rather than engine correctness; manure-storage calls its top caveat Medium and reports no High; heat-dome HD-04 mixes source-verified mechanism with an unmeasured rate.
- Owner decisions needed: whether siting hazards can kill or block placement (`hive-siting#HS-06`), whether drench should clear pasture load (`graze-rest#GRL-06`), whether weather bills may overdraw cash (`irrigation#IW-08`), and the statutory/calibration readings behind K9.
