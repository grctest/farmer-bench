# FarmBench environmental-readiness audits — v2 index

This directory holds **55 independent, original agentic-readiness audits**, one per prompt in [`environmental-prompts/`](../environmental-prompts/). Each asks whether **one narrow environmental phenomenon** — rain, sun, heat, frost, hail, wind, drought, soil, weather-driven livestock/bee/energy/equipment effects, or an environmental externality — reaches **state, settlement, and an agent's decisions** across a full 365-day season through FarmBench's public tool surface.

Each audit folder contains a `README.md`, one `stage-N-*.md` per loop stage from its prompt, and a severity-ranked `findings-and-fixes.md` with exact file/symbol-level fixes and a "Resolved since the prior audit" section.

## Method and constraints

- Read every prompt in full, then grounded design intent in the non-test `lat.md/` docs and root `README.md`; traced each stage for **exposed** (tool registered + schema expressible), **reachable** (dispatcher/work-order path), and **functional** (real state mutation + settlement) mechanics; verified against **current** `src/**` call graphs, not just docs.
- The earlier [`agent-environmental-readiness/`](../agent-environmental-readiness/) folder and its [`IMPLEMENTATION-PLAN.md`](../agent-environmental-readiness/IMPLEMENTATION-PLAN.md) were used only as a cross-check. Every finding here was re-derived from current source; gaps the implementation wave closed are reported as resolved, not as open findings.
- **Analysis only.** No source, `lat.md/`, golden, or reference artifacts were changed; no live model provider was invoked. Runtime probes were repeatedly blocked by environment-injected `EIO` faults on `src/**`/`lat.md/**`, so findings are source-verified with `path:line` citations plus the committed `docs/reference/scripted-year-baseline.json`. Profits below use that artifact (seed 1 ≈ −470,673¢; seeds 2–3 profitable).

## Verdict at a glance

> Compared with the prior audit (0 fully ready, 5 partially ready, 50 not ready), the implementation wave closed most *dead-code* gaps. The residual failures now cluster on **unreachable thresholds, missing perception/schema exposure, NAV consequences, and absent per-lens counterfactual/profit evidence**. **2 fully ready · 52 partially ready · 1 not ready.**

### Rain, water, soil and nutrients

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 01 | [heavy-rain-crusting-farmer](heavy-rain-crusting-farmer/) | Partially ready | Crust/replant live, but one capped 35% emergence loss cannot fire the population replant trigger at full seeding rate. |
| 02 | [rainfall-regime-farmer](rainfall-regime-farmer/) | Partially ready | Markov/Gamma rain + year-0 regime live; anchor-gap readout compares one day's rain to a cumulative seasonal expectation. |
| 03 | [soil-erosion-runoff-farmer](soil-erosion-runoff-farmer/) | Partially ready | Erosion/runoff/complaints/NAV real; read tools hardcode `slopePct: 0` and alerts name nonexistent `get_soil_report`. |
| 04 | [wet-soil-nitrogen-loss-farmer](wet-soil-nitrogen-loss-farmer/) | Partially ready | N fluxes live on dynamic WFPS; tile drainage never enters the soil update, wet-spring retention advisory-only, mass-balance helpers uncalled. |
| 05 | [spatial-convective-rain-farmer](spatial-convective-rain-farmer/) | Partially ready | Distance-decayed field rain live; no tool can set field locations, so diversification is not an agent decision. |
| 06 | [flood-waterlogging-farmer](flood-waterlogging-farmer/) | Partially ready | Floods never trigger on seeds 1–3, `flood_response` shock multiplier discarded; tile water-removal helper dead. |
| 07 | [soil-texture-water-physics-farmer](soil-texture-water-physics-farmer/) | Partially ready | `infiltrationCapacityMm`/`hydraulicConductivityMmPerHour` uncalled; live flux uses flat 50 mm cap with rain ÷4. |
| 08 | [soil-class-ceiling-stones-farmer](soil-class-ceiling-stones-farmer/) | Partially ready | Class ceiling + stone dockage work; wet-compaction uses static saturation and stale-lime yield factor uncalled/unreachable. |
| 09 | [nutrient-sufficiency-uptake-farmer](nutrient-sufficiency-uptake-farmer/) | Partially ready | Physiology chain fully wired; live sufficiency not observable (`get_nutrient_status` returns static strings). |

