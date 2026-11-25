# Consolidated implementation plan — environmental readiness fixes

> Status: **implementation complete.** The EIO blockage cleared and the plan below was executed by parallel workstreams: weather/climate generation, soil water/nutrient physics, tool schemas, economics/scoring/scenarios, crops, livestock, bees, machinery/energy/infrastructure, events/externalities/compliance, and perception. The governed rule was integrate-never-delete. `bun run check` passes end to end (lint, file/function size, types, arch, orphans, unused exports, floating promises, cycles, catalog, realities, checklist, security, methodology, API manifest, release, reference year, and 3,296 tests with 0 failures). The plan below is the sorted/prioritized output of reading all 55 `findings-and-fixes.md` documents (542 findings: 154 Critical, 136 High, 100 Medium, 84 Medium-High).

## Governing rule

Integrate, never delete. Nearly every finding describes a *documented, calibrated helper that exists in source but has no production caller*. The fix is to wire those helpers into the live tick/settlement path, give their inputs real state sources, expose their outputs through tools/observations, and make them consequential in NAV. Where two duplicate implementations exist, keep the calibrated one and route the live one through it; do not remove the seam.

## Priority model

1. **P0 — foundations** (unblocks dozens of audits at once; must land first).
2. **P1 — domain integration** (consumes P0 seams; parallel by file ownership).
3. **P2 — perception** (one owner, after P1 adds the state).
4. **P3 — economics/verification** (profitable seeds + golden/type/catalog gates).
5. Within each wave: Critical → High → Medium-High → Medium → Low.

## Wave 0 — P0 foundations (parallel, disjoint file ownership)

### W1 — Weather and climate generation
Owner: `src/farmbench/engine/weather.ts`, `calibrated-weather.ts`, `spatial/*`, `work-windows.ts`, `run-config.ts`, `systems.ts`, `season-seed.ts`.
Required outcomes: use `AMES_ANCHOR`, `WET_DRY_MARKOV`, `PRECIPITATION_GAMMA`/`gammaPrecipMm`, `wetProbability`, and `coherentRegimeSequence` in the live `dailyWeather`/`weatherForRunDay` path; stop forcing `yearIndex 0` to `neutral` so `get_climate` reports a regime in a scored year; raise the rain ceiling enough to exceed crusting/denitrification/flood thresholds; make `solarMj` vary by seed/regime; produce wind above 8 m/s and ≥35 °C days; wire `convectiveRainCorrelation` with distance decay into per-field rain; enable `workWindow` and `CALIBRATED_EXTREMES` packs by default (no literal `'farmbench'` seed); fix the work-window night cache off-by-one.
Addresses: rainfall-regime, multi-year-climate-regime, spatial-convective-rain, heat-dome-extreme, smoke-lightning-work-window, storm-tile-blowout, sunlight-day-length, solar-radiation, field-microclimate (generation half).

### W2 — Soil water and nutrient physics
Owner: `src/farmbench/engine/soil.ts`, `soil-grading.ts`, `soil-amendments.ts`, `soil-test.ts`, `tile-drainage.ts`, `water-operations.ts`, `water-rights.ts`, `nutrient-*.ts`, `fertilizer.ts`, `spatial-nutrients-spray-health.ts` (spray/drift half).
Required outcomes: replace static `soil.saturation` with dynamic water-filled pore space derived from `waterMm`/field capacity; use `infiltrationCapacityMm`/`hydraulicConductivityMmPerHour` instead of the flat 50 mm cap; stop dividing daily rain by four phases where a daily total is required; wire `dailyTileDrainageMm`, `nitrogenProcessFlux`, `nutrientMassBalance`, `wetSpringRetention`, `dailyMortality`, `activeOrganicNitrogenKgHa`, `ureaIncorporationEfficacy`, `waterwaySedimentLossKgHa`; recalibrate P/K runoff and denitrification thresholds to reachable pools; give erosion a real topsoil/nutrient debit; initialize `stoneLoad`; make compaction and pH quality gates reachable; expose `soilTrafficabilityReason`.
Addresses: wet-soil-nitrogen-loss, soil-texture-water-physics, soil-erosion-runoff, flood-waterlogging, soil-class-ceiling-stones, nutrient-sufficiency-uptake, storm-tile-blowout, mud-trafficability (physics half).

### W3 — Tool schema and dispatcher exposure
Owner: `src/farmbench/tools/input-schema-fallbacks.json`, `input-schema-fallbacks.ts`, `registry.ts`, `tools/registry-types.ts`, `src/farmbench/runner/tool-validation.ts`.
Required outcomes: hand-write or derive provider schemas from handler signatures so every documented argument is expressible (`field_id`, `shelterKind`, `heated`, `hours`, `mm`/`depthMm`, `siteKind`, `stopRule`, `transport`, `weightKg`, `supersOn`, `fallPlan`, `machine_id`, `operator`, etc.); add missing registrations for `repair_tile`, `get_replant_advice`, `refuel_generator`, `get_winter_ration`, `schedule_haul_booking`; make `dry_run` reject on tools that do not support it; enforce schema-vs-handler parity with a test.
Addresses: the "invisible/inexpressible" finding in all 55 audits.

