# Simulation Engine

The engine owns farm state transitions and domain calculations. Systems are composed in a canonical order and run at each simulation phase; tool handlers and provider code are outside this layer. The engine is deterministic on the recorded runtime for a given state, catalog, seed, and addressed RNG coordinates.

## Files

| File                                                         | Implemented feature                                                                                                                                                                         |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [active-domains.ts](./active-domains.ts) | Resolves active enterprise domains from state for gating optional systems. |
| [advisories.ts](./advisories.ts) | Builds `get_advice` / `get_standing` reports with standing ratings. |
| [agronomy.ts](./agronomy.ts)                                 | Updates field soil, weather exposure, crop development, nutrient uptake, and pollination quality.                                                                                           |
| [ancillary-income.ts](./ancillary-income.ts)                 | Calculates recurring revenue from non-crop farm activities.                                                                                                                                 |
| [apiary-quality.ts](./apiary-quality.ts) | Grades honey, estimates extraction yield, and evaluates forage/standing/geography. |
| [application-constraints.ts](./application-constraints.ts) | Evaluates product label constraints and emits `LABEL_VIOLATION` gates. |
| [bees.ts](./bees.ts)                                         | Models colony state, forage, pollination contribution, honey production, and contract reservations.                                                                                         |
| [calibration-registry.ts](./calibration-registry.ts) | Holds the data-agnostic calibration claim registry and report types. |
| [calibration.ts](./calibration.ts)                           | Applies equipment calibration adjustments to operating cost and performance calculations.                                                                                                   |
| [care.ts](./care.ts) | Tracks duty-of-care ledger entries and empty-state initialization. |
| [certifications.ts](./certifications.ts)                     | Models certification transition, records, seeded audits, premiums, suspension and anti-greenwash.                                                                                           |
| [chain-audit.ts](./chain-audit.ts) | Records lifecycle-chain duty/audit rows and builds chain-audit reports. |
| [clock.ts](./clock.ts)                                       | Defines phases, action windows, crop-year progression, and tick-to-date mapping.                                                                                                            |
| [commands.ts](./commands.ts)                                 | Runs command parsing, authorization, validation, planning, and effect application.                                                                                                          |
| [community.ts](./community.ts) | Updates neighbour/community standing on the 0..100 scale. |
| [competitor-arena.ts](./competitor-arena.ts) | Advances the deterministic NPC competitor arena beside the agent farm. |
| [compliance-system.ts](./compliance-system.ts)               | Integrates recurring compliance checks and penalties into simulation ticks.                                                                                                                 |
| [compliance.ts](./compliance.ts)                             | Evaluates document, filing, license, label, and regulatory requirements.                                                                                                                    |
| [contractor-capacity.ts](./contractor-capacity.ts) | Models the custom-hire market pool, quoted rates, and remaining capacity. |
| [coop-system.ts](./coop-system.ts)                           | Settles recurring cooperative patronage and member obligations.                                                                                                                             |
| [coop.ts](./coop.ts)                                         | Implements cooperative membership, transactions, and equity calculations.                                                                                                                   |
| [credit.ts](./credit.ts)                                     | Evaluates credit decisions and financing eligibility.                                                                                                                                       |
| [crop-completion.ts](./crop-completion.ts) | Settles work-order completion/harvest outcomes and advances field crop state. |
| [crop-haul.ts](./crop-haul.ts) | Applies haul-to-elevator work orders with freight and fees. |
| [crop-interventions.ts](./crop-interventions.ts) | Resolves spray coverage efficacy, drift, repair, prescription, and REI entry. |
| [crop-nutrients.ts](./crop-nutrients.ts)                     | Applies crop nutrient uptake and settles harvest export/residue return.                                                                                                                     |
| [crop-operations.ts](./crop-operations.ts)                   | Applies crop lifecycle and fertilizer work-order effects.                                                                                                                                   |
| [crop-quality.ts](./crop-quality.ts) | Grades potato, sugar-beet, and alfalfa quality outcomes. |
| [crop-valuation.ts](./crop-valuation.ts)                     | Estimates crop-stand value from yield potential and market inputs.                                                                                                                          |
| [crop-zones.ts](./crop-zones.ts) | Tracks per-zone multicrop, phenology, lots, rotations, and GDD targets. |
| [dairy-operations.ts](./dairy-operations.ts) | Models milking yield, cooling, mastitis SCC uplift, dry-off, and cull/dump. |
| [direct-channels.ts](./direct-channels.ts)                   | Prices direct/CSA/food-hub sales from standing, capacity and packing labour.                                                                                                                |
| [drying.ts](./drying.ts)                                     | Calculates grain moisture change, drying, and supported wet-storage limits.                                                                                                                 |
| [ecosystem-markets.ts](./ecosystem-markets.ts) | Manages carbon/water/biodiversity enrolment and credit-unit accounting. |
| [effects.ts](./effects.ts)                                   | Defines auditable state effects and deterministic application/hashing helpers.                                                                                                              |
| [elevator.ts](./elevator.ts)                                 | Records grain scale tickets and reconciles delivered quantity and grade.                                                                                                                    |
| [equipment-acquisition.ts](./equipment-acquisition.ts)       | Handles machinery acquisition and financed-purchase state changes.                                                                                                                          |
| [events-breadth.ts](./events-breadth.ts) | Computes event magnitude, staging, disclosure, and loss scaling. |
| [events.ts](./events.ts)                                     | Selects, schedules, reveals, and tracks catalogued farm events.                                                                                                                             |
| [evidence.ts](./evidence.ts) | Records exploit evidence rows with no NAV effect. |
| [facade.ts](./facade.ts)                                     | Public engine lifecycle for run creation, restoration, ticking, and snapshots.                                                                                                              |
| [fertilizer.ts](./fertilizer.ts)                             | Converts supported nutrient-basis fertilizer rates into soil N/P/K applications.                                                                                                            |
| [field-history.ts](./field-history.ts) | Maintains bounded crop history and rotation-acceptance checks. |
| [field-zones.ts](./field-zones.ts) | Defines zone types, roll-ups, builders, and validators. |
| [finance-system.ts](./finance-system.ts)                     | Settles recurring financial obligations and updates balances during ticks.                                                                                                                  |
| [finance.ts](./finance.ts)                                   | Executes farm finance actions such as borrowing, repayment, and cash management.                                                                                                            |
| [financial-lifecycle.ts](./financial-lifecycle.ts) | Advances expiry/settlement for market, land, and financial lifecycles. |
| [financial-report.ts](./financial-report.ts) | Builds income, expense, balance-sheet, and cashflow reports. |
| [fsa.ts](./fsa.ts)                                           | Calculates eligibility and payments for farm support programs.                                                                                                                              |
| [food-safety.ts](./food-safety.ts)                           | Runs sale-side residue and foreign-matter tests and lot traceability checks.                                                                                                                |
| [harvest-moisture.ts](./harvest-moisture.ts)                 | Estimates standing-crop moisture from weather and maturity.                                                                                                                                 |
| [harvest.ts](./harvest.ts)                                   | Resolves harvested quantity, quality, nutrient settlement, and field outcomes.                                                                                                              |
| [household-system.ts](./household-system.ts)                 | Tracks household needs and applies recurring effects to the farm.                                                                                                                           |
| [housing-grazing.ts](./housing-grazing.ts) | Models housing, pasture growth, and grazing-day availability. |
| [info-network.ts](./info-network.ts)                         | Models information sources and confidence in farm intelligence.                                                                                                                             |
| [info-sensors.ts](./info-sensors.ts) | Resolves purchasable sensor definitions and noise multipliers. |
| [info-state.ts](./info-state.ts) | Defines bounded info-economy records for scouting and observations. |
| [info-subscriptions.ts](./info-subscriptions.ts) | Defines paid subscriptions and their noise-reduction effects. |
| [input-market.ts](./input-market.ts)                         | Models input availability, supplier pricing, and product orders.                                                                                                                            |
| [insurance-engine.ts](./insurance-engine.ts)                 | Defines policies and evaluates coverage, premiums, and insured losses.                                                                                                                      |
| [insurance.ts](./insurance.ts)                               | Calculates crop insurance rates, coverage choices, and settlements.                                                                                                                         |
| [labor-system.ts](./labor-system.ts)                         | Advances worker availability and settles labor pay during ticks.                                                                                                                            |
| [labor.ts](./labor.ts)                                       | Defines worker state, skills, availability, pay, and labor costs.                                                                                                                           |
| [labour-management.ts](./labour-management.ts)               | Implements hiring, assignment, training, and dismissal actions.                                                                                                                             |
| [lease-engine.ts](./lease-engine.ts)                         | Defines lease agreements and calculates active terms and obligations.                                                                                                                       |
| [leases.ts](./leases.ts)                                     | Validates and executes land lease actions against parcels and finances.                                                                                                                     |
| [ledger.ts](./ledger.ts)                                     | Maintains accounting balances and validates financial postings.                                                                                                                             |
| [lender.ts](./lender.ts)                                     | Calculates lender exposure, collateral limits, and borrowing capacity.                                                                                                                      |
| [lifecycle-chains.ts](./lifecycle-chains.ts) | Maps lifecycle duties to tools, time, and consequences. |
| [livestock-breeding.ts](./livestock-breeding.ts) | Checks breeding readiness and advances gestation/calving/culling. |
| [livestock-cohorts.ts](./livestock-cohorts.ts) | Defines cohort/individual truth behind `livestock.detail` with caps. |
| [livestock-depth.ts](./livestock-depth.ts) | Reference helpers for body condition, heat stress, and depth reads. |
| [livestock-detail-tick.ts](./livestock-detail-tick.ts) | Advances per-head detail-gated herd tick. |
| [livestock-disease.ts](./livestock-disease.ts) | Advances disease, vaccination, quarantine, and recovery. |
| [livestock-genetics.ts](./livestock-genetics.ts) | Evaluates EPDs, inbreeding, and mating recommendations. |
| [livestock-growth.ts](./livestock-growth.ts) | Applies species growth curves and age-class transitions. |
| [livestock-health.ts](./livestock-health.ts) | Records treatments, withdrawal clocks, and sale eligibility. |
| [livestock-husbandry.ts](./livestock-husbandry.ts) | Handles parasites, feet, flies, precision, standstill, disposal, and shearing. |
| [livestock-movements.ts](./livestock-movements.ts) | Appends premises/movement paperwork records. |
| [livestock-nutrition.ts](./livestock-nutrition.ts) | Evaluates mineral status, colostrum, and supplementation. |
| [livestock-processing.ts](./livestock-processing.ts) | Settles auction and processor delivery sales. |
| [livestock-ration.ts](./livestock-ration.ts) | Formulates multi-input rations, broiler phases, TMR, and hazards. |
| [livestock-reportable.ts](./livestock-reportable.ts) | Orders reportable standstill and depopulation holds. |
| [livestock-reserves.ts](./livestock-reserves.ts) | Tracks reserve quality, freezing, drift, and mortality. |
| [livestock-welfare.ts](./livestock-welfare.ts) | Computes the 0..100 welfare index and welfare bands. |
| [livestock.ts](./livestock.ts)                               | Simulates animal health, feeding, reproduction, and product output.                                                                                                                         |
| [commercial-helpers.ts](./commercial-helpers.ts)             | Shared calculations for contractor rates, grain fees, resale, and upkeep.                                                                                                                   |
| [operational-rule-helpers.ts](./operational-rule-helpers.ts) | Shared calculations for work-order recovery, force majeure, waste collection, and transaction rules.                                                                                        |
| [manure-application.ts](./manure-application.ts)             | Converts provisional species manure profiles and incorporation methods into first-year soil N/P/K inputs.                                                                                   |
| [manure-management.ts](./manure-management.ts)               | Calculates CFO animal-unit capacity and provisional Iowa MMP applicability/fee quotes.                                                                                                      |
| [machinery-system.ts](./machinery-system.ts)                 | Applies recurring machinery wear, maintenance, and operating costs.                                                                                                                         |
| [machinery.ts](./machinery.ts)                               | Calculates machine operation, fuel use, wear, repair, and condition changes.                                                                                                                |
| [market-sale-paths.ts](./market-sale-paths.ts)               | Classifies sale routes and their settlement behavior.                                                                                                                                       |
| [market-system.ts](./market-system.ts)                       | Advances market conditions and recurring market-side settlements.                                                                                                                           |
| [marketing-contracts.ts](./marketing-contracts.ts)           | Creates and settles crop marketing contracts and deliveries.                                                                                                                                |
| [marketing-plan.ts](./marketing-plan.ts) | Records marketing plans and grades coherence. |
| [markets.ts](./markets.ts)                                   | Generates market conditions and executes price and sale calculations.                                                                                                                       |
| [memory.ts](./memory.ts)                                     | Defines bounded, schema-checked agent memory state.                                                                                                                                         |
| [negotiation.ts](./negotiation.ts) | Runs seeded multi-round negotiation with reservation prices and counter-quotes. |
| [non-crop-insurance.ts](./non-crop-insurance.ts)             | Calculates premiums and payouts for non-crop assets.                                                                                                                                        |
| [nutrient-demand.ts](./nutrient-demand.ts)                   | Defines crop nutrient requirements and growth-stage demand curves.                                                                                                                          |
| [nutrient-recommendations.ts](./nutrient-recommendations.ts) | Exposes provisional corn MRTN bands and soybean no-routine-N guidance.                                                                                                                      |
| [nutrient-timing.ts](./nutrient-timing.ts) | Gates fall anhydrous timing, wet-loss retention, and rescue-N rules. |
| [observe.ts](./observe.ts)                                   | Builds agent-visible farm observations and counter deltas.                                                                                                                                  |
| [options.ts](./options.ts) | Prices and settles options positions and expiries. |
| [pests.ts](./pests.ts)                                       | Models pest pressure, crop risk, and pest-control effects.                                                                                                                                  |
| [phenology.ts](./phenology.ts)                               | Tracks crop growth stages, development, and daily quality exposure.                                                                                                                         |
| [physics.ts](./physics.ts)                                   | Estimates field-operation capacity, travel, duration, and machine requirements.                                                                                                             |
| [programs.ts](./programs.ts)                                 | Validates farm-program applications, eligibility, and benefits.                                                                                                                             |
| [property-tax.ts](./property-tax.ts)                         | Estimates parcel property taxes from assessed values and the farm calendar.                                                                                                                 |
| [reputation.ts](./reputation.ts) | Tracks the 0..100 counterparty reputation graph and price multipliers (non-NAV). |
| [run-config.ts](./run-config.ts) | Resolves difficulty/observability into opening spatial and livestock-detail config. |
| [safety-system.ts](./safety-system.ts)                       | Runs recurring safety-risk and incident processing.                                                                                                                                         |
| [safety.ts](./safety.ts)                                     | Evaluates safety risks and mitigation effects for farm work.                                                                                                                                |
| [scenario.ts](./scenario.ts)                                 | Builds and validates the canonical opening farm state from catalogs.                                                                                                                        |
| [scoring.ts](./scoring.ts)                                   | Computes farm viability, NAV, bankruptcy, and outcome measures.                                                                                                                             |
| [scouting.ts](./scouting.ts) | Prices paid scouting visits and resolves history/noisy reads. |
| [season-seed.ts](./season-seed.ts) | Commits and verifies operator season seeds and commitments. |
| [soil-grading.ts](./soil-grading.ts) | Applies soil-class yield multipliers, compaction, grading, and stone damage. |
| [soil.ts](./soil.ts) | Models soil water, nutrients, trafficability, and daily changes. |
| [soil-test.ts](./soil-test.ts)                               | Measures provisional soil-test analytes, builds low-confidence texture priors, assesses sampling reliability, calculates nitrate credits, and interpolates precision-grid samples with IDW. |
| [soil-variable-rate.ts](./soil-variable-rate.ts) | Builds VRT prescriptions and management zones from soil tests. |
| [spatial-nutrients-spray-health.ts](./spatial-nutrients-spray-health.ts) | Applies zone/cell overloads for nutrients, spray over-rate, and crop health. |
| [specialty-contracts.ts](./specialty-contracts.ts)           | Creates and settles specialty-crop contracts.                                                                                                                                               |
| [storage-logistics.ts](./storage-logistics.ts)               | Manages inventory movement, storage capacity, and logistics calculations.                                                                                                                   |
| [strip-trials.ts](./strip-trials.ts) | Prices and settles variety strip trials. |
| [supply-shocks.ts](./supply-shocks.ts) | Applies fuel/input/parts/grid/bridge/well/broadband supply shocks. |
| [systems.ts](./systems.ts)                                   | Assembles the canonical ordered set of tick systems.                                                                                                                                        |
| [task-assignments.ts](./task-assignments.ts) | Scores chore delegation reliability and task-kind specs. |
| [tax.ts](./tax.ts)                                           | Calculates farm tax liabilities and payment amounts.                                                                                                                                        |
| [tick.ts](./tick.ts)                                         | Advances the clock, runs systems in canonical order, and checks invariants.                                                                                                                 |
| [tile-drainage.ts](./tile-drainage.ts) | Installs tile, drains wet spots, and manages waterways. |
| [timing-curves.ts](./timing-curves.ts) | Applies planting-date yield factors and weather-damage curves. |
| [transaction-friction.ts](./transaction-friction.ts) | Applies buy/sell round-trip frictions for machine flips. |
| [upkeep.ts](./upkeep.ts)                                     | Estimates and applies recurring maintenance reserves and costs.                                                                                                                             |
| [varieties.ts](./varieties.ts) | Resolves varieties, maturity, traits, and strip-trial ranking. |
| [verification.ts](./verification.ts) | Defines dig/coverage/loss verification checks. |
| [waste-system.ts](./waste-system.ts)                         | Applies scheduled waste collection and settlement.                                                                                                                                          |
| [water-rights.ts](./water-rights.ts) | Evaluates water rights, wells, energy limits, and irrigation support. |
| [weather.ts](./weather.ts)                                   | Generates deterministic daily and field-local weather from run coordinates.                                                                                                                 |
| [wellbeing-system.ts](./wellbeing-system.ts)                 | Computes household well-being from health, needs, and farm conditions.                                                                                                                      |
| [yield.ts](./yield.ts)                                       | Calculates crop yield potential and realized harvest output.                                                                                                                                |
| [zone-observability.ts](./zone-observability.ts) | Provides paginated zone/grid/herd reads plus NAV readers. |
| [scheduler/](./scheduler/README.md)                          | Work-order scheduling, resource capacity, and execution lifecycle.                                                                                                                          |
| [state/](./state/README.md)                                  | Shared aggregate state types, invariants, and NAV calculations.                                                                                                                             |

