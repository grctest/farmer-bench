# OPEN findings inventory — agent-environmental-readiness-v2

Deduplicated, source-verified inventory of still-open findings from all 75 audit folders under `prompt_results/agent-environmental-readiness-v2/` (626 documents: per-folder `README.md`, `findings-and-fixes.md`, one `verification.md`, and all `stage-*.md` files). Cross-cutting context from that directory's top-level `README.md`.

**Counts:** 75 folders; 279 reported open findings (by severity: CRITICAL 3, HIGH 45, MEDIUM-HIGH 6, MEDIUM 131, LOW 94); 24 deduplicated root-cause clusters (ENV-001..ENV-024). Statuses: CONFIRMED-OPEN 20, DOC-ONLY 1, NEEDS-VERIFICATION 1, ALREADY-FIXED 2.

**Exclusions applied:** all "Resolved since the prior audit", "Verified working (not findings)", "Evidence chain / Evidence limits (no fix needed)" and "Not a finding" sections; stage-doc-only IDs were cross-checked and found to be resolved/stale prior-audit references. No source files were edited.

## Recurring root-cause clusters

| Rank | Root cause | Open findings | Source files needing change |
|---|---|---|---|
| 1 | Profit lens is a proxy / no paired counterfactual / no profitable seed | 40 | `src/farmbench/runner/lifecycle-drivers-environmental.ts` |
| 2 | Observation/status omits derived or projected fields | 30 | `src/farmbench/engine/observe-views.ts` |
| 3 | Regime-blind, generator-weather or static-input reads | 20 | `src/farmbench/engine/weather.ts#weatherForRunDay` |
| 4 | Alert/notice payloads drop detail or enabling tools | 18 | `src/farmbench/engine/observe-alerts.ts` |
| 5 | Single-day, one-shot or bounded-window math without accumulation | 18 | `src/farmbench/engine/pests.ts` |
| 6 | Consequences and actions are not priced into NAV or realized readouts | 17 | `src/farmbench/engine/livestock-tick.ts` |
| 7 | Duplicated literals, divergent projections and stale citations | 16 | `src/farmbench/engine/livestock-ration.ts` |
| 8 | Boolean/label/dose proxies replace real geometry | 15 | `src/farmbench/engine/bees.ts` |
| 9 | Unreachable thresholds and zero-probability/harness-only events | 13 | `src/farmbench/engine/events.ts#HEAT_DOME_TRIGGER_TEMP_C:381` |
| 10 | Missing tools, alias-only names and closed-schema args | 13 | `src/farmbench/tools/registry.ts#fallbackInputSchema:256` |

Remainder: Dead helpers, advisory-only seams and stale duplicate files (12); 1-day proxy persona drivers instead of a 365-day season (7); Settlement grade/value authorities disagree (7); Livestock bedding/thermal/ration seam inconsistencies (7); Apiary/quality status tool omits live state fields (7); Caller-supplied inputs override weather-truthful or persisted state (7); Free, non-idempotent or uncapped actions (6); Work-order/scheduler gates are bypassed or stale (6); Solar/photoperiod not wired into live crop development (2); Calendar/id stability and date arithmetic defects (2).

## Inventory (deduplicated by root cause)

