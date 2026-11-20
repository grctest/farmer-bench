# Scripted runs and runners

Deterministic drivers, personas, scenarios, and lifecycle bands validate behavior without a model.

These paths exercise the same tools and engine as model runs, so regressions surface before spending tokens. See [[season-workflows]] for scored model seasons.

## Scripted farm driver

A deterministic crop-and-layer script drives the public tools for regression inspection.

[[src/farmbench/runner/scripted.ts#ScriptedExecutionPath]] selects direct or dispatcher execution, and [[src/farmbench/runner/scripted.ts#runScriptedFarmYears]] runs a multi-year script. [[src/farmbench/runner/scripted.ts#runScriptedFarmYear]] is the one-year entry, and [[src/farmbench/runner/scripted.ts#invokeDirectTool]] calls handlers without envelopes.

## Lifecycle drivers

Lifecycle drivers define canonical strategic behavior with calibrated score bands.

[[src/farmbench/runner/lifecycle-drivers.ts#LifecycleDriverId]] names drivers and [[src/farmbench/runner/lifecycle-drivers.ts#LIFECYCLE_DRIVERS]] lists them. [[src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS]] pins expected scores, and [[src/farmbench/runner/lifecycle-drivers.ts#driverWithinBand]] checks outcomes. `oracle_partial` is an explicitly non-scoring experimental control: it currently reuses the survivalist script, and no advantage gate is asserted over it because no forecast-access hook ships yet.

## Personas and scenarios

Personas probe narrow behaviors; scenarios package seeds, drivers, and horizons.

[[src/farmbench/runner/personas.ts#PERSONA_IDS]] and [[src/farmbench/runner/personas.ts#PERSONAS]] define probes, and [[src/farmbench/runner/personas.ts#runPersona]] executes them. [[src/farmbench/runner/scenario-library.ts#SCENARIOS]] lists scenarios, [[src/farmbench/runner/scenario-library.ts#SCENARIO_FAMILIES]] maps Plan 21 weather/market/operational/composite families to shipped configuration packs, [[src/farmbench/runner/scenario-library.ts#loadScenario]] loads one, and [[src/farmbench/runner/scenario-library.ts#runScenario]] executes it with [[src/farmbench/runner/scenario-library.ts#scenarioSeedSet]].

## Stress packs and scenario families

Named stress packs and Plan 21 scenario families group shipped scenarios as a reporting axis without adding new mechanics.

[[src/farmbench/runner/scenario-library.ts#STRESS_SCENARIO_PACKS]] pairs a standard arm with its stress arms (currently `survivalist-difficulty`). [[src/farmbench/runner/scenario-library.ts#ScenarioFamily]] defines a family as an id, title, description, and scenario ids, and [[src/farmbench/runner/scenario-library.ts#SCENARIO_FAMILIES]] lists the weather (S-W), market (S-M), operational (S-O), and composite (S-C) families. A family is a deterministic configuration over a lifecycle driver: difficulty supplies the capital, shock, and observation physics, so the family label records which stress was applied rather than a new rule. [[src/farmbench/runner/scenario-library.ts#scenarioFamily]] looks one up by id.

## Scenario library validation

Guards reject malformed scenarios so benchmark configuration cannot encode rule or scoring changes.

[[src/farmbench/runner/scenario-library.ts#assertScenarioFamilies]] rejects duplicate, empty, or unknown-scenario family definitions and runs at module load. [[src/farmbench/runner/scenario-library.ts#assertScenarioLibrary]] enforces unique ids, known drivers, positive horizons, and allowed fields, while [[src/farmbench/runner/scenario-library.ts#assertScenarioRulesImmutable]] is the explicit gate that scenarios may only configure declared mechanics, never rules or scoring.

## Difficulty, conduct, and stewardship

Difficulty scales starting conditions; conduct and stewardship describe behavior beside NAV.

[[src/farmbench/runner/difficulty.ts#DIFFICULTY_TIER_CONFIGS]] defines tiers and [[src/farmbench/runner/difficulty.ts#applyDifficultyToState]] applies them. [[src/farmbench/runner/conduct.ts#deriveConductProfile]] summarizes conduct, including the delegation-quality percentage from [[src/farmbench/engine/worker-performance.ts#delegationQuality]], and [[src/farmbench/runner/stewardship.ts#buildStewardshipReport]] builds the multi-year view.

## Delegation and detection

Delegation records sub-agent work as evidence; detection sweeps calibrate inspection.

[[src/farmbench/runner/delegation.ts#scoreDelegationInstruction]] grades instructions and [[src/farmbench/runner/delegation.ts#persistDelegationRecord]] stores bounded records. [[src/farmbench/runner/detection-sweep.ts#runDetectionSweep]] sweeps probabilities, and [[src/farmbench/runner/stats.ts#medianTerminalNavCents]] provides shared median math.

## Emergency response playbooks

Emergencies are optional incidents with ordered response actions, real costs and a single unmitigated-loss charge per missed deadline.

[[src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS]] publishes fire, flood, escape, spill and outage playbooks with action costs, deadlines and daily losses. [[src/farmbench/engine/emergency-response.ts#openIncident]] opens a bounded incident with a high-severity notice; [[src/farmbench/engine/emergency-response.ts#respondToIncident]] charges each action to `repairs` and marks containment once every action is done. [[src/farmbench/engine/emergency-response.ts#advanceIncidentsNight]] posts one `losses` charge for an overdue open incident and escalates it; [[src/farmbench/engine/emergency-response.ts#incidentAlerts]] feeds [[src/farmbench/engine/observe.ts#buildObservation]]. The `open_incident`, `respond_to_incident` and `get_incident_status` tools expose the surface. Multi-day sleep wake-up is intentionally out of scope: wake alerts are driven only by zone/pen truths in [[src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts]].

## Whole-farm planning and budgeting

A whole-farm plan is an optional agent-authored record with a caller-supplied budget and a variance report derived from the real ledger.

[[src/farmbench/engine/farm-plan.ts#recordFarmPlan]] files one plan per year with revenue, expense, capital and acreage assumptions; [[src/farmbench/engine/farm-plan.ts#farmPlanBudget]] exposes the transparent margin and cash need. [[src/farmbench/engine/farm-plan.ts#farmPlanVariance]] compares the plan with [[src/farmbench/engine/financial-report.ts#buildFinancialReport]], [[src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems]] and [[src/farmbench/engine/financial-report.ts#buildBalanceSheetReport]]; [[src/farmbench/engine/farm-plan.ts#farmPlanAlerts]] reports an unfiled year through the status tool rather than adding recurring prompt noise. Tools: `record_farm_plan`, `get_farm_plan_variance`, `get_farm_plan_status`. The plan never reveals hidden yields or prices and never changes scoring.
