# FarmBench environmental-effect prompts

Each file in this folder is a standalone audit prompt for whether **one narrow environmental phenomenon** works end-to-end through FarmBench's public tool surface over a full 365-day season. Unlike the 55 production-enterprise prompts in [`../README.md`](../README.md), which ask whether a farming strategy is implemented, these ask whether the **world's natural forces** — rain, sun, heat, frost, hail, wind, drought, soil, and weather-driven effects on livestock, bees, energy and equipment — actually reach state, settlement and the agent's decisions.

Every prompt follows the same six-section structure as the production prompts: read the design docs, adopt the persona, trace the end-to-end loop, verify intent against the codebase, observe scope guardrails, and produce a `prompt_results/agent-environmental-readiness-v2/<scenario>/` audit with a severity-ranked `findings-and-fixes.md`. Several prompts target mechanics that are documented but advisory-only or unwired; finding and documenting that gap is the point of the audit, not a failure of the prompt.

## Rain, water, soil and nutrients

| Prompt | Environmental lens | Primary systems under test |
|---|---|---|
| [01-heavy-rain-crusting-farmer.md](01-heavy-rain-crusting-farmer.md) | Post-plant crusting and replant | Emergence loss, stand factors, population triggers |
| [02-rainfall-regime-farmer.md](02-rainfall-regime-farmer.md) | Calibrated precipitation structure | Ames anchor, wet/dry Markov, Gamma bands, whiplash |
| [03-soil-erosion-runoff-farmer.md](03-soil-erosion-runoff-farmer.md) | Erosion and P/K runoff | Soil loss, sediment, fertility debit, neighbour complaints |
| [04-wet-soil-nitrogen-loss-farmer.md](04-wet-soil-nitrogen-loss-farmer.md) | Mineralization, denitrification, leaching | Daily N flux, drainage, nutrient mass balance |
| [05-spatial-convective-rain-farmer.md](05-spatial-convective-rain-farmer.md) | Correlated convective storms | Distance-decay correlation, per-cell weather, diversification |
| [06-flood-waterlogging-farmer.md](06-flood-waterlogging-farmer.md) | Ponding and drowned fields | Tile relief, trafficability, flood playbook, replant |
| [07-soil-texture-water-physics-farmer.md](07-soil-texture-water-physics-farmer.md) | Texture-driven water physics | Field capacity, wilting point, infiltration, conductivity |
| [08-soil-class-ceiling-stones-farmer.md](08-soil-class-ceiling-stones-farmer.md) | Inherent soil quality ceiling | Class yield multipliers, compaction, stones, stale lime |
| [09-nutrient-sufficiency-uptake-farmer.md](09-nutrient-sufficiency-uptake-farmer.md) | Nutrient and pH effects on growth | Sufficiency, beta uptake, pH quality, harvest export |

## Sun, heat and drought

| Prompt | Environmental lens | Primary systems under test |
|---|---|---|
| [10-sunlight-day-length-farmer.md](10-sunlight-day-length-farmer.md) | Solar radiation and day length | GDD, photoperiod, vernalization, solar anchor |
| [11-dryland-water-stress-farmer.md](11-dryland-water-stress-farmer.md) | Rainfed ET deficit | Ky water-yield response, water stress, no-irrigation scope |
| [12-flowering-heat-shatter-farmer.md](12-flowering-heat-shatter-farmer.md) | Heat at flowering, late shatter | Flowering heat factors, anthesis kill, shatter loss |
| [13-heat-dome-extreme-farmer.md](13-heat-dome-extreme-farmer.md) | Named heat-dome extreme | Calibrated extremes, trigger bands, event magnitudes |

## Extremes, frost, hail, wind and disease