### ENV-001 — Profit lens is a proxy / no paired counterfactual / no profitable seed (HIGH)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/runner/lifecycle-drivers-environmental.ts; docs/reference/scripted-year-baseline.json | report symbols: `src/farmbench/runner/lifecycle-drivers-environmental.ts:692-697`, `docs/reference/scripted-year-baseline.json`
- Report fix: add a `fieldLens` arm that holds soil/compaction constant and varies only crusting rain plus replant response, and publish a profitable seed.
- Recommendation: Replace seam-patch lenses with paired, decision-specific 365-day drivers that vary only the environmental lever, publish a profitable fixed seed and a reviewed NAV band.
- Also seen in (39): ambient-humidity-aeration#Medium(No full-season aeration profitability evidence); compound-disaster-campaign#F1; controlled-drainage-retention#Medium(No paired open-outlet counterfactual lens [sou); drought-well-capacity-irrigation-supply#Low(No paired drought counterfactual lens [source-); dryland-water-stress#F2; ecosystem-credit-integrity#Medium(Counterfactual uses a traceability proxy seam ); flood-waterlogging#F3; flowering-heat-shatter#F2; frost-chain#F2; greenhouse-climate-ipm#Medium(No paired climate/IPM counterfactual lens [sou); hail-swath#F2; hay-windrow-weather#Medium(No dedicated forage counterfactual [source-ver); heat-dome-extreme#F3; hive-siting-environmental-hazards#F41-01; hive-water-stress-forage-dearth#Medium(No paired watered counterfactual lens [source-); humidity-leaf-wetness-disease#F1; irrigation-winterisation#F2; layer-photoperiod-egg-output#Medium(No paired lighting counterfactual lens [source); manure-storage-weather#Low(No paired storage/export counterfactual lens [); multi-year-climate-regime#F5; nutrient-sufficiency-uptake#F1; open-air-staged-grain-exposure#Low(No paired covered/promptly-binned counterfactu); postharvest-don-mycotoxin-sample-grade#Low(No paired cool-dry-bin counterfactual lens [so); potato-late-blight-wet-canopy#Medium(No paired counterfactual for this lens [source); produce-holding-grade-decay#Medium(No paired clamp counterfactual lens [source-ve); rainfall-regime#F3; root-crop-frost-cellar-loss#Low(No paired protected-vs-exposed cellar lens [so); silo-heating-warm-wet-grain#Low(No paired aerated counterfactual lens [source-); soil-class-ceiling-stones#F2; soil-erosion-runoff#F1; soil-texture-water-physics#F2; spatial-convective-rain#F3; storm-tile-blowout#F-01; transplant-chill-establishment#Medium(No paired counterfactual lens [source-verified); warm-winter-vernalization#Low(No paired warm-winter counterfactual lens [sou); weather-spray-stop-breaches#Low(Counterfactual prices yield only [source-verif); wet-soil-nitrogen-loss#F2; wet-traffic-compaction#Low(No paired wet-traffic counterfactual lens [sou); wind-drift-downwind-exposure#F2

### ENV-002 — Observation/status omits derived or projected fields (MEDIUM)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/engine/observe-views.ts; src/farmbench/tools/registry/observability.ts
- Report fix: publish `nectarWindow: { bloomActive, cutBlackoutUntilDay: lastForageCutDay + FORAGE_CUT_NECTAR_WINDOW_DAYS, basis }`.
- Recommendation: Publish the named derived fields with enablingTool hints in buildObservation and the status tools, recomputing from persisted state.
- Also seen in (29): ambient-humidity-aeration#Low(24 h fan cap requires multi-call planning [sou); cold-wet-newborn#F4; controlled-drainage-retention#Low(Derived retention fraction is unpublished [sou); drought-well-capacity-irrigation-supply#Medium(get_water_status omits discounted capacity and); field-microclimate#F2; flowering-heat-shatter#F4; frost-chain#F3; graze-rest-parasite-load#Low(Decay floor and days-to-clean unpublished [sou); hay-windrow-weather#Low(Combustion risk opaque in status [source-verif); hive-water-stress-forage-dearth#Medium(Consolidated readout omits waterStressed flag ); humidity-leaf-wetness-disease#F4; irrigation-winterisation#F5; layer-photoperiod-egg-output#Medium(Status omits the clock/age factor [source-veri); livestock-cold-winter-ration#F5; produce-holding-grade-decay#Medium(Consolidated observation has no produce row/pr); rainfall-regime#F2; seasonal-predation#F4; soil-erosion-runoff#F2; smoke-lightning-work-window#F4; soil-texture-water-physics#F1; solar-radiation-generation#F-04; summer-heat-spike#Medium(Spike probability/band unpublished; plain fore); transplant-chill-establishment#Medium(Observation exposes only counts [source-verifi); warm-winter-vernalization#Medium(get_field_status omits accumulated hours and r); warm-winter-vernalization#Medium(buildObservation has no vernalization/shortfal); weather-damage-to-panels#F-05; weather-fly-lameness#F4; weather-spray-stop-breaches#Low(Drift geometry not exposed to the agent [sourc); yard-runoff-ditch-contamination#Medium(No enabling yard-status readout for containmen)