## Plan alignment and progress

The engine implements the state, effect, system, and tick architecture in [Plan 17 §4](../../../plans/17-implementation-spec.md), with canonical behavior frozen by [Plan 24](../../../plans/24-canonical-spec.md). Its domain surface spans Plans 04–11 and milestones M3–M9 in [Plan 18](../../../plans/18-programming-todo-plan.md).

Implementation is incremental, not a claim that every planned mechanic is complete or calibrated. Plan 18 records complete acceptance for several core state, scheduler, persistence, and deterministic-run slices, while agronomy, grain handling, markets, apiary behavior, scoring, and full benchmark orchestration retain explicit partial work. Use that tracker and the realism register rather than inferring completion from the presence of a module.

`get_soil_report` now supplies a low-confidence texture prior for fields without completed lab results. It derives static pH, P, K, and organic-matter values from the engine's initial soil profiles; it does not inspect current field nutrient pools, estimate dynamic nitrate/ammonium, or claim a calibrated confidence interval. Soil testing, nutrient calibration, and NMP compliance remain partial.

Completed fertilizer applications are projected once from work-order history for both `get_fertilizer_applications` and annual nitrogen-record filings. `file_report(report_type="application_records")` stores a versioned snapshot for a crop year; `get_nmp_status` exposes whether the snapshot is missing or stale. Only catalogued nitrogen fertilizer products are included, and the annual-record deadline remains unconfigured.

The synthetic fertilizer N plan is voluntary and record-only: filing it charges no fee and enforces no synthetic-N threshold. `apply_manure` uses provisional profiles for swine, feedlot cattle, dairy, and poultry, consumes accumulated herd manure, updates field N/P/K, and retains records exposed by `get_manure_applications`. Liquid profiles assume manure density of 1 kg/L; later organic-N release, spreading costs, machinery/time, legal setbacks, and seasonal restrictions are not modeled. Manure values remain provisional pending source verification. Iowa manure MMP applicability is separate and uses scenario-installed confinement design capacity, not current herd headcount. `get_mmp_status` calculates the strict 500-AU trigger and quotes initial/annual fees, but it does not file plans or charge fees; MMP filing and fee collection remain unimplemented.

Crop phenology now uses each profile's base and upper temperatures with the user-supplied daily GDD formula, divided evenly across the four phase ticks. These temperature values remain low-confidence pending direct source links. Existing maturity targets are retained because the supplied GDD target ranges do not specify a scale compatible with the catalog's °C-day units; photoperiod and full winter-wheat vernalization remain unmodeled.