| Prompt | Environmental lens | Primary systems under test |
|---|---|---|
| [14-hail-swath-farmer.md](14-hail-swath-farmer.md) | Spatially patchy hail | Swath geometry, per-field multipliers, yield damage |
| [15-frost-chain-farmer.md](15-frost-chain-farmer.md) | Full frost effect chain | Stand kill, harvest gate, arming, protection cap |
| [16-wind-drift-downwind-exposure-farmer.md](16-wind-drift-downwind-exposure-farmer.md) | Wind-driven deposition | Setbacks, deposition factor, complaint risk |
| [17-humidity-leaf-wetness-disease-farmer.md](17-humidity-leaf-wetness-disease-farmer.md) | Humidity to infection | Leaf-wetness hours, disease pressure, greenhouse factor |
| [18-smoke-lightning-work-window-farmer.md](18-smoke-lightning-work-window-farmer.md) | Smoke and lightning day flags | Work-window flags, assessment, alerts, restart delay |

## Multi-year and field-local effects

| Prompt | Environmental lens | Primary systems under test |
|---|---|---|
| [19-multi-year-climate-regime-farmer.md](19-multi-year-climate-regime-farmer.md) | Multi-year climate spells | Regime sequences, whiplash suppression, `get_climate` |
| [20-compound-disaster-campaign-farmer.md](20-compound-disaster-campaign-farmer.md) | Stacked multi-hazard campaigns | Campaign scheduling, active disasters, event amplification |
| [21-field-microclimate-farmer.md](21-field-microclimate-farmer.md) | Field-local weather variation | Frost pockets, elevation, hail risk, drydown rate |

## Livestock and the environment

| Prompt | Environmental lens | Primary systems under test |
|---|---|---|
| [22-livestock-heat-load-farmer.md](22-livestock-heat-load-farmer.md) | Heat on intake, gain, milk, fertility | Thermal bands, intake factor, shelter relief, fertility path |
| [23-livestock-cold-winter-ration-farmer.md](23-livestock-cold-winter-ration-farmer.md) | Cold on feed demand and bedding | Cold uplifts, winter rations, wind-chill thresholds |
| [24-cold-wet-newborn-farmer.md](24-cold-wet-newborn-farmer.md) | Cold, wet and bedding on neonates | Newborn risk, brooder/creep checks, shelter mitigation |
| [25-stock-water-freezing-farmer.md](25-stock-water-freezing-farmer.md) | Frozen stock water | Frozen fraction, heated troughs, rotation refusal |
| [26-heat-milk-cold-chain-farmer.md](26-heat-milk-cold-chain-farmer.md) | Ambient heat on milk | Bulk-tank temperature, dump notices, saleable loss |
| [27-weather-fly-lameness-farmer.md](27-weather-fly-lameness-farmer.md) | Hot and wet months on parasites | Fly season, footbath pressure, shear relief |
| [28-drought-pasture-failure-livestock-farmer.md](28-drought-pasture-failure-livestock-farmer.md) | Drought on water and pasture | Water demand, grazing growth, forage disaster aid |
| [29-weather-livestock-sale-logistics-farmer.md](29-weather-livestock-sale-logistics-farmer.md) | Rain and heat on pickups | Processor pickup outcome, delays, discounts |
| [30-seasonal-predation-farmer.md](30-seasonal-predation-farmer.md) | Seasonal predator pressure | Peak-day risk bands, barn hygiene, disease introduction |
| [31-thermal-index-early-warning-farmer.md](31-thermal-index-early-warning-farmer.md) | THI and wind-chill warnings | Heat/cold indices, danger thresholds, observation |

## Bees and the environment

| Prompt | Environmental lens | Primary systems under test |
|---|---|---|
| [32-bee-foraging-weather-farmer.md](32-bee-foraging-weather-farmer.md) | Rain, wind, temperature on flight | Forage index bands, cutoffs, honey-gain penalty |
| [33-bloom-calendar-farmer.md](33-bloom-calendar-farmer.md) | Nectar windows and crop bloom | Bloom calendar, field bloom bonus, mow blackout |
| [34-drought-heat-at-bloom-farmer.md](34-drought-heat-at-bloom-farmer.md) | Drought and heat on nectar | Precipitation zeroing, anthesis kill, flowering heat |
| [35-honey-humidity-storage-farmer.md](35-honey-humidity-storage-farmer.md) | Storage climate on honey grade | Grade thresholds, suitability, residue holds |
| [36-beekeeper-coordination-bloom-spray-farmer.md](36-beekeeper-coordination-bloom-spray-farmer.md) | Bloom spray beside hives | Pollinator gates, drift exposure, fallout, notices |
| [37-winter-colony-survival-farmer.md](37-winter-colony-survival-farmer.md) | Winter loss, feed, queens | Survivor bands, ration penalty, queen economics |
| [38-pollination-contract-timing-farmer.md](38-pollination-contract-timing-farmer.md) | Rental versus flowering alignment | Offer windows, colony reserve, booking-fee failure |
| [39-mite-seasonality-farmer.md](39-mite-seasonality-farmer.md) | Varroa seasonality | Mite growth curve, treatment efficacy, withdrawal |
| [40-smoke-and-bees-farmer.md](40-smoke-and-bees-farmer.md) | Smoke and wildfire on apiary | Work-window flags, event wiring, honey grade |
| [41-hive-siting-environmental-hazards-farmer.md](41-hive-siting-environmental-hazards-farmer.md) | Hazardous apiary sites | Siting hazards, drift exposure, relocation |