### ENV-003 — Regime-blind, generator-weather or static-input reads (MEDIUM-HIGH)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/engine/weather.ts#weatherForRunDay; src/farmbench/engine/labor-system.ts:1053
- Report fix: Use the same regime-aware weather source in the status path as labor-system.ts:1053, sharing one resolver.
- Recommendation: Thread seed/climate/yearIndex into every read path and share one weather resolver with settlement; replace hardcoded temperatures with persisted values.
- Also seen in (19): controlled-drainage-retention#Medium(Blocked outlet uses a fixed 0.25 derate (no ag); drought-heat-at-bloom#F34-03; drought-heat-at-bloom#F34-05; drought-pasture-failure-livestock#F1; drought-pasture-failure-livestock#F2; drought-well-capacity-irrigation-supply#Medium(Drought never raises pumping energy [source-ve); hive-water-stress-forage-dearth#Medium(Dearth predicate is bloom-calendar-based [sour); humidity-leaf-wetness-disease#F2; manure-storage-weather#Medium(Compost winter-spread gate uses generator weat); mite-seasonality#F39-02; postharvest-don-mycotoxin-sample-grade#Medium(Lot readout hardcodes 20 C and no catalog prof); produce-holding-grade-decay#Low(Static clamp temperature [source-verified]); silo-heating-warm-wet-grain#High(Night predicate hardcodes 25 C [source-verifie); soil-class-ceiling-stones#F1; stock-water-freezing#F1; stock-water-freezing#F4; transplant-chill-establishment#High(transplantWeatherFactor is regime-blind [sourc); wet-traffic-compaction#Medium(Operation-time uplift uses static saturation, ); yard-runoff-ditch-contamination#High(Hardcoded containment neutralises routing at i)

### ENV-004 — Alert/notice payloads drop detail or enabling tools (HIGH)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/engine/observe-alerts.ts; src/farmbench/tools/registry/foundation.ts
- Report fix: Return {id,message,severity,enablingTool} objects in the storage status from observe-alerts.ts.
- Recommendation: Return full {id,message,severity,enablingTool} objects from every alert surface, name only registered tools, and stop slicing away safety notices.
- Also seen in (17): beekeeper-coordination-bloom-spray#F36-04; cold-wet-newborn#F5; drought-pasture-failure-livestock#F3; drought-well-capacity-irrigation-supply#Medium(WELL_CAPACITY_EXCEEDED refusal carries no enab); ecosystem-credit-integrity#Low(Accepted action labels not surfaced on rejecti); greenhouse-climate-ipm#Low(Status understates settlement disease risk and); greenhouse-climate-ipm#Low(Structure prerequisite and fault risk opaque t); heat-milk-cold-chain#F4; livestock-heat-load#F1; root-crop-frost-cellar-loss#Medium(Frost alert names a tool that cannot set clamp); smoke-lightning-work-window#F5; stock-water-freezing#F2; stock-water-freezing#F6; storm-outage-automation#F-05; thermal-index-early-warning#F1; weather-livestock-sale-logistics#F3; worker-heat-safety#Low(Status names only buy_ppe as enabling tool [so)

### ENV-005 — Single-day, one-shot or bounded-window math without accumulation (MEDIUM-HIGH)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/engine/pests.ts; src/farmbench/engine/crop-operations.ts#recoveredEmerged:1690
- Report fix: post per-night losses with a bounded cap, or rename the field and disclose one-shot semantics; publish `lossPosted`/`lastLossDay` in the incident view.
- Recommendation: Replace single-day/cliff logic with bounded consecutive-day integrators and graduated bands; clamp recovery and accrue losses per night.
- Also seen in (17): equipment-winter-lay-up#F-04; flood-machinery-emergency#F-04; flood-machinery-emergency#F-05; heat-milk-cold-chain#F3; heavy-rain-crusting#F2; humidity-leaf-wetness-disease#F3; nuisance-complaint#Low(Fixed 7-day dedup collapses repeat nuisances [); potato-late-blight-wet-canopy#Medium(Single-day pressure saturates early [source-ve); produce-holding-grade-decay#Low(Clamp scoping is narrow [source-verified]); solar-radiation-generation#F-03; storm-outage-automation#F-04; storm-tile-blowout#F-02; storm-tile-blowout#F-03; storm-tile-blowout#F-04; weather-spray-stop-breaches#Medium(No post-spray rain washoff [source-verified]); weather-spray-stop-breaches#Medium(Breach penalty is binary [source-verified]); winter-colony-survival#F37-03

