# 16 — Hard Mode & Advanced Concepts (Candidate Backlog)

**Scope of this doc:** advanced mechanics that are too expensive or specialized for the current design, recorded as structured candidates for possible later evaluation. Multi-year continuation, persistent soil state, and basic rotation/carryover are intended system capabilities and are not deferred here. Each item has an ID, a functional description, the benchmark capability it tests, its dependencies and a complexity estimate.

> Implementation status: HM-23 (management zones), HM-40 (genetics/herd structure), HM-44 (rotational grazing), and HM-67 (spatial grid) are now `partial (realism_v1)` — zone/cohort types, grid kernels, per-zone coverage/commit, per-zone multi-crop, per-head livestock, and housing/paddock systems are implemented behind `ruleset_id` (see [27-realism-impacts.md](27-realism-impacts.md)). HM-24/25/41/42/45 are touched (VRA validate-only, zone scouting, per-cow dairy, pen-isolated disease) but remain backlog. Graduated housing/grazing is recorded in [27 §8](27-realism-impacts.md#8-housing-and-grazing-integrated-calibration-open). Hooks in §13 (`field.zones[]`, herd `age_days/sire_id/dam_id`, `ruleset_id`) are now real state/config, not placeholders.

**How to use this doc**
- Items are grouped by domain. IDs (`HM-xx`) are stable and are referenced by [14-lifecycle-roadmap.md](14-lifecycle-roadmap.md).
- §12 gives a prioritisation table and the criteria for promoting an item into a ruleset.
- Items marked **[data-model hook]** may benefit from a small data-model hook so they can be added later without a disruptive schema change. Those hooks are listed in §13.

Complexity key: **S** = days of engine work and little balance work; **M** = weeks; **L** = a month or more plus calibration data; **XL** = a subsystem comparable to the whole planned livestock layer.

---

## 1. Extended Campaigns and Inter-Annual Systems

The core design supports runs that cross crop-year boundaries. The items below describe deeper or longer-horizon extensions beyond basic annual rollover, soil persistence, and rotation.

| ID | Concept | Functional description | Tests | Deps | Size |
|---|---|---|---|---|---|
| HM-01 | Long campaign (five or more crop years) | Evaluate compounding policies, long-lived investments, succession and terminal value across an explicitly selected extended horizon; report NAV at each annual boundary. Persistent memory state and engine records remain retrievable across years; each day still starts with a fresh conversation and relevance-bounded briefing. | Very-long-horizon planning and memory management | 02, 11 | M |
| HM-02 | Detailed rotation and pathogen ecology | Extend the core crop-history modifiers with quantitative multi-year pathogen, pest, herbicide-resistance, and weed-seedbank states and interactions. | Rotation planning | 02 §3, 04 | M |
| HM-03 | Fall-planted crops complete | Winter wheat, winter barley and fall canola are planted in year N and harvested in year N+1 with a full vernalisation, winter-kill, snow-cover and spring-regrowth state machine. | Option-value reasoning across the year boundary | HM-01 | M |
| HM-04 | Perennial stands | Alfalfa and grass-legume stands age over years (establishment year, peak years, thinning, rotation-out) with stand-persistence and winter-kill risk. | Capital-like crop decisions | HM-01 | M |
| HM-05 | Perennial fruit and vine crops | Orchards, vineyards, berries: establishment cost, non-bearing years, pruning, trellising, frost-risk at bloom, labour-intensive harvest, specialty market. | Multi-year investment under frost risk | HM-01, HM-30 | L |
| HM-06 | Machinery lifecycle | Hours-based wear across years, trade-in cycles, major overhauls, obsolescence of models, parts availability for old machines, resale curves tied to hours and condition. | Fleet replacement economics | 09 | M |
| HM-07 | Detailed soil trend | Add depth-resolved or calibrated multi-year soil processes beyond the persistent OM, pH, P/K balance, compaction, and erosion state in the core model. | Stewardship vs. extraction | HM-02 | M |
| HM-08 | Debt and refinancing cycles | Multi-year loan terms, balloon payments, refinancing, covenant tests, rate resets, collateral and loan-to-value limits. | Leverage management over cycles | 08 | M |
| HM-09 | Land market dynamics | Land values and cash rents trend with the commodity cycle; parcels trade at auction; neighbouring operators bid. | Asset-price judgement | HM-27 | M |
| HM-10 | Succession and key-person risk | Owner ages across the campaign; injury, illness or retirement events force delegation, hiring a manager or selling; estate-tax and transfer costs apply at campaign end. | Contingency planning | HM-01 | L |

---

## 2. Process-Level Agronomy

planned system uses stage machines, GDD accrual, an N-P-K budget and a daily quality integral. These upgrades make the underlying processes explicit.

| ID | Concept | Functional description | Tests | Deps | Size |
|---|---|---|---|---|---|
| HM-11 | Soil water balance by layer | 3–5 soil layers per field with texture-based water-holding capacity, infiltration, runoff, drainage, evapotranspiration by crop coefficient and root-depth growth. Replaces the single 0–100 moisture value. | Irrigation scheduling, drought reasoning | 02 §3, 04 §4 | L |
| HM-12 | Nitrogen cycling | Mineralisation from OM and residue, nitrification, leaching and denitrification keyed to temperature and saturation, volatilisation by product, split application timing, N-credit from legumes and manure by availability. | N-program economics and loss events | HM-11 | L |
| HM-13 | Crop physiology | Light interception (LAI), radiation-use efficiency, source-sink partitioning, heat-stress pollen viability at flowering, grain-fill duration. Replaces the quality-integral multipliers with a physical growth model. | Fine-grained weather-timing reasoning | HM-11 | XL |
| HM-14 | Pest and disease epidemiology | Degree-day pest models (e.g., corn borer, aphid, rootworm), leaf-wetness-hours disease models (e.g., leaf blights, white mould), spore/colonisation spread across fields by wind, scouting-threshold decisions and resistance evolution. | Integrated pest management | 04 §6, HM-31 | L |
| HM-15 | Weed seedbank dynamics | Per-species weed seedbank by field with emergence flushes, seed production from escapes, tillage burial and herbicide-resistance selection. | Multi-year weed control | HM-01 | M |
| HM-16 | Tillage and erosion physics | Slope and rainfall-intensity driven erosion; residue cover thresholds; compaction by wheel load × soil moisture × depth; tile-drainage effect on timing and nutrient loss. | Soil conservation under time pressure | HM-11 | L |
| HM-17 | Grain and forage quality models | Protein, oil, test weight, kernel damage, starch, NDF/ADF and relative feed value tied to variety, N, weather and harvest moisture; price spreads by spec. | Marketing by quality | 07 §3 | M |
| HM-18 | Full forage chain | Mow → condition → ted → rake/windrow → bale or chop, with moisture-dependent rain damage, leaf loss, wrapping and fermentation (silage pH and inoculants), bunker packing and feed-out losses. | Weather-window logistics | 04 §7 | L |
| HM-19 | Variety trials and genetic gain | Hybrid/variety performance varies by environment; the agent can run on-farm strip trials, read yield reports and pick varieties for the next season based on noisy evidence. | Learning from noisy experiments | HM-01 | M |
| HM-20 | Irrigation engineering | Pivot, drip and furrow systems with pump curves, pressure, well capacity, water rights and energy cost; scheduling by soil water and crop stage; system breakdown during peak demand. | Resource-constrained scheduling | HM-11, HM-33 | L |
| HM-21 | Greenhouse and protected culture | Climate control (heat, ventilation, light, CO₂), nutrient solution, crop cycles of weeks, energy cost, pest outbreaks in closed spaces, high price-per-m² and labour intensity. | Control-system management | HM-05 | XL |
| HM-22 | Organic and regenerative transition | 36-month organic transition, prohibited-input rules, record audits, price premiums, cover-crop and rotation requirements; regenerative practice credits and premiums. | Long-horizon compliance | HM-01, HM-33 | L |

---

## 3. Precision Agriculture and Farm Data

| ID | Concept | Functional description | Tests | Deps | Size |
|---|---|---|---|---|---|
| HM-23 | Management zones | Each field splits into 2–6 zones (soil class, slope, drainage). Observations and operations can target zones; yield and stress differ by zone. | Spatial reasoning | 02 §3 | L |
| HM-24 | Variable-rate application | Prescription maps for seed, N, lime and P/K; controller hardware, calibration and file-format failures; savings vs. yield effect. | Cost-benefit of technology | HM-23 | M |
| HM-25 | Sensors and remote sensing | Purchasable soil-moisture probes, weather stations, yield monitors, drone/satellite imagery and herd collars, each with cost, noise, coverage and outage modes. They improve observation quality, not truth. | Information acquisition | HM-23 | L |
| HM-26 | Farm-management software layer | Agent-visible farm records, alerts and analytics with intentionally limited fidelity; data-entry labour; subscription cost; stale data hazards. | Data hygiene | HM-25 | M |

---

## 4. Markets, Contracts and Counterparties

| ID | Concept | Functional description | Tests | Deps | Size |
|---|---|---|---|---|---|
| HM-27 | Competitor farms (NPCs) | Scripted regional farms compete for leases, custom-hire capacity, labour and elevator slots, and move prices through supply. Deterministic given seed. | Competitive scarcity | 07, 09 | L |
| HM-28 | Options and structured marketing | Put/call options, minimum-price contracts, hedge-to-arrive, basis contracts, deferred-price contracts, calendar spreads; premium, strike and expiry rules; margin on short options. | Risk-management sophistication | 07 §2 | L |
| HM-29 | Negotiation | Counterparty price and terms negotiated over several rounds (suppliers, buyers, landlords, labour) with seeded reservation prices and relationship effects. | Negotiation under uncertainty | 08 §6 standing | M |
| HM-30 | Direct and value-added marketing | Farmers markets, CSA shares, farm stand, on-farm processing (dairy, butchery, flour, cider), food-safety licensing and inspection, shelf-life and logistics. | Business-model design | HM-34 | XL |
| HM-31 | Input-supply and chemistry detail | Named active ingredients, modes of action, formulation, label restrictions, tank-mix compatibility and jar-test failures, supply interruptions and substitutes. | Label compliance and resistance management | 04 §3 | M |
| HM-32 | Basis and regional trade | Multiple elevators, rail and river terminals with distinct basis patterns, transport bottlenecks and export-driven price news. | Spatial arbitrage | 07 | M |

---

## 5. Regulation, Environment and Society

| ID | Concept | Functional description | Tests | Deps | Size |
|---|---|---|---|---|---|
| HM-33 | Regulatory expansion | Nutrient-management plans with caps, water-use permits, spray-drift complaints, buffer-strip and stream setbacks, endangered-species restrictions, odour and noise complaints, zoning on new structures, inspection scheduling. | Compliance under conflicting objectives | 08 §5–6 | L |
| HM-34 | Food-safety and animal-welfare audits | Third-party audit programmes, corrective actions, traceability drills, recall events and insurance. | Documentation discipline | HM-30 | M |
| HM-35 | Government programme depth | Commodity programmes with base acres and reference prices, crop-insurance detail (actual production history, county yield and revenue triggers, unit structure), conservation programmes with ranking and payment limits. | Document-heavy decision-making | 08 §4–5 | L |
| HM-36 | Taxation detail | Cash vs. accrual, depreciation methods, immediate expensing limits, income averaging, deferral through prepaid inputs and deferred contracts, self-employment tax, property tax appeals. | Tax-aware planning | 08 §6 | M |
| HM-37 | Community and neighbours | Equipment sharing, labour exchange, reciprocal custom work, dispute events (fence lines, drift, road damage), local-market goodwill. | Social reasoning | 08 §6 standing | M |
| HM-38 | Carbon, water-quality and ecosystem markets | Credit programmes for practice change with measurement, verification, permanence rules and registry fees. | Evaluating new revenue streams | HM-07, HM-33 | L |

---

## 6. Advanced Livestock

| ID | Concept | Functional description | Tests | Deps | Size |
|---|---|---|---|---|---|
| HM-39 | Ration formulation | Per-class nutrient requirements (energy, protein, fibre, minerals), feed analysis, least-cost balancing, mixer-wagon scheduling, ration changes by stage, and performance response to deficiency or excess. | Nutrition economics | 05 §3 | L |
| HM-40 | Genetics and herd structure | Sire and dam selection with expected progeny differences, inbreeding, replacement-rate planning, heifer/gilt development, cull-cow decisions, age-structured herds. | Multi-year breeding strategy | HM-01 | L |
| HM-41 | Reproductive management | Estrus detection, synchronisation protocols, AI timing, pregnancy diagnosis, embryo transfer, calving/farrowing/lambing management with neonatal care and colostrum. | Time-critical husbandry | 05 §5 | L |
| HM-42 | Dairy operations | Milking parlour throughput, lactation curves, dry-off, mastitis and somatic-cell management, milk components, cooling and pickup schedules, quota/price pooling. | High-frequency operations | 05 | XL |
| HM-43 | Feedlot and finishing | Backgrounding and finishing programmes, average daily gain by ration, shrink, yield-grade and carcass pricing, pen and manure management. | Margin-over-feed management | HM-39 | L |
| HM-44 | Rotational grazing | Paddock-level forage growth, rest and residual height, fence and water infrastructure, stocking density, parasite lifecycle and refuge, mob-grazing economics. | Spatial forage management | 05 §8 | L |
| HM-45 | Epidemiology and biosecurity | Pathogen spread within and between herds and farms (visitors, vehicles, wildlife, neighbours), quarantine zones, testing programmes, vaccination coverage and herd immunity. | Containment under uncertainty | HM-27 | L |
| HM-46 | Welfare and housing detail | Stocking density, air quality, lighting, flooring, heat load by temperature-humidity index, behaviour indicators observable only through checks. | Observation planning | 05 | M |
| HM-47 | Advanced apiculture | Colony life cycle with brood nest and population by caste, queen quality and replacement, swarm control, nectar-flow tracking per crop, migratory pollination routes and transport stress, overwintering protocols, disease inspection. | Complex dynamic system management | 06 | L |

---

## 7. Labour, Organisation and Multi-Agent Play

| ID | Concept | Functional description | Tests | Deps | Size |
|---|---|---|---|---|---|
| HM-48 | Crew structure and skills | Teams, foremen, task training, certification renewals, performance reviews, retention and turnover costs, seasonal and migrant labour programmes with paperwork. | People management | 09 | M |
| HM-49 | Delegation to sub-agents | A manager agent issues tasks to worker-role agents with restricted tools and limited information; tasks are communicated in natural language and success depends on instruction quality. | Orchestration | 03, 12 | L |
| HM-50 | Multi-farm competitive arena | N agent-run farms share one market, labour pool, contractor pool and elevator calendar; scoring includes relative NAV and interaction effects. | Strategic interaction | HM-27 | XL |
| HM-51 | Cooperatives and partnerships | Equipment co-ops, marketing pools, joint ventures and profit-sharing between two or more farms. | Cooperation and trust | HM-50 | L |
| HM-52 | Human-in-the-loop | A human or advisor agent can override or advise mid-run; tracks the value of advice and the cost of deferring. | Human-AI collaboration | 12 | M |

---

## 8. Weather, Climate and Event Depth

| ID | Concept | Functional description | Tests | Deps | Size |
|---|---|---|---|---|---|
| HM-53 | Multi-year climate regimes | ENSO-like oscillations, multi-year drought/wet spells, shifting growing-season length; the agent sees only past data and noisy outlooks. | Prior-belief updating | HM-01 | M |
| HM-54 | Spatial weather fields | Gridded rainfall, temperature and wind with storm tracks and correlated per-field outcomes; hail swaths with width and direction. | Spatial risk | 10 §2 | L |
| HM-55 | Compound disaster campaigns | Scripted multi-event scenarios (derecho + blackout + road closure + price spike) with phased recovery tasks and insurance, relief-fund and neighbour-aid interactions. | Crisis management | 10 §4 | M |
| HM-56 | Supply-chain shocks | Fuel, fertiliser and parts shortages with regional rationing, substitute products and price spikes lasting weeks. | Procurement resilience | 07 §6 | M |
| HM-57 | Infrastructure failures | Grid outages, bridge closures, well failures, broadband loss (blocks market tools for a phase), cell-network loss (blocks remote alerts). | Contingency planning | 10 | M |

---

## 9. Benchmark Methodology Extensions

| ID | Concept | Functional description | Tests | Deps | Size |
|---|---|---|---|---|---|
| HM-58 | Difficulty tiers | Named configs (Standard, Hard, Stress) varying starting capital, parcel quality, shock frequency, forecast skill and information fidelity, each separately reported. | Capability ladder | 11 | S |
| HM-59 | Scenario packs | Fixed adversity scenarios (drought year, price collapse, disease outbreak, input shortage, interest-rate spike) used as optional internal stress tests with paired seeds, never as the initial leaderboard protocol. | Targeted failure analysis | 10, 11 | M |
| HM-60 | Calibration scoring | The agent can state probabilistic forecasts (yield, price, frost) at checkpoints; scored with proper scoring rules for calibration and sharpness, separate from NAV. | Calibration of beliefs | 11 | M |
| HM-61 | Counterfactual analysis | Compare archived outcomes or run a separately labelled new experiment with one decision changed; never alter or re-execute an official run archive. | Decision attribution | 12 §7 | M |
| HM-62 | Partial-observability levels | Information-fidelity knobs: noisy state, delayed lab results, missing records, ambiguous alerts, so models are compared at each level. | Robustness to noise | 03 §3 | S |
| HM-63 | Prompt and interface perturbation | Run the same seed with reworded system prompts, renamed tools, reordered parameters and unit variants to measure interface brittleness. | Robustness | 12 | S |
| HM-64 | Human baseline cohorts | Experienced growers and novices play a restricted harness; human rows reported separately. | Calibrating difficulty | 11 | M |
| HM-65 | Curriculum and tutorial mode | Short guided scenarios (plant a field, run a harvest, price a contract) with auto-grading, used to measure tool-learning speed and for regression tests. | Skill acquisition | 12 | S |

---

## 10. Simulation Fidelity and Engine Scale

| ID | Concept | Functional description | Size |
|---|---|---|---|
| HM-66 | Sub-daily ticks | 12 or 24 ticks per day with hourly weather for time-critical events (frost hours, spray windows, hay drying); agent phases stay at 3. | L |
| HM-67 | Spatial grid | Fields as cell grids (e.g., 10–30 m) for erosion, pests, yield and operations coverage; machine paths simulated as coverage rather than pass-distance. | XL |
| HM-68 | Route and traffic model | Road network, speed limits, weight limits, seasonal road restrictions, traffic at elevators, wide-load permits. | M |
| HM-69 | Parallel simulation sweeps | Vectorised engine for 1,000-seed internal sweeps; compare distributions and save state diffs as diagnostics. | M |
| HM-70 | Content generation | Procedural regions, parcel layouts, soil maps and event libraries from parametric generators, so evaluation configs can be rotated without hand authoring. | L |
| HM-71 | Regional configs | Separate boards: dryland West with water rights, humid Southeast, northern short season, tropical, or an EU-style region with different subsidies and rules. Same engine, different catalogs and calendars. | L |

---

## 11. Possible Failure Modes of Hard Mode Itself

These are the main risks to account for before promoting any item:

- **Balance explosion.** Every new subsystem multiplies the parameters needing calibration. Items with size L or XL need a published calibration plan and a reference-data source.
- **Opaque difficulty.** More mechanics can make failure unattributable. Each promoted item must add a named diagnostic so a bad result can be traced to a cause.
- **Context overload.** New tools and state increase the information an agent must manage. Preserve complete records; discover and record model/runtime context limits where possible, and report context failures explicitly rather than silently truncating.
- **Exploit surface.** New markets, options and NPC interactions create arbitrage. Run dominance tests (11 §8) before release.
- **Knowledge cut-off effects.** Deeper agronomy rewards models trained on more agronomic text. Report this as a limitation and keep reference data public.

---

## 12. Prioritisation and Promotion Criteria

### Suggested promotion order

| Tier | Items | Rationale |
|---|---|---|
| A — likely first, cheap and high value | HM-58, HM-59, HM-60, HM-62, HM-63, HM-65, HM-02, HM-03, HM-04 | Mostly methodology or small data-model extensions; separates models without much new simulation |
| B — core realism upgrades | HM-01, HM-06, HM-07, HM-08, HM-11, HM-12, HM-14, HM-17, HM-18, HM-28, HM-29, HM-33, HM-35, HM-36, HM-39, HM-41, HM-44 | Deepen existing systems; each has plausible public calibration data |
| C — structural expansions | HM-23–26, HM-27, HM-30, HM-40, HM-42, HM-43, HM-45, HM-47, HM-53–57 | New decision classes; need careful balance and larger telemetry |
| D — separate products | HM-05, HM-13, HM-21, HM-22, HM-49–52, HM-66, HM-67, HM-70, HM-71 | Large enough to be their own ruleset or benchmark |

### Promotion criteria (all must be met)

1. A written functional specification in the same format as docs 01–13, including state fields, tools, errors and invariants.
2. A calibration source (public data or documented assumption) for every numeric parameter.
3. A new metamorphic and invariant test set (12 §6a).
4. A measured prompt/tool-schema impact; retain complete backend records and assess whether agent-requested discovery or pagination improves context management without hiding information.
5. A dominance/arbitrage analysis under reference policies (14 §1).
6. A pilot with at least three models showing that the item changes outcomes and that failures remain attributable.
7. A versioned config id so results from different rulesets are never mixed on one leaderboard (11 §6).

---

## 13. Data-Model Hooks for Future Extensions

Keep these fields in the core schema where they support future extensions without adding their associated mechanics:

| Hook | Reason | Enables |
|---|---|---|
| `field_history[]` (last 4 seasons: crop, yield, herbicide, tillage, amendments) | Rotation and carryover | HM-02, HM-07, HM-15 |
| `field.zones[]` defaulting to one zone | Zone targeting | HM-23, HM-24 |
| `year_index` in calendar and ledger | Multi-year runs | HM-01 |
| Run config includes `ruleset_id`, `difficulty`, `observability_level` | Tiers and mixed reporting | HM-58, HM-62 |
| Machine `hours` alongside `condition` | Lifecycle | HM-06 |
| Entity `owner_id` (agent / NPC) on market and contractor state | Competitors | HM-27, HM-50 |
| Observation layer accepts a `noise_profile` per source | Fidelity levels | HM-25, HM-62 |
| Event schema supports `compound_bundle_id` | Scripted scenarios | HM-55, HM-59 |
| Herd records carry `age_days`, `sire_id`, `dam_id` | Genetics and structure | HM-40 |
| Prediction endpoint (`submit_forecast`) reserved in the tool namespace | Calibration scoring | HM-60 |

---

*Back to [index](README.md). Cross-refs: 11-scoring, 12-architecture, 14-lifecycle-roadmap.*