## Solar, energy, equipment and infrastructure

| Prompt | Environmental lens | Primary systems under test |
|---|---|---|
| [42-solar-radiation-generation-farmer.md](42-solar-radiation-generation-farmer.md) | Sunlight driving generation | Solar record, forecasts, flat energy contracts |
| [43-weather-damage-to-panels-farmer.md](43-weather-damage-to-panels-farmer.md) | Hail, derecho, blizzard on structures | Calibrated extremes, structure condition, NAV |
| [44-storm-outage-automation-farmer.md](44-storm-outage-automation-farmer.md) | Storms cutting grid power | Outage, generator fuel, automation skips, fuel shortage |
| [45-cold-start-machinery-farmer.md](45-cold-start-machinery-farmer.md) | Freezing weather disabling machines | Freezing season, cold-start risk, wear doubling |
| [46-equipment-winter-lay-up-farmer.md](46-equipment-winter-lay-up-farmer.md) | Winter storage of idle machines | Lay-up cost, notices, seasonal enforcement |
| [47-mud-trafficability-machine-wear-farmer.md](47-mud-trafficability-machine-wear-farmer.md) | Mud and frost on field access | Trafficability gating, wear and fuel terms |
| [48-flood-machinery-emergency-farmer.md](48-flood-machinery-emergency-farmer.md) | Floodwater threatening equipment | Incident playbooks, mitigation actions, auto-triggers |
| [49-storm-tile-blowout-farmer.md](49-storm-tile-blowout-farmer.md) | Wind and rain blowing out drains | Storm blowout probability, capacity, repair, sediment |
| [50-irrigation-winterisation-farmer.md](50-irrigation-winterisation-farmer.md) | Cold snaps bursting pipes | Deadlines, status, burst outcome, repair cost |
| [51-grain-bin-dust-fire-farmer.md](51-grain-bin-dust-fire-farmer.md) | Hot humid grain in bins | Dust-fire risk, smoke damage, spoilage gates |
| [52-ambient-humidity-aeration-farmer.md](52-ambient-humidity-aeration-farmer.md) | Air temperature/humidity on aeration | Equilibrium moisture, dryer fuel, heat damage |
| [53-weather-spray-stop-breaches-farmer.md](53-weather-spray-stop-breaches-farmer.md) | Rain and wind stopping sprays | Stop rules, breach pricing, drift terms |

## Environmental externalities

| Prompt | Environmental lens | Primary systems under test |
|---|---|---|
| [54-nuisance-complaint-farmer.md](54-nuisance-complaint-farmer.md) | Odour, runoff, noise, trespass | Complaint taxonomy, standing, price and term effects |
| [55-ecosystem-credit-integrity-farmer.md](55-ecosystem-credit-integrity-farmer.md) | Credits backing real stewardship | Verification, permanence clawback, expiry, NAV |
| [56-hay-windrow-weather-farmer.md](56-hay-windrow-weather-farmer.md) | Rain and heat during hay curing | Windrow moisture, bale gates, combustion, forage spoilage |
| [57-greenhouse-climate-ipm-farmer.md](57-greenhouse-climate-ipm-farmer.md) | Protected-crop climate and IPM | Modes, humidity, disease, beneficials, night energy |
| [58-worker-heat-safety-farmer.md](58-worker-heat-safety-farmer.md) | Heat injury and PPE in the field | Safety factors, incidents, certifications, owner capacity |
| [59-manure-storage-weather-farmer.md](59-manure-storage-weather-farmer.md) | Stored manure as physical matter | Pit fill, winter bans, overflow, haul, compost |