### ENV-006 — Consequences and actions are not priced into NAV or realized readouts (HIGH)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/engine/livestock-tick.ts; src/farmbench/engine/market-system.ts
- Report fix: add `predationLossCents` to the herd observation.
- Recommendation: Price each consequence into the tick/settlement NAV path and publish a realized-loss component with the enabling tool.
- Also seen in (16): drought-pasture-failure-livestock#F4; ecosystem-credit-integrity#Low(Free-text note marker guards NAV [source-verif); graze-rest-parasite-load#Medium(FEC/drench enabling path disconnected from gra); greenhouse-climate-ipm#Medium(Night climate energy silently fails open when ); greenhouse-climate-ipm#Low(Scouting writes a sticky count even when its c); hay-windrow-weather#Low(Over-dry hay not docked at baling [source-veri); mud-trafficability-machine-wear#F-04; nuisance-complaint#Low(Standing price lever is neighbour-gated only [); potato-late-blight-wet-canopy#High(Spray/variety never changes persisted blight p); produce-holding-grade-decay#Low(Grade-discount coverage incomplete [source-ver); seasonal-predation#F3; solar-radiation-generation#F-02; weather-fly-lameness#F1; weather-fly-lameness#F3; wind-drift-downwind-exposure#F4; worker-heat-safety#Low(No heat→owner-capability coupling in the worke)

### ENV-007 — Duplicated literals, divergent projections and stale citations (MEDIUM)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/engine/livestock-ration.ts; src/farmbench/engine/observe-views.ts; src/farmbench/tools/registry/advanced-systems.ts | report symbols: `livestock-husbandry.ts:209-270`, `livestock-tick.ts:732`
- Report fix: compute one factor in `thermalReserveForHerd` and pass it through `herdDiscipline` for gain, yield and mortality.
- Recommendation: Export one canonical constant/helper per concept, call it from all sites, and update doc/prompt citations.
- Also seen in (15): bee-foraging-weather#F2; compound-disaster-campaign#F2; irrigation-winterisation#F3; livestock-cold-winter-ration#F4; livestock-heat-load#F4; multi-year-climate-regime#F4; pollination-contract-timing#F38-03; rainfall-regime#F4; seasonal-predation#F2; solar-radiation-generation#F-05; solar-radiation-generation#F-06; stock-water-freezing#F3; storm-outage-automation#F-03; thermal-index-early-warning#F2; worker-heat-safety#Low(Certified ergonomic mitigation is 0.75, not th)

### ENV-008 — Boolean/label/dose proxies replace real geometry (HIGH)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/engine/bees.ts; src/farmbench/engine/crop-interventions.ts; src/farmbench/engine/spatial/weather-field.ts
- Report fix: derive `driftExposureFactor` from `driftDepositionFactor` for all placements and gate the roll on it.
- Recommendation: Derive every exposure factor from one seeded geometry authority (location, wind, distance, severity) and gate settlement on it.
- Also seen in (14): beekeeper-coordination-bloom-spray#F36-03; beekeeper-coordination-bloom-spray#F36-05; field-microclimate#F1; field-microclimate#F3; hail-swath#F1; hail-swath#F4; hail-swath#F5; hive-siting-environmental-hazards#F41-02; hive-siting-environmental-hazards#F41-03; nuisance-complaint#Low(Odour/noise/trespass target the first neighbou); sunlight-day-length#F4; weather-damage-to-panels#F-02; wind-drift-downwind-exposure#F1; wind-drift-downwind-exposure#F3

