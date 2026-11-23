# FarmBench environmental-effect readiness audits — index

This directory holds 55 independent agentic-readiness audits, one per prompt in [`environmental-prompts/`](../environmental-prompts/). Each asks whether **one narrow environmental phenomenon** — rain, sun, heat, frost, hail, wind, drought, soil, weather-driven livestock/bee/energy/equipment effects, or an environmental externality — reaches state, settlement, and an agent's decisions across a full 365-day season through FarmBench's public tool surface. Each audit has its own folder so runs do not clobber the generic [`agent-readiness/`](../agent-readiness/) audits or one another.

## Verdict at a glance

> Post-audit update: the gaps below have since been addressed by the parallel implementation wave described in [IMPLEMENTATION-PLAN.md](IMPLEMENTATION-PLAN.md); the verdict table records the original audit findings, not the current shipped state.

Of 55 environmental lenses, **0 are fully agent-ready**, **5 are partially agent-ready**, and **50 are not agent-ready**. The recurring pattern is that calibrated effect curves are present in source but unwired into the running season, the live weather signal is too weak or forced neutral to trigger them, the state is not surfaced through tools/observations, and no fixed-seed year rewards the strategy (every reference seed loses roughly $49k–$56k, with no counterfactual driver). These audits document the gaps as their primary result, not as prompt failures.

## Rain, water, soil and nutrients

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 01 | [heavy-rain-crusting-farmer](heavy-rain-crusting-farmer/) | Not ready | Crusting/replant helpers are dead code; no emerged-population state; rain too light for a crust event. |
| 02 | [rainfall-regime-farmer](rainfall-regime-farmer/) | Not ready | Calibrated precipitation (anchor, Markov, Gamma) is test-only; year 0 forced neutral. |
| 03 | [soil-erosion-runoff-farmer](soil-erosion-runoff-farmer/) | Not ready | P/K runoff thresholds unreachable; sediment loss dead; externality cosmetic. |
| 04 | [wet-soil-nitrogen-loss-farmer](wet-soil-nitrogen-loss-farmer/) | Not ready | Denitrification WFPS ceiling unreachable; wet-spring retention never applied. |
| 05 | [spatial-convective-rain-farmer](spatial-convective-rain-farmer/) | Not ready | Distance-decay correlation is test-only; per-field rain is independent noise; no spatial tool view. |
| 06 | [flood-waterlogging-farmer](flood-waterlogging-farmer/) | Not ready | No `install_tile` tool; drainage unwired; static saturation means rain cannot drown a stand. |
| 07 | [soil-texture-water-physics-farmer](soil-texture-water-physics-farmer/) | Not ready | Texture-limited infiltration/conductivity dead; flat runoff cap; static saturation. |
| 08 | [soil-class-ceiling-stones-farmer](soil-class-ceiling-stones-farmer/) | Not ready | Only the soil-class cap reaches yield; compaction unpriced, stones/stale lime inert. |
| 09 | [nutrient-sufficiency-uptake-farmer](nutrient-sufficiency-uptake-farmer/) | Partially ready | N/P/K conversion, beta uptake and harvest export are live; pH inert, sufficiency invisible. |

## Sun, heat and drought

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 10 | [sunlight-day-length-farmer](sunlight-day-length-farmer/) | Not ready | GDD is live; `solarMj` has no consumer; photoperiod/vernalization hardcoded and warn-only. |
| 11 | [dryland-water-stress-farmer](dryland-water-stress-farmer/) | Not ready | Rainfed ET penalty is flat/stage-blind; stage-weighted Ky is irrigation-gated and dead. |
| 12 | [flowering-heat-shatter-farmer](flowering-heat-shatter-farmer/) | Not ready | Heat/shatter curves dead; no predicted flowering date or risk in observation. |
| 13 | [heat-dome-extreme-farmer](heat-dome-extreme-farmer/) | Not ready | Banded `heat_dome` is a dead entry; live `heat_wave` is short, unconditional and effect-free. |

## Extremes, frost, hail, wind and disease

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 14 | [hail-swath-farmer](hail-swath-farmer/) | Not ready | Binary young-stand kill and a 0.35 intensity floor neutralise swath geometry; exposure unwired. |
| 15 | [frost-chain-farmer](frost-chain-farmer/) | Not ready | −6 °C kill threshold unreachable; arming priced from wrong night; frost risk write-only. |
| 16 | [wind-drift-downwind-exposure-farmer](wind-drift-downwind-exposure-farmer/) | Partially ready | Drift→complaint→standing is live; setback/risk/hold gates dead; standing has no NAV channel. |
| 17 | [humidity-leaf-wetness-disease-farmer](humidity-leaf-wetness-disease-farmer/) | Not ready | Leaf-wetness→infection chain dead; live disease pressure is a seed/field hash. |
| 18 | [smoke-lightning-work-window-farmer](smoke-lightning-work-window-farmer/) | Not ready | Work-window seam off by default; `assessWorkWindow` gates no work and changes no NAV. |