### Sun, heat and drought

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 10 | [sunlight-day-length-farmer](sunlight-day-length-farmer/) | Partially ready | GDD/settlement live; solar never reaches crop development, photoperiod/vernalization are one-crop proxies with no gate/exposure, winter wheat cannot mature in-year. |
| 11 | [dryland-water-stress-farmer](dryland-water-stress-farmer/) | Partially ready | Ky overlay ungated and stage-keyed with alerts; ET demand generic, sizing ignores soil moisture, no dryland profit proof. |
| 12 | [flowering-heat-shatter-farmer](flowering-heat-shatter-farmer/) | Partially ready | Heat/shatter curves settle bushels; anthesis cannot be seen or steered ahead, extreme heat rare, no counterfactual. |
| 13 | [heat-dome-extreme-farmer](heat-dome-extreme-farmer/) | Partially ready | Dome catalogued/armed/triggered with outlook; impact band and compounding don't reach crops, trigger rarely reachable, shipped driver doesn't raise incidence. |

### Extremes, frost, hail, wind and disease

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 14 | [hail-swath-farmer](hail-swath-farmer/) | Partially ready | `Math.max(..., hailRegionalIntensity)` floor makes hail uniform; swath placement cannot change damage or NAV. |
| 15 | [frost-chain-farmer](frost-chain-farmer/) | Partially ready | Arming takes no forecast/target night and is priced from the wrong night; harvest-grade gate ignores protection. |
| 16 | [wind-drift-downwind-exposure-farmer](wind-drift-downwind-exposure-farmer/) | Partially ready | No hard wind/distance hold-or-proceed gate; wind direction unobservable (`get_drift_risk` defaults to 225°). |
| 17 | [humidity-leaf-wetness-disease-farmer](humidity-leaf-wetness-disease-farmer/) | Partially ready | Chain live to harvest; greenhouse humidity mode-driven (not weather-coupled/controllable), advisories use `1-quality`, no wetness counterfactual. |
| 18 | [smoke-lightning-work-window-farmer](smoke-lightning-work-window-farmer/) | Partially ready | Spray/harvest gating works; `outdoor` verdict ungated and resume conditions cannot hold until the window reopens. |

### Multi-year and field-local effects

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 19 | [multi-year-climate-regime-farmer](multi-year-climate-regime-farmer/) | Partially ready | Regimes live/catalog-backed/whiplash-suppressed; `cool` unreachable (p=0), no outlook/control tool, `growingSeasonShiftDays` inert, no climate NAV proof. |
| 20 | [compound-disaster-campaign-farmer](compound-disaster-campaign-farmer/) | Partially ready | Campaigns/compounding/playbooks wired; wind→hail→flood→replant campaign undefined and not agent-armable, playbooks cost-only, amplification clamps at magnitude 1. |
| 21 | [field-microclimate-farmer](field-microclimate-farmer/) | **Not ready** | Seam fully wired but no field ever receives a profile; hail `Math.max` floor negates shelter multiplier; drydown uses regional weather → no field differential. |

### Livestock and the environment

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 22 | [livestock-heat-load-farmer](livestock-heat-load-farmer/) | Partially ready | Heat bands/intake/shelter/conception live and reachable; no heat-specific alert or profit counterfactual. |
| 23 | [livestock-cold-winter-ration-farmer](livestock-cold-winter-ration-farmer/) | Partially ready | Cold uplifts/1.5× bedding/wind-chill/housing wired; ruminant bedding shortfall consequence-free and poor silage never reaches the live tick. |
| 24 | [cold-wet-newborn-farmer](cold-wet-newborn-farmer/) | Partially ready | Losses unavoidable, cohort-scaled with real creep/brooder checks; bedding-dry windows disagree (2d vs 7d) and brooder is a static thermostat. |
| 25 | [stock-water-freezing-farmer](stock-water-freezing-farmer/) | Partially ready | Heaters genuinely mutate tick flags and rotation freezes reachable; freeze warnings reactive and head loss NAV-blind. |
| 26 | [heat-milk-cold-chain-farmer](heat-milk-cold-chain-farmer/) | Partially ready | Ambient heat warms tank via working cooler; graded dumps/spoilage reach cash; no tool raises cooler capacity and alert names wrong tool. |
| 27 | [weather-fly-lameness-farmer](weather-fly-lameness-farmer/) | Partially ready | Fly/lameness/shear mechanics now settle; pressure absent from `buildObservation`. |
| 28 | [drought-pasture-failure-livestock-farmer](drought-pasture-failure-livestock-farmer/) | Partially ready | 1.5× demand/withering wired; water top-ups free and mortality not priced into NAV, so the edge has little bite. |
| 29 | [weather-livestock-sale-logistics-farmer](weather-livestock-sale-logistics-farmer/) | Partially ready | `processorPickupRisk` is a backward miss count, not forecast risk; heat-forced miss (≥38 °C) unreachable on seed 1 (max 32.8 °C). |
| 30 | [seasonal-predation-farmer](seasonal-predation-farmer/) | Partially ready | `buy_livestock` reads `housing` but the closed provider schema omits it, so the fox-raid range branch is unreachable. |
| 31 | [thermal-index-early-warning-farmer](thermal-index-early-warning-farmer/) | Partially ready | THI delivered but has no tick caller: 34 of 37 seed-1 heat warnings predict no loss (live heat uses humidity-blind `tMax≥32`). |