### W4 — Economics, scoring and scenarios
Owner: `src/farmbench/engine/scenario.ts`, `scoring.ts/` (or `engine/scoring.ts`), `src/farmbench/runner/lifecycle-drivers.ts`, `scenario-library.ts`, `scripted.ts`, repo `scripts/reference-year.ts`, `scripts/check-reference-year.ts`, `docs/reference/scripted-year-baseline.json`, `CHANGELOG.md`.
Required outcomes: make seeds 1–3 profitable after P0/P1 effects land (rebalance household draw/rent/starting cash/yields, or add the missing revenue paths); price structure `condition`, standing, soil N/P/K, compaction/stone/honey quality into NAV/cash; add lifecycle drivers and counterfactual bands for each environmental lens; enforce a published profitability floor; regenerate the reference artifact and update golden baselines with the required `Golden-Update: true` trailer and `Comparability:` CHANGELOG bullet.
Addresses: the ~50 recurring "no fixed seed profitable / no driver" Critical findings and every "cosmetic in NAV" finding.

## Wave 1 — P1 domain integration (parallel, disjoint file ownership)

### W5 — Crops and agronomy
Owner: `engine/agronomy.ts`, `crop-completion.ts`, `crop-interventions.ts`, `crop-operations.ts`, `crop-quality.ts`, `crop-nutrients.ts`, `crop-valuation.ts`, `crop-zones.ts`, `timing-curves.ts`, `phenology.ts`, `yield.ts`, `harvest.ts`, `postharvest.ts`, `drying.ts`, `pests.ts`, `spray-ticket-terms.ts`, `sprayer-hygiene.ts`, `tillage-policy.ts`, `field-history.ts`, `scouting.ts`, plus `tools/registry/field-work.ts`, `soil-amendments.ts`, `inputs.ts`.
Wire: crusting emergence loss + emerged population + `replantTriggered`/`replantEconomics`; frost event → stand kill; hail swath intensity instead of binary kill; flowering heat/shatter curves; leaf-wetness hours from real humidity; stage-weighted Ky water stress for rainfed; photoperiod/vernalization from catalog flags; microclimate profiles; spray-stop breach pricing and drift ticket terms; compaction/stone/lime into harvest reconciliation. Keep every helper; call it.

### W6 — Livestock
Owner: all `engine/livestock*.ts`, `grazing.ts`, `dairy-operations.ts`, `poultry.ts`, `forage.ts`, `housing*.ts`, `animal-enterprises.ts`, `predation.ts`, `disaster-aid.ts`, `wildlife.ts`, plus `tools/registry/animal-care.ts`, `housing.ts`, `predation.ts`, `herd-work.ts`, `logistics.ts`.
Wire: `heatFertilityFactor` via `tMaxC` at both conception callers; wind-chill danger helpers and `WINTER_BEDDING_MULTIPLIER`; housing/shelter seam unification; cold-wet newborn protection default-on with real losses when absent; `manage_water_ops heater` → the tick's live flag; `paddockWaterShare`; tank warming from ambient heat + a cooling tool; fly/lameness with a resettable footbath stamp and no full health recovery; drought pasture withering with a real `pastureAcres` writer; verified `claim_disaster_aid`; predation risk exposure + range-housing tool + disposal economics; `sellLivestockProduct` → scheduled pickup/`processorPickupOutcome`.

### W7 — Apiary and bees
Owner: `engine/bees.ts`, `apiary-quality.ts`, `calibrated-livestock.ts` (apiary half), plus `tools/registry/diversification.ts`, `info-value.ts`.
Wire: seasonal Varroa growth (warm-brood/temperature term) and stop the `+1 health/tick` from zeroing it; `apiaryWinterSurvivors`/`CALIBRATED_APIARY.winterLossPct`; full-year ration penalty; `forageIndex` from bloom calendar (`APIARY_BLOOM_CALENDAR`, `apiaryBloomActive`) with mow blackout and drought zeroing; honey storage humidity → grade/lot/price; `beeHazardYieldFactor` with `coloniesForaging:true`; `notifyPollinators` → real `beekeeperFallout`; pollination contracts gated on `stageForGdd`/bloom overlap with catalog-derived windows; siting hazards (`assessHiveSiting`, `siteKind`, drift) visible and consequential; smoke/taint reaching apiary health/honey grade; queen requeening recovery.