### ENV-009 — Unreachable thresholds and zero-probability/harness-only events (CRITICAL)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/engine/events.ts#HEAT_DOME_TRIGGER_TEMP_C:381; src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES:601 | report symbols: `agronomy.ts:1423`, `events.ts:383`, `agronomy.ts:1395`
- Report fix: lower `HEAT_DOME_TRIGGER_TEMP_C` or use the crop-specific `FLOWERING_HEAT_RULES[group].thresholdC` directly at `agronomy.ts:1395`, so a hot flowering day within the seed's range arms the kill.
- Recommendation: Recalibrate thresholds to reachable seeded bands (or ship a seeded extreme scenario) and arm zero-probability events publicly; note agronomy.ts:1395 keeps a Math.max(35,...) floor.
- Also seen in (12): bloom-calendar#F1; cold-start-machinery#F-03; cold-start-machinery#F-05; drought-heat-at-bloom#F34-04; dryland-water-stress#F1; flowering-heat-shatter#F1; frost-chain#F1; grain-bin-dust-fire#Medium(No spontaneous Night dust-fire event [source-v); heat-dome-extreme#F1; heat-dome-extreme#F2; livestock-cold-winter-ration#F3; sunlight-day-length#F2

### ENV-010 — Missing tools, alias-only names and closed-schema args (HIGH)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/tools/registry.ts#fallbackInputSchema:256; src/farmbench/tools/input-schema-fallbacks.ts
- Report fix: add a `winterise` action to `waterOpsToolEntries` delegating to `createWinteriseIrrigationWorkOrder`, or state in the `manage_water_ops` description that `servicePivot` does not winterise.
- Recommendation: Register the named tools and argument keys in canonical entries so exportToolSchemas exposes them, or rename docs to the canonical tool.
- Also seen in (12): ecosystem-credit-integrity#Low(Two easily confused enrollment paths [source-v); flowering-heat-shatter#F3; hay-windrow-weather#Medium(Exposed crop ids narrower than cuttable stands); heat-milk-cold-chain#F1; multi-year-climate-regime#F3; open-air-staged-grain-exposure#High(Cover/vermin multipliers have no staged-lot st); open-air-staged-grain-exposure#High(No staged-lot cover state or covering tool [so); rainfall-regime#F1; soil-class-ceiling-stones#F3; spatial-convective-rain#F2; weather-livestock-sale-logistics#F2; weather-spray-stop-breaches#Medium(No live mid-job pause action [source-verified])

### ENV-011 — Dead helpers, advisory-only seams and stale duplicate files (HIGH)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion:703; src/farmbench/engine/spatial/weather-field.ts#standardCellWeatherFor:205; src/farmbench/engine/soil.ts#accumulateNitrogenProcessFlux:1014 | report symbols: `src/farmbench/engine/water-operations.ts:703`, `emergency-response.ts:138`
- Report fix: wire `applyReplantFieldCompletion` into a `replant_field` work-order alias gated on the failed stand.
- Recommendation: Wire each helper into the live tick/tool path or delete it and the scratch files; keep one authority per symbol.
- Also seen in (11): bee-foraging-weather#F1; bee-foraging-weather#F5; drought-heat-at-bloom#F34-08; equipment-winter-lay-up#F-02; flowering-heat-shatter#F5; multi-year-climate-regime#F1; spatial-convective-rain#F1; stock-water-freezing#F5; sunlight-day-length#F5; wet-soil-nitrogen-loss#F1; winter-colony-survival#F37-02

### ENV-012 — 1-day proxy persona drivers instead of a 365-day season (HIGH)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/runner/lifecycle-drivers-environmental.ts; src/farmbench/engine/machinery-system.ts
- Report fix: add a 365-day `cold_start` driver comparing winter-diesel/laid-up vs summer-diesel/exposed fleets on condition, downtime, repair cash and NAV on seeds 1/2/3.
- Recommendation: Add one 365-day driver per persona that calls the public tools on seeds 1/2/3 and publishes realized cash/NAV; label any remaining seam-proxy row proxy:true.
- Also seen in (6): equipment-winter-lay-up#F-01; flood-machinery-emergency#F-01; mud-trafficability-machine-wear#F-01; solar-radiation-generation#F-01; storm-outage-automation#F-02; weather-damage-to-panels#F-01