### Bees and the environment

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 32 | [bee-foraging-weather-farmer](bee-foraging-weather-farmer/) | Partially ready | Weather→honey→cash live; no profitable fixed-seed apiary year and the 38 °C cutoff is envelope-edge. |
| 33 | [bloom-calendar-farmer](bloom-calendar-farmer/) | Partially ready | Bloom windows/mow blackout reach honey; calendar gates only seam-linked hives and no profitable year is shown. |
| 34 | [drought-heat-at-bloom-farmer](drought-heat-at-bloom-farmer/) | Partially ready | Drought desiccation live; anthesis heat ≥35 °C unreachable in normal weather and no profitable hedge. |
| 35 | [honey-humidity-storage-farmer](honey-humidity-storage-farmer/) | Partially ready (closest) | RH→storage→grade→cash wired; storage days counted per tick (4×), crystallization caller-supplied, no profitable year. |
| 36 | [beekeeper-coordination-bloom-spray-farmer](beekeeper-coordination-bloom-spray-farmer/) | Partially ready | Coordination functional; settlement docks 25% fee assuming a spray even when none occurred. |
| 37 | [winter-colony-survival-farmer](winter-colony-survival-farmer/) | Partially ready | Feed deficit zeroed before the day-365 winter-loss draw, so feeding cannot change survivors; no apiary strategy driver. |
| 38 | [pollination-contract-timing-farmer](pollination-contract-timing-farmer/) | Partially ready | Offers on/after day 60 tagged to next year while projecting current bloom, so mid-season rentals cannot pay in-year. |
| 39 | [mite-seasonality-farmer](mite-seasonality-farmer/) | Partially ready | Seasonal curve live but untreated seed-1 hive peaks ~0.41 mites, never reaching the 0.5 damage gate; colony weakening inert. |
| 40 | [smoke-and-bees-farmer](smoke-and-bees-farmer/) | Partially ready | Taint exogenous, cumulative and irreversible with no avoidance/clearance lever; no `wildfire_smoke` event exists. |
| 41 | [hive-siting-environmental-hazards-farmer](hive-siting-environmental-hazards-farmer/) | Partially ready | `assessHiveSiting`/`driftDepositionFactor` engine-only; hazards visible only after placement, so pre-commitment scoring is impossible. |

### Solar, energy, equipment and infrastructure

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 42 | [solar-radiation-generation-farmer](solar-radiation-generation-farmer/) | Partially ready | Settlement uses a derived seed because `runConfig.weatherSeed` is never published — revenue identical (121,776¢) on seeds 1/2/3 despite differing radiation. |
| 43 | [weather-damage-to-panels-farmer](weather-damage-to-panels-farmer/) | Partially ready | derecho/blizzard campaign-only (catalog p=0, no public arming tool); hail swath neutralized by a regional floor. |
| 44 | [storm-outage-automation-farmer](storm-outage-automation-farmer/) | Partially ready | Outage/fuel/automation-skip live; derecho/blizzard outage steps harness-only and no continuity NAV bucket rewards uptime. |
| 45 | [cold-start-machinery-farmer](cold-start-machinery-farmer/) | Partially ready | 0.25 risk/freeze detection/2× wear wired, but hazard only rolls on active fieldwork that frozen soil blocks; no fixed-seed driver. |
| 46 | [equipment-winter-lay-up-farmer](equipment-winter-lay-up-farmer/) | Partially ready | Real tool + enforced cold-soak protection, but no profit counterfactual and deadline is calendar-based vs temperature enforcement. |
| 47 | [mud-trafficability-machine-wear-farmer](mud-trafficability-machine-wear-farmer/) | Partially ready | Wear/fuel and forced-override wired and consequential; no patient-vs-forced counterfactual scores the skill. |
| 48 | [flood-machinery-emergency-farmer](flood-machinery-emergency-farmer/) | Partially ready | Flood auto-opens incidents and damages assets, but is catalog-rolled not weather-driven; calibrated magnitude tables dead. |
| 49 | [storm-tile-blowout-farmer](storm-tile-blowout-farmer/) | Partially ready | Blowout/repair live; `drainedWaterloggingFactor`'s 0.85 WFPS threshold unreachable, so drainage never reaches yield. |
| 50 | [irrigation-winterisation-farmer](irrigation-winterisation-farmer/) | Partially ready | Deadline/close-out/settlement work; `applyBurstToField` has no caller, so the physical gate and `repair_burst_pipe` are dead. |
| 51 | [grain-bin-dust-fire-farmer](grain-bin-dust-fire-farmer/) | Partially ready | Entry/safety/settlement live; both sale paths regrade `smoke_damaged` to `sample` (0.15 vs 0.35 dock). |
| 52 | [ambient-humidity-aeration-farmer](ambient-humidity-aeration-farmer/) | Partially ready | Aeration/heat settle mechanically; no aeration-specific profit signal and dryer fuel advisory-only. |
| 53 | [weather-spray-stop-breaches-farmer](weather-spray-stop-breaches-farmer/) | Partially ready | Breach pricing/drift real; no automatic mid-job stop and rainfast is a synthetic flag. |