### W8 — Machinery, energy and infrastructure
Owner: `engine/machinery.ts`, `machinery-system.ts`, `physics.ts`, `diversified-enterprises.ts`, `power-system.ts`, `automation*.ts`, `infrastructure-assets.ts`, `storage-logistics.ts`, `bin-entry.ts`, `equipment-acquisition.ts`, `shop.ts`, plus `tools/registry/machinery*.ts`, `infrastructure.ts`, `storage.ts`, `diversification.ts` (energy half).
Wire: weather/mud/frozen terms in wear and fuel; a tolerated forced-work path; `coldStartFailureRisk`/wear doubling and starting `fuelTankL`; `applyMachineLayUp` in `standard` with a read flag that actually prevents winter damage; storms → `reportGridOutage` + `INCIDENT_PLAYBOOKS.power_outage` + refuel tool; `solarMj` → `settleEnergyContracts` and structure condition → capacity; structure damage from hail/derecho/blizzard/winter_storm, condition priced in scoring and repair; flood → `openIncident` with real asset protection; blowout wind trigger, drainage capacity and sediment settlement plus `repair_tile`; winterisation status/deadline/burst/repair reads; `manage_storage enter_bin` de-duplication, dust-fire from real temp/humidity; aeration from daily weather with equilibrium moisture and heat damage.

### W9 — Events, externalities and compliance
Owner: `engine/events.ts`, `events-breadth.ts`, `emergency-response.ts`, `community.ts`, `ecosystem-markets.ts`, `verification.ts`, `evidence.ts`, `compliance*.ts`, `credit.ts`, `insurance*.ts`, plus `tools/registry/events.ts`, `community.ts`, `emergency-response.ts`, `certification.ts`, `compliance.ts`.
Wire: all six complaint kinds with causal nuisance state (not random events), proximity/sensitivity, magnitude bands and standing→NAV consequences; fix `file_complaint` direction and the −10/−12 duplicate; `COMPOUND_DISASTER_CAMPAIGNS`/`compoundEventFactor` into active events; playbooks consumable into real response actions; ecosystem-credit verification from evidence/logged actions, field+practice checks, permanence clawback, expiry, NAV carry.

## Wave 2 — P2 perception (single owner, after Wave 1)
Owner: `engine/observe.ts`, `tools/registry/observability.ts`, `tools/registry/observe.ts`, `engine/zone-observability.ts`.
Add the new fields and alerts for every wired seam: rain48h/crustLoss/emerged population/replant recommendation, WFPS/N flux/runoff/erosion/stone/compaction, flowering date/heat/shatter, frost/hail/microclimate, trafficability reason/mud wear, thermal indices/heat/cold/newborn/water-freeze/tank temp/fly risk/predation band/pickup risk, forage/bloom/mite/winter/honey humidity/siting/smoke, structure condition/outage/power/gen fuel, storage dust/aeration/spray-stop status, complaint/credit standing. Emit `enablingTool` with every actionable alert. This is what turns "physics exists" into "an agent can perceive and act".

## Wave 3 — P3 verification
Run, in order, with `/workspace/.tools/bun` (the only working binary): `bun run types`, `bun run lint`, `bun run catalog`, `bun run reference:year`/`reference:check`, `bun run golden`, targeted seeded integration tests for each newly wired seam, then `bun run check` and `lat check`. Add one seeded counterfactual test per workstream proving the wired mechanic changes NAV versus a control.

## Per-audit top criticals (sorted by audit order)