## Multi-year and field-local effects

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 19 | [multi-year-climate-regime-farmer](multi-year-climate-regime-farmer/) | Not ready | Regimes inert in the scored single-year run; whiplash suppression is test-only. |
| 20 | [compound-disaster-campaign-farmer](compound-disaster-campaign-farmer/) | Not ready | Campaign schedule/factor/campaign tables have no callers; overlaps never compound. |
| 21 | [field-microclimate-farmer](field-microclimate-farmer/) | Not ready | Per-field weather profile declared but never sourced; differences are only ID noise. |

## Livestock and the environment

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 22 | [livestock-heat-load-farmer](livestock-heat-load-farmer/) | Partially ready | Intake/gain/milk and shelter are live; heat fertility dead and heat invisible in observation. |
| 23 | [livestock-cold-winter-ration-farmer](livestock-cold-winter-ration-farmer/) | Not ready | Cold-uplift settlement works; wind-chill helpers unwired; bedding multiplier never consumed. |
| 24 | [cold-wet-newborn-farmer](cold-wet-newborn-farmer/) | Not ready | Assessments settle real losses, but protection is opt-in/inverted and invisible to the agent. |
| 25 | [stock-water-freezing-farmer](stock-water-freezing-farmer/) | Not ready | Freeze→thirst→mortality live; trough-heater lever notice-only; thirst does not price NAV. |
| 26 | [heat-milk-cold-chain-farmer](heat-milk-cold-chain-farmer/) | Not ready | Tank warms only under a rare fault; no cooling tool; no pre-loss signal. |
| 27 | [weather-fly-lameness-farmer](weather-fly-lameness-farmer/) | Not ready | Husbandry tools wired but lameness unrelievable and health recovery erases penalties. |
| 28 | [drought-pasture-failure-livestock-farmer](drought-pasture-failure-livestock-farmer/) | Not ready | Drought water demand live; pasture withering dead; aid claim caller-trusted. |
| 29 | [weather-livestock-sale-logistics-farmer](weather-livestock-sale-logistics-farmer/) | Not ready | `sell_product` bypasses pickup/weather outcome; weather only nudges miss chance 3%→5%. |
| 30 | [seasonal-predation-farmer](seasonal-predation-farmer/) | Not ready | Night settlement live; risk invisible; no tool writes range housing so fox loss unreachable. |
| 31 | [thermal-index-early-warning-farmer](thermal-index-early-warning-farmer/) | Not ready | THI/wind-chill helpers dead; no index or danger flag reaches tools; shelter not warning-driven. |

## Bees and the environment

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 32 | [bee-foraging-weather-farmer](bee-foraging-weather-farmer/) | Not ready | Rain zeroes nectar, but wind/heat cutoffs unreachable; contracts ignore weather. |
| 33 | [bloom-calendar-farmer](bloom-calendar-farmer/) | Not ready | Honey flow settles value; wildflower calendar observability-only; mow blackout unreachable. |
| 34 | [drought-heat-at-bloom-farmer](drought-heat-at-bloom-farmer/) | Not ready | Year 0 forced neutral; drought never reaches bees and zero rain raises forage; pollination flat. |
| 35 | [honey-humidity-storage-farmer](honey-humidity-storage-farmer/) | Not ready | Storage suitability echoed but never downgrades grade/lot/price; RH never reaches storage. |
| 36 | [beekeeper-coordination-bloom-spray-farmer](beekeeper-coordination-bloom-spray-farmer/) | Not ready | Poisoning settles, but coordination is notice-only and the bloom-spray yield debit never lands. |
| 37 | [winter-colony-survival-farmer](winter-colony-survival-farmer/) | Not ready | Calibrated winter-loss curve dead; feed penalty covers only Jan–Feb. |
| 38 | [pollination-contract-timing-farmer](pollination-contract-timing-farmer/) | Not ready | Offers use a fixed nectar window; settlement ignores flowering overlap. |
| 39 | [mite-seasonality-farmer](mite-seasonality-farmer/) | Not ready | No seasonal term; health recovery self-arrests mite growth; mites never reach damage thresholds. |
| 40 | [smoke-and-bees-farmer](smoke-and-bees-farmer/) | Not ready | Smoke flags terminate in a read tool; no apiary/honey-grade/forage consumer. |
| 41 | [hive-siting-environmental-hazards-farmer](hive-siting-environmental-hazards-farmer/) | Not ready | Siting/drift settle, but health recovery masks penalties and no tool exposes siting. |