### Environmental externalities

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 54 | [nuisance-complaint-farmer](nuisance-complaint-farmer/) | **Fully ready** | All six kinds causal and standing reaches NAV/trade prices; only narrow price/access scope remains (3 Medium, 2 Low). |
| 55 | [ecosystem-credit-integrity-farmer](ecosystem-credit-integrity-farmer/) | **Fully ready** | Live evidence-gated verification, settlement, clawback and NAV work; published driver still bypasses the gate (2 Medium, 2 Low). |

## Cross-cutting themes

1. **Dead or unreachable seams persist after the implementation wave.** Many helpers are now called but their *inputs* are still inert: `applyBurstToField`, `tileDrainageForSoilWater`, `infiltrationCapacityMm`/`hydraulicConductivityMmPerHour`, `coherentRegimeSequence`, nitrogen mass-balance helpers, `drainedWaterloggingFactor` (0.85 WFPS), `agronomy.ts.new` duplicate, and several advisory-only pressure helpers.
2. **Weather thresholds remain unreachable on shipped seeds.** Probe maxima (seed 1 max ≈32.8 °C; WFPS ≈0.35) put ≥35/38 °C heat kills, −6 °C frost, 0.85 waterlogging, 0.5 mite damage, and regional hail floors out of reach in a normal year; several events are catalogued at probability zero or are harness-only (`derecho`, `blizzard`, `wildfire_smoke`, `heat_dome`).
3. **Perception/schema gaps.** Weather-driven state is missing from `buildObservation` or the generated tool schemas (wind direction, housing, `targetHumidityPct`, disease pressure, live nutrient sufficiency, `eventId`), and some alerts name nonexistent tools (`get_soil_report`, `get_planting_thermal_advice`, `get_field_status` in apiary alerts).
4. **Consequence without a decision proof.** NAV still uses fixed bases (`herd.valueCents`, structure condition, some quality factors), and no per-lens counterfactual/driver exists for most lenses. `ENVIRONMENTAL_LENSES` covers only a handful of quality lenses; published drivers sometimes bypass the very gate they claim to test.
5. **No all-seed profitability floor.** Seed 1 of the committed reference year is unprofitable (−470,673¢) while seeds 2–3 are profitable; profits are bidirectionally checked but no driver proves these narrow environmental edges beat a control on a fixed seed.
6. **Runtime limitation.** Injected `EIO` faults on `src/**` and `lat.md/**` blocked most inline dispatcher probes and `lat check`; all findings are source-verified with exact citations and committed-baseline evidence. No live model provider was used, and no code or `lat.md/` files were modified.

## Recommended global fix order

1. Restore **real state sources and live callers** for the inert helpers in theme 1 (individual `findings-and-fixes.md` files give file/symbol fixes).
2. Recalibrate or arm the **unreachable thresholds/events** in theme 2 so the wired mechanics can actually fire in a scored year.
3. Close **perception/schema parity** gaps in theme 3 so an agent can perceive and act before settlement.
4. Price the remaining cosmetic effects into cash/NAV and add **one paired counterfactual per lens** with an all-seed profitability floor (themes 4–5).
5. Re-run the seeded integration probes and `lat check` once `EIO` faults clear to confirm each wired seam end-to-end.