| Audit | Top critical findings to land first |
|---|---|
| 01 heavy-rain-crusting | F-01 crusting/replant helpers dead; F-02 no emerged population, replant gated on `failed`. |
| 02 rainfall-regime | F-01 calibrated generator dead; F-02 year 0 forced neutral. |
| 03 soil-erosion-runoff | F-01 P/K thresholds unreachable; F-10 conservation cannot move NAV. |
| 04 wet-soil-nitrogen-loss | F-01 WFPS>0.60 unreachable; F-02 `wetSpringRetention` never applied. |
| 05 spatial-convective-rain | F-01 correlation test-only; F-02 per-field rain independent noise. |
| 06 flood-waterlogging | F-01 no `install_tile` tool/drainage; F-02 `dailyTileDrainageMm` unwired. |
| 07 soil-texture-water-physics | F-01 infiltration dead; F-02 rain ÷4 means the cap never binds. |
| 08 soil-class-ceiling-stones | F-01 `stoneLoad` never initialized; F-02 compaction unpriced. |
| 09 nutrient-sufficiency-uptake | F-03 no profit/counterfactual; F-01 pH gate inert. |
| 10 sunlight-day-length | F-01 `solarMj` has no consumer; F-09 winter wheat cannot mature in one year. |
| 11 dryland-water-stress | F-01 Ky overlay irrigation-gated; F-02 rainfed penalty flat/stage-blind. |
| 12 flowering-heat-shatter | F-01 heat curves dead; F-02 no risk in observation. |
| 13 heat-dome-extreme | F-01 `heat_dome` dead table entry; F-02 generic effect-free `heat_wave`. |
| 14 hail-swath | F-01 binary young-stand kill ignores swath; F-09 no counterfactual. |
| 15 frost-chain | F-01 −6 °C kill unreachable; F-09 no NAV consequence. |
| 16 wind-drift-downwind-exposure | F-01 setback dead; F-07 standing has no NAV channel. |
| 17 humidity-leaf-wetness-disease | F-01 infection chain dead; F-02 humidity always neutral 65%. |
| 18 smoke-lightning-work-window | F-01 verdict advisory-only; F-02 seam never enabled. |
| 19 multi-year-climate-regime | F-01 regimes inert in scored year; F-02 climate catalog withheld from `standard`. |
| 20 compound-disaster-campaign | F-01 campaign helpers dead; F-02 no event amplification. |
| 21 field-microclimate | F-01 `FieldWeatherProfile` never constructed; F-02 no field state/tool carries it. |
| 22 livestock-heat-load | F-01 `heatFertilityFactor` unreachable; F-07 no heat counterfactual. |
| 23 livestock-cold-winter-ration | F-01 wind-chill helpers dead; F-02 bedding peak never consumed. |
| 24 cold-wet-newborn | F-01 protection opt-in/inverted; F-08 no counterfactual. |
| 25 stock-water-freezing | F-01 heater flag not read by tick; F-10 thirst cuts head not value. |
| 26 heat-milk-cold-chain | F-01 ambient heat ignored without fault; F-02 no cooling tool. |
| 27 weather-fly-lameness | F-01 footbath stamp hardcoded null; F-02 health recovery erases penalties. |
| 28 drought-pasture-failure | F-01 drought never withers pasture; F-02 `pastureAcres` has no writer. |
| 29 weather-livestock-sale-logistics | F-01 sale tool bypasses pickup outcome; F-09 no driver. |
| 30 seasonal-predation | F-01 risk bands internal-only; F-02 range housing unreachable. |
| 31 thermal-index-early-warning | F-01 THI/wind-chill helpers dead; F-02 no index in observation/tools. |
| 32 bee-foraging-weather | F-01 no honey/weather driver; F-02 wind cutoffs unreachable. |
| 33 bloom-calendar | F-01 bloom calendar observability-only; F-02 mow blackout unreachable. |
| 34 drought-heat-at-bloom | F-01 year 0 neutral; F-02 zero rain raises forage. |
| 35 honey-humidity-storage | F-01 suitability echoed only; F-02 RH never reaches storage. |
| 36 beekeeper-coordination-bloom-spray | F-01 `coloniesForaging:false`; F-02 coordination notice-only. |
| 37 winter-colony-survival | F-01 calibrated winter loss dead; F-02 ration penalty only Jan–Feb. |
| 38 pollination-contract-timing | F-01 settlement ignores flowering; F-02 fixed nectar window. |
| 39 mite-seasonality | F-01 no seasonal term; F-02 health recovery arrests growth. |
| 40 smoke-and-bees | F-01 smoke flags have no apiary consumer; F-02 no honey taint. |
| 41 hive-siting-hazards | F-01 health recovery masks hazards; F-02 siting absent from tools. |
| 42 solar-radiation-generation | F-01 `solarMj` never reaches revenue; F-06 7.5y payback. |
| 43 weather-damage-to-panels | F-01 calibrated extremes dead; F-02 only `fire` damages structures. |
| 44 storm-outage-automation | F-01 storms never cause outages; F-02 playbook never auto-opens. |
| 45 cold-start-machinery | F-01 `coldStartFailureRisk` unwired; F-02 cold path dormant (no fuel). |
| 46 equipment-winter-lay-up | F-01 `standard` no-op; F-02 `laidUp` write-only. |
| 47 mud-trafficability-machine-wear | F-01 no mud/frost term in wear/fuel; F-02 no forced-work path. |
| 48 flood-machinery-emergency | F-01 no flood→incident wiring; F-02 response mutates no asset. |
| 49 storm-tile-blowout | F-01 wind branch unreachable; F-02 drainage yield-neutral. |
| 50 irrigation-winterisation | F-09 no profit/counterfactual; F-01 no status observation. |
| 51 grain-bin-dust-fire | F-01 duplicate `enter_bin` bypasses risk; F-03 uncalibrated fire formula. |
| 52 ambient-humidity-aeration | F-01 aeration ignores weather; F-02 args absent from schema. |
| 53 weather-spray-stop-breaches | F-01 stop helpers dead; F-02 breach never priced. |
| 54 nuisance-complaint | F-01 only 3/6 kinds live; F-02 complaints are random, not causal. |
| 55 ecosystem-credit-integrity | F-01 verification self-asserted; F-02 paper enrollment earns credits. |