## Solar, energy, equipment and infrastructure

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 42 | [solar-radiation-generation-farmer](solar-radiation-generation-farmer/) | Not ready | Energy cash settles, but generation is a flat contract behind an advisory, unanchored reading. |
| 43 | [weather-damage-to-panels-farmer](weather-damage-to-panels-farmer/) | Not ready | Storms never damage structures; `condition` is cosmetic in scoring. |
| 44 | [storm-outage-automation-farmer](storm-outage-automation-farmer/) | Not ready | Power/generator/rule-skips live, but storms never cause outages and playbook never auto-opens. |
| 45 | [cold-start-machinery-farmer](cold-start-machinery-farmer/) | Not ready | Operative 5% upset is temperature-blind; calibrated cold-start risk unwired; no winter wear. |
| 46 | [equipment-winter-lay-up-farmer](equipment-winter-lay-up-farmer/) | Not ready | Lay-up charges only in `realism_v1`, has no tool, and its flag protects nothing. |
| 47 | [mud-trafficability-machine-wear-farmer](mud-trafficability-machine-wear-farmer/) | Not ready | Trafficability hard-gates work, but wear/fuel have no mud/frost term and pushing through is impossible. |
| 48 | [flood-machinery-emergency-farmer](flood-machinery-emergency-farmer/) | Not ready | Incident tools settle cash, but floods never auto-open incidents or damage assets. |
| 49 | [storm-tile-blowout-farmer](storm-tile-blowout-farmer/) | Not ready | Blowout/repair settle; capacity payoff no-op, sediment dead, wind cannot trigger. |
| 50 | [irrigation-winterisation-farmer](irrigation-winterisation-farmer/) | Partially ready | Close-out/burst/$650 settlement live; no status observation and no profitability signal. |
| 51 | [grain-bin-dust-fire-farmer](grain-bin-dust-fire-farmer/) | Partially ready | Bin gate, smoke loss and mycotoxin dock live; duplicate `enter_bin` bypasses risk; uncalibrated. |
| 52 | [ambient-humidity-aeration-farmer](ambient-humidity-aeration-farmer/) | Not ready | Aeration ignores daily weather, hides controls from the schema, and heat damage is dead. |
| 53 | [weather-spray-stop-breaches-farmer](weather-spray-stop-breaches-farmer/) | Not ready | Spray-stop/breach tree is dead code; rain/wind never halt a job; breaches never priced. |

## Environmental externalities

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 54 | [nuisance-complaint-farmer](nuisance-complaint-farmer/) | Not ready | Only 3 of 6 complaint kinds live; sources are random events; standing has no NAV effect. |
| 55 | [ecosystem-credit-integrity-farmer](ecosystem-credit-integrity-farmer/) | Not ready | Verification is a self-asserted boolean; five years of credits pay in year 1; NAV carry display-only. |

## Cross-cutting themes

1. **Dead calibrated effect trees.** The most common failure: bounded, documented helper curves (crusting, Gamma precipitation, convective correlation, leaf-wetness infection, THI, spray-stop, compound campaigns, calibrated extremes, winter loss) exist only in `src/farmbench/engine/*` and are imported by unit tests, never by the running season.
2. **Weather cannot trigger the wired gates.** Daily precipitation is small, temperature ceilings are low, and year 0 is forced neutral, so even wired thresholds (crust >25 mm, WFPS>0.60, −6 °C kill, ≥35 °C mortality, >120 kg/ha P runoff) are unreachable in a scored year. `soil.saturation` is a static constant in the wet-soil gates.
3. **No perception, no decision.** Most environmental state is absent from `buildObservation` and/or the generated tool schemas, so an agent cannot see the risk, the trigger, or the enabling tool before the loss settles.
4. **No consequence in the score.** Structure condition, standing, compaction, honey grade, and most environmental quality factors change book NAV or notices but never cash, and no environmental counterfactual driver or profitability floor exists.
5. **No profitable fixed seed.** Every audit that checked economics cites the committed `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 all lose ~$49k–$56k with one harvested lot, so no narrow environmental edge can demonstrate a winning season.
6. **Audit constraints.** Runtime probes and `lat check` were repeatedly blocked by environment-injected `EIO` faults on `src/**` and `lat.md/**`; findings are source-verified with exact file/symbol citations plus committed baseline evidence. No live model provider was invoked, and no code or `lat.md/` files were modified.

Each audit folder contains a `README.md`, one `stage-N-*.md` per operational loop stage from its prompt, and a severity-ranked `findings-and-fixes.md` with exact file/symbol-level fixes and a recommended fix order.