## Additional temperature and soil-physics seams

| Prompt | Environmental lens | Primary systems under test |
|---|---|---|
| [60-warm-winter-vernalization-failure-farmer.md](60-warm-winter-vernalization-failure-farmer.md) | Warm winter failing the chilling requirement | Chilling accrual, development gate, winter-survival haircut |
| [61-wet-traffic-compaction-farmer.md](61-wet-traffic-compaction-farmer.md) | Wet-window traffic adding persistent compaction | Compaction uplift, trafficability, infiltration, yield drag |

## Postharvest, storage and biological accumulation

| Prompt | Environmental lens | Primary systems under test |
|---|---|---|
| [62-root-crop-frost-cellar-loss-farmer.md](62-root-crop-frost-cellar-loss-farmer.md) | Sub-zero nights shrinking stored roots | Frost exposure loss, clamp condition, regrading |
| [63-postharvest-don-mycotoxin-sample-grade-farmer.md](63-postharvest-don-mycotoxin-sample-grade-farmer.md) | Field DON plus warm wet holding forcing sample grade | Mycotoxin index, field risk, one grade gate |
| [64-drought-well-capacity-irrigation-supply-farmer.md](64-drought-well-capacity-irrigation-supply-farmer.md) | Drought discounting well capacity | Severity, feasibility refusal, pumping energy |
| [65-potato-late-blight-wet-canopy-farmer.md](65-potato-late-blight-wet-canopy-farmer.md) | Mild wet canopy driving blight into grade | Blight pressure, rotation memory, cure outcome |
| [66-silo-heating-warm-wet-grain-farmer.md](66-silo-heating-warm-wet-grain-farmer.md) | Warm wet grain self-heating in bins | Heating thresholds, oilseed difference, nightly loss |
| [67-controlled-drainage-retention-farmer.md](67-controlled-drainage-retention-farmer.md) | Blocked outlet retaining rainfall | Retention factor, drainage coefficient, reopening |
| [71-transplant-chill-establishment-farmer.md](71-transplant-chill-establishment-farmer.md) | Cold nights cutting plug establishment | Weather factor, batch hand-off, stand quality |
| [72-open-air-staged-grain-exposure-farmer.md](72-open-air-staged-grain-exposure-farmer.md) | Overnight staging exposing grain | Uncovered and vermin multipliers, wet-bin spoilage |
| [73-hive-water-stress-forage-dearth-farmer.md](73-hive-water-stress-forage-dearth-farmer.md) | Colony water draw during nectar dearth | Water ticks, health and nectar stress, refill |
| [74-produce-holding-grade-decay-farmer.md](74-produce-holding-grade-decay-farmer.md) | Holding time decaying perishable grade | Crop profiles, clamp multiplier, harvest overlay |
| [75-layer-photoperiod-egg-output-farmer.md](75-layer-photoperiod-egg-output-farmer.md) | Light hours multiplying egg output | Lay multiplier, stimulatory point, molt, egg lot |
| [76-graze-rest-parasite-load-farmer.md](76-graze-rest-parasite-load-farmer.md) | Graze and rest moving paddock parasite load | Gain and decay constants, drench, health reach |
| [78-yard-runoff-ditch-contamination-farmer.md](78-yard-runoff-ditch-contamination-farmer.md) | Yard runoff routing toward the ditch | Conveyance share, sediment loss, consequence gate |
| [79-summer-heat-spike-farmer.md](79-summer-heat-spike-farmer.md) | Probabilistic summer temperature spike | Spike probability, realised weather, crop and livestock reach |

Run one prompt at a time. Each asks for its own `prompt_results/agent-environmental-readiness-v2/<scenario>/` output folder so results do not overwrite the generic `agent-readiness/` audit, the 91 production-scenario audits, or one another.