### ENV-013 — Settlement grade/value authorities disagree (HIGH)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/tools/markets/markets-tool-sell-spot.ts; src/farmbench/engine/crop-quality.ts
- Report fix: Use one profile-aware index (crop-quality.ts#donAdjustedMycotoxinRisk :1591 with publishedTestWeightBandForCrop :1830) for both the spot price dockage and the reported grade in markets-tool-sell-spot.ts.
- Recommendation: Introduce one authoritative profile-aware grade/index cap consumed by both pricing and reporting before settlement.
- Also seen in (6): drought-heat-at-bloom#F34-07; grain-bin-dust-fire#Low(Status view and settled entry can use differen); heat-milk-cold-chain#F2; potato-late-blight-wet-canopy#Low(Cure grade and timing grade can disagree on on); silo-heating-warm-wet-grain#High(Observation readout uses grain gate for oilsee); transplant-chill-establishment#Low(Population vs bonus conflated [source-verified)

### ENV-014 — Livestock bedding/thermal/ration seam inconsistencies (HIGH)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/engine/livestock-husbandry.ts#BEDDING_DRY_DAYS:666; src/farmbench/tools/registry/foundation.ts | report symbols: `grazing.ts:467-471`, `tools/registry/field-work.ts:1594-1602`, `livestock-tick.ts:886`
- Report fix: source `waterHeated` from the herd/water-ops seams in `get_winter_ration` and default it to false.
- Recommendation: Single-source bedding/thermal windows and factors, scope neonatal losses to the cohort and source heated-water assumptions from state.
- Also seen in (6): cold-wet-newborn#F1; cold-wet-newborn#F2; cold-wet-newborn#F3; livestock-cold-winter-ration#F2; livestock-heat-load#F2; weather-fly-lameness#F2

### ENV-015 — Apiary/quality status tool omits live state fields (MEDIUM)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/engine/apiary-quality.ts; src/farmbench/tools/registry/foundation.ts#apiaryQuality | report symbols: `foundation.ts#apiaryQuality`
- Report fix: add both fields from the same `ApiaryState` fields used by observation.
- Recommendation: Make every quality/status reader derive fields from the same engine helpers used by buildObservation (one authority).
- Also seen in (6): drought-heat-at-bloom#F34-06; honey-humidity-storage#F35-04; mite-seasonality#F39-03; pollination-contract-timing#F38-04; smoke-and-bees#F40-02; winter-colony-survival#F37-04

### ENV-016 — Caller-supplied inputs override weather-truthful or persisted state (MEDIUM)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/engine/storage-logistics.ts; src/farmbench/engine/agronomy.ts#pollinationForageWeather:249
- Report fix: Resolve air conditions inside aerateGrainLot from weather.ts#dailyWeather/relativeHumidityForDay for the current day and list any caller air fields under ignoredArgs.
- Recommendation: Resolve conditions from weather/persisted state inside the engine, list caller overrides under ignoredArgs, and thread requested lot ids through selection.
- Also seen in (6): equipment-winter-lay-up#F-03; flood-waterlogging#F1; grain-bin-dust-fire#Low(Caller-controlled crusting flag suppresses a d); honey-humidity-storage#F35-02; irrigation-winterisation#F4; weather-damage-to-panels#F-03

### ENV-017 — Free, non-idempotent or uncapped actions (HIGH)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/tools/livestock/registry-livestock-bees-actions.ts; src/farmbench/engine/labor-system.ts:779
- Report fix: Charge colonyWaterHaulCostCents through the shared cash path and require a unique action id (idempotency key) per colony/day in tools/livestock/registry-livestock-bees-actions.ts.
- Recommendation: Post a bounded cost and idempotency key for each action through the shared cash path and disclose the charge in the result.
- Also seen in (5): ambient-humidity-aeration#Low(Drying is free without a persisted dryer [sour); hail-swath#F3; layer-photoperiod-egg-output#Medium(Lighting is free [source-verified]); mud-trafficability-machine-wear#F-05; pollination-contract-timing#F38-02

### ENV-018 — Work-order/scheduler gates are bypassed or stale (HIGH)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/tools/registry-work-orders.ts; src/farmbench/engine/scheduler.ts#workWindowGateForOrder | report symbols: `tools/registry-work-orders.ts:449-457`, `engine/work-windows.ts:238`, `info-advice.ts:109`, `scheduler.ts:1358,1426`
- Report fix: map crew/outdoor operations to `workWindowGateForOrder(state, order, ...)` at creation, keeping `trafficOverride` scoped to trafficability.
- Recommendation: Route every field/outdoor order through one trafficability/work-window gate at activation and consume resumeAfter in the resume driver.
- Also seen in (5): equipment-winter-lay-up#F-05; mud-trafficability-machine-wear#F-02; mud-trafficability-machine-wear#F-03; smoke-lightning-work-window#F2; smoke-lightning-work-window#F3

### ENV-019 — Solar/photoperiod not wired into live crop development (CRITICAL)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/engine/phenology.ts#advanceStandDayWithClimate:1061; src/farmbench/engine/agronomy.ts:770-798 | report symbols: `phenology.ts:1061`, `:1121`, `agronomy.ts:770-798`
- Report fix: call `advanceStandDayWithClimate` (or pass solar into `effectiveGddForDay`) from `agronomy.ts`, with an isolated weather RNG stream and a catalog-declared sensitivity.
- Recommendation: Call the climate-aware stand-advance (or pass solar into effectiveGddForDay) from agronomy and source allowCeiling/response class from the catalog.
- Also seen in (1): sunlight-day-length#F3

### ENV-020 — Calendar/id stability and date arithmetic defects (LOW)
- Status: CONFIRMED-OPEN
- Source: src/farmbench/engine/weather.ts; src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol:182
- Report fix: share a real-month-length `monthDayToOrdinal` helper from `core/calendar.ts` in both sites.
- Recommendation: Share a real-calendar ordinal helper, compute absolute ordinals across year boundaries and use stable field-year ids.
- Also seen in (1): ecosystem-credit-integrity#Low(Verification contract-year base can diverge fr)

### ENV-021 — Prompt/doc-only drift, terminology and provisional wording (MEDIUM)
- Status: DOC-ONLY / CONFIRMED-OPEN
- Source: lat.md/; docs/reference/; src/farmbench/engine/agronomy.ts#floweringHeatYieldFactor
- Report fix: Update the citation to agronomy.ts#floweringHeatYieldFactor (and its :1411 caller) in the doc/index; no code change is required.
- Recommendation: Update doc/prompt citations and wording to current symbols and constants; no runtime source change required.
- Also seen in (12): bee-foraging-weather#F3; bee-foraging-weather#F4; field-microclimate#F4; grain-bin-dust-fire#Medium(Mycotoxin onset documentation/calibration mism); hay-windrow-weather#Low(cover_mix cut moisture band is provisional [so); heat-milk-cold-chain#F5; honey-humidity-storage#F35-03; layer-photoperiod-egg-output#Low(Stale posting-authority citation [source-verif); smoke-and-bees#F40-03; smoke-and-bees#F40-04; thermal-index-early-warning#F4; weather-damage-to-panels#F-04

### ENV-022 — climateRegimeSequence reported with no production caller (HIGH)
- Status: ALREADY-FIXED
- Source: src/farmbench/engine/weather.ts#advanceClimateState:1102 | report symbols: `weather.ts:894-914`
- Report fix: call `climateRegimeSequence` from `advanceClimateState` or extract a shared `suppressWhiplash(regime, history)` helper used by both.
- Recommendation: No change needed; keep the live call and drop the stale report claim.
- Also seen in (0): 

### ENV-023 — Paddock parasite load reported as having no priced consequence (HIGH)
- Status: ALREADY-FIXED
- Source: src/farmbench/engine/livestock-husbandry.ts#parasiteLoadForHerd:952; src/farmbench/engine/livestock-tick.ts:734
- Report fix: Add parasiteLoadForHerd(state, herd) in livestock-husbandry.ts reading the assigned paddock's persisted parasiteLoad, consume it next to heatIntakeFactor in livestock-tick.ts/detail tick, and publish paddockParasiteLoad plus the drench enabling tool in observe-alerts.ts.
- Recommendation: No core change needed; only observation/alert publication may remain.
- Also seen in (0): 

### ENV-024 — poultryNextActions reported as absent (MEDIUM)
- Status: NEEDS-VERIFICATION
- Source: src/farmbench/engine/poultry.ts#poultryNextActions:757; src/farmbench/engine/observe.ts#buildObservation
- Report fix: make `foundation.ts` call the `observe-views.ts` helpers (or one shared projection module).
- Recommendation: Confirm whether buildObservation publishes it; if not, wire it into observation and VALIDATION_ERROR responses.
- Also seen in (0): 
