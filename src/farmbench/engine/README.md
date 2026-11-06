# Simulation Engine

The engine owns farm state transitions and domain calculations. Systems are composed in a canonical order and run at each simulation phase; tool handlers and provider code are outside this layer. The engine is deterministic on the recorded runtime for a given state, catalog, seed, and addressed RNG coordinates.

## Files

| File | Implemented feature |
| --- | --- |
| [agronomy.ts](./agronomy.ts) | Updates field soil, weather exposure, crop development, nutrient uptake, and pollination quality. |
| [ancillary-income.ts](./ancillary-income.ts) | Calculates recurring revenue from non-crop farm activities. |
| [bees.ts](./bees.ts) | Models colony state, forage, pollination contribution, honey production, and contract reservations. |
| [calibration.ts](./calibration.ts) | Applies equipment calibration adjustments to operating cost and performance calculations. |
| [clock.ts](./clock.ts) | Defines phases, action windows, and crop-year time progression. |
| [commands.ts](./commands.ts) | Runs command parsing, authorization, validation, planning, and effect application. |
| [compliance-system.ts](./compliance-system.ts) | Integrates recurring compliance checks and penalties into simulation ticks. |
| [compliance.ts](./compliance.ts) | Evaluates document, filing, license, label, and regulatory requirements. |
| [coop-system.ts](./coop-system.ts) | Settles recurring cooperative patronage and member obligations. |
| [coop.ts](./coop.ts) | Implements cooperative membership, transactions, and equity calculations. |
| [credit.ts](./credit.ts) | Evaluates credit decisions and financing eligibility. |
| [crop-nutrients.ts](./crop-nutrients.ts) | Applies crop nutrient uptake and settles harvest export/residue return. |
| [crop-operations.ts](./crop-operations.ts) | Applies crop lifecycle and fertilizer work-order effects. |
| [crop-valuation.ts](./crop-valuation.ts) | Estimates crop-stand value from yield potential and market inputs. |
| [drying.ts](./drying.ts) | Calculates grain moisture change, drying, and supported wet-storage limits. |
| [effects.ts](./effects.ts) | Defines auditable state effects and deterministic application/hashing helpers. |
| [elevator.ts](./elevator.ts) | Records grain scale tickets and reconciles delivered quantity and grade. |
| [equipment-acquisition.ts](./equipment-acquisition.ts) | Handles machinery acquisition and financed-purchase state changes. |
| [events.ts](./events.ts) | Selects, schedules, reveals, and tracks catalogued farm events. |
| [facade.ts](./facade.ts) | Public engine lifecycle for run creation, restoration, ticking, and snapshots. |
| [finance-system.ts](./finance-system.ts) | Settles recurring financial obligations and updates balances during ticks. |
| [finance.ts](./finance.ts) | Executes farm finance actions such as borrowing, repayment, and cash management. |
| [fertilizer.ts](./fertilizer.ts) | Converts supported nutrient-basis fertilizer rates into soil N/P/K applications. |
| [fsa.ts](./fsa.ts) | Calculates eligibility and payments for farm support programs. |
| [harvest-moisture.ts](./harvest-moisture.ts) | Estimates standing-crop moisture from weather and maturity. |
| [harvest.ts](./harvest.ts) | Resolves harvested quantity, quality, nutrient settlement, and field outcomes. |
| [household-system.ts](./household-system.ts) | Tracks household needs and applies recurring effects to the farm. |
| [info-network.ts](./info-network.ts) | Models information sources and confidence in farm intelligence. |
| [input-market.ts](./input-market.ts) | Models input availability, supplier pricing, and product orders. |
| [insurance-engine.ts](./insurance-engine.ts) | Defines policies and evaluates coverage, premiums, and insured losses. |
| [insurance.ts](./insurance.ts) | Calculates crop insurance rates, coverage choices, and settlements. |
| [labor-system.ts](./labor-system.ts) | Advances worker availability and settles labor pay during ticks. |
| [labor.ts](./labor.ts) | Defines worker state, skills, availability, pay, and labor costs. |
| [labour-management.ts](./labour-management.ts) | Implements hiring, assignment, training, and dismissal actions. |
| [lease-engine.ts](./lease-engine.ts) | Defines lease agreements and calculates active terms and obligations. |
| [leases.ts](./leases.ts) | Validates and executes land lease actions against parcels and finances. |
| [ledger.ts](./ledger.ts) | Maintains accounting balances and validates financial postings. |
| [lender.ts](./lender.ts) | Calculates lender exposure, collateral limits, and borrowing capacity. |
| [livestock.ts](./livestock.ts) | Simulates animal health, feeding, reproduction, and product output. |
| [m7-helpers.ts](./m7-helpers.ts) | Shared calculations for contractor rates, grain fees, resale, and upkeep. |
| [m7-remaining.ts](./m7-remaining.ts) | Shared calculations for work-order recovery and other advanced rule cases. |
| [machinery-system.ts](./machinery-system.ts) | Applies recurring machinery wear, maintenance, and operating costs. |
| [machinery.ts](./machinery.ts) | Calculates machine operation, fuel use, wear, repair, and condition changes. |
| [market-sale-paths.ts](./market-sale-paths.ts) | Classifies sale routes and their settlement behavior. |
| [market-system.ts](./market-system.ts) | Advances market conditions and recurring market-side settlements. |
| [marketing-contracts.ts](./marketing-contracts.ts) | Creates and settles crop marketing contracts and deliveries. |
| [markets.ts](./markets.ts) | Generates market conditions and executes price and sale calculations. |
| [memory.ts](./memory.ts) | Defines bounded, schema-checked agent memory state. |
| [non-crop-insurance.ts](./non-crop-insurance.ts) | Calculates premiums and payouts for non-crop assets. |
| [nutrient-demand.ts](./nutrient-demand.ts) | Defines crop nutrient requirements and growth-stage demand curves. |
| [observe.ts](./observe.ts) | Builds agent-visible farm observations and counter deltas. |
| [pests.ts](./pests.ts) | Models pest pressure, crop risk, and pest-control effects. |
| [phenology.ts](./phenology.ts) | Tracks crop growth stages, development, and daily quality exposure. |
| [physics.ts](./physics.ts) | Estimates field-operation capacity, travel, duration, and machine requirements. |
| [programs.ts](./programs.ts) | Validates farm-program applications, eligibility, and benefits. |
| [property-tax.ts](./property-tax.ts) | Estimates parcel property taxes from assessed values and the farm calendar. |
| [safety-system.ts](./safety-system.ts) | Runs recurring safety-risk and incident processing. |
| [safety.ts](./safety.ts) | Evaluates safety risks and mitigation effects for farm work. |
| [scenario.ts](./scenario.ts) | Builds and validates the canonical opening farm state from catalogs. |
| [scoring.ts](./scoring.ts) | Computes farm viability, NAV, bankruptcy, and outcome measures. |
| [soil.ts](./soil.ts) | Models soil water, nutrients, trafficability, and daily changes. |
| [specialty-contracts.ts](./specialty-contracts.ts) | Creates and settles specialty-crop contracts. |
| [storage-logistics.ts](./storage-logistics.ts) | Manages inventory movement, storage capacity, and logistics calculations. |
| [systems.ts](./systems.ts) | Assembles the canonical ordered set of tick systems. |
| [tax.ts](./tax.ts) | Calculates farm tax liabilities and payment amounts. |
| [tick.ts](./tick.ts) | Advances the clock, runs systems in canonical order, and checks invariants. |
| [upkeep.ts](./upkeep.ts) | Estimates and applies recurring maintenance reserves and costs. |
| [waste-system.ts](./waste-system.ts) | Applies scheduled waste collection and settlement. |
| [weather.ts](./weather.ts) | Generates deterministic daily and field-local weather from run coordinates. |
| [wellbeing-system.ts](./wellbeing-system.ts) | Computes household well-being from health, needs, and farm conditions. |
| [yield.ts](./yield.ts) | Calculates crop yield potential and realized harvest output. |
| [scheduler/](./scheduler/README.md) | Work-order scheduling, resource capacity, and execution lifecycle. |
| [state/](./state/README.md) | Shared aggregate state types, invariants, and NAV calculations. |

## Plan alignment and progress

The engine implements the state, effect, system, and tick architecture in [Plan 17 §4](../../../plans/17-implementation-spec.md), with canonical behavior frozen by [Plan 24](../../../plans/24-canonical-spec.md). Its domain surface spans Plans 04–11 and milestones M3–M9 in [Plan 18](../../../plans/18-programming-todo-plan.md).

Implementation is incremental, not a claim that every planned mechanic is complete or calibrated. Plan 18 records complete acceptance for several core state, scheduler, persistence, and deterministic-run slices, while agronomy, grain handling, markets, apiary behavior, scoring, and full benchmark orchestration retain explicit partial work. Use that tracker and the realism register rather than inferring completion from the presence of a module.
