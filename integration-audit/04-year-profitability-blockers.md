# 04 — Year-long profitability blockers

Findings P-01…P-09 about whether an AI agent can realistically execute a full 365-day year and end with a higher NAV than it started. This is *not* a claim that the physics cannot produce profit — it is an audit of the shipped, agent-reachable path.

## P-01 — The shipped benchmark explicitly disclaims completeness (High)

**Evidence.** `README.md:3` states "important systems and integrations remain incomplete: FarmBench is not yet a complete playable or scored benchmark"; `:7` says "crop quality and yield factors are intentionally partial and uncalibrated"; `:48` says provider adapters "are not yet integrated into a complete N×M evaluation workflow". `[[crops#Crops and soil#Yield and harvest]]` describes the full stress-factor model; `[[validity#Validity#Calibration and performance]]` describes calibration bands.

**Impact.** There is no authoritative, published statement that a strategy exists which reliably profits over a year. The design intends it (`DRIVER_CALIBRATION_BANDS.standard.survivalistMedianMinRatio = 1.05` at `runner/lifecycle-drivers.ts:245-247`), but the artifacts proving it are not present in the shipped repo.

**Fix.** Publish one reproducible 365-day result artifact (seed set, driver, terminal/holding NAV, outcome) generated in CI, and either close or qualify the README disclaimer. Add a validity gate that fails when no profit-bearing baseline exists.

**Lat.md refs:** `[[crops#Crops and soil#Yield and harvest]]`, `[[validity#Validity#Calibration and performance]]`, `[[validity-evidence#Validity evidence#Baselines]]`.

## P-02 — Default `farmbench run` never calls a farming tool (High)

**Evidence.** `cli/commands/run.ts:19-24,79-82` defaults to `noop_loop`; `runner/dispatcher-scripted.ts:36-115` only invokes `end_phase`/`end_day`. The scripted alternative is `scripted_farm_year` (`:138-160`).

**Impact.** The most discoverable command produces zero agent actions and zero farming decisions. Profitability cannot be observed from the default path.

**Fix.** See F-09: add an explicit AI/`--driver ai` entry and a CI smoke that asserts tool calls occur.

**Lat.md refs:** `[[cli-and-operations#CLI and operations#Command surface]]`, `[[runner-scripts#Scripted runs and runners#Scripted farm driver]]`.

## P-03 — `oracle_partial` is identical to `survivalist`, so its calibration check is unsatisfiable (High)

**Evidence.** `runner/lifecycle-drivers.ts:33-43` declares both ids; `:567-578` routes `scripted_farm_year`, `survivalist`, and **oracle_partial** to the same `runScriptedFarmYears(seed, years, ..., undefined /* prelude */, ...)` call. `oracle_partial`'s description (`:111-116`) admits the oracle hook is "reserved for future forecast access". `runDriverEvaluation` uses the same seed set for every driver (`:472,484-501`). The gate at `:374-391` requires `oracle_partial` to beat `survivalist` by 10–30% (`DRIVER_CALIBRATION_BANDS.oracleAdvantageMin/Max`); with identical implementations the advantage is exactly 0 and the check always fails.

**Impact.** Either the calibration suite is permanently red, or the check is skipped in practice — either way there is no evidence that superior information produces superior profit, which is central to `[[precision-agronomy#Precision agronomy]]` and `[[information-programs#Information, programs, and insurance]]`.

**Fix.**
1. Implement a real oracle prelude (e.g. `set_variable_irrigation`/`record_crop_plan` using hidden-truth-informed timing) so it genuinely beats the baseline, **or**
2. Rename it `survivalist_duplicate` and remove the advantage gate, **or**
3. Make the check compare `oracle_partial` against `scripted_farm_year` only after implementing the hook. Add a test asserting the three driver ids are not byte-identical where their bands differ.

**Lat.md refs:** `[[runner-scripts#Scripted runs and runners#Lifecycle drivers]]`, `[[validity#Validity#Calibration and performance]]`, `[[information-programs#Information, programs, and insurance#Sensors and subscriptions]]`.

## P-04 — The "canonical survivalist driver" described in the README is not separately shipped (Medium)

**Evidence.** `README.md:5` says the scripted driver is "not the full canonical `survivalist` driver". In code, `survivalist` *is* that same script (`lifecycle-drivers.ts:567-578`), and `oracle_partial`/`greedy_leveraged` are thin variants (`:580-592`).

**Impact.** Docs and code disagree about what the reference profitable strategy is, so an agent implementer cannot know which behavior to reproduce or beat.

**Fix.** Pick one definition, make the code and README agree, and record the driver id + seed set + terminal NAV in a published artifact. Update `README.md:5` and `[[runner-scripts#Scripted runs and runners#Lifecycle drivers]]`.

## P-05 — Most profit levers are opt-in seams the agent must discover on its own (High)

**Evidence.** Verified tool-handler-only or observation-only enterprises: value-added processing (`tools/registry/value-added-processing.ts`), diversified enterprises/agritourism/energy/digester (`registry/diversification.ts`), land enterprises (`registry/land-enterprises.ts`), transplants and postharvest lines (`registry/crop-animal-expansion.ts`), scouting/strip trials (`registry/info-value.ts`, `info-economy.ts`), apiary quality, honey grading, shoreline irrigation prescriptions (`registry/imagery.ts`), beneficials, wildlife control, automation assets, shop parts, and conservation programs. Their Night advances *are* wired (see `01`, §4), but only after a tool creates the seam. Observation alerts exist for some (`engine/observe.ts:78-97`) but there is no consolidated "available enterprises / next profitable action" view.

**Impact.** An agent that follows only the obvious plant→harvest→sell loop leaves most documented revenue streams untouched. `[[enterprise-economics#Enterprise economics#Diversified enterprises]]` calls agritourism/energy/biogas "this-year profit enterprises"; they are invisible unless the model already knows to call `offer_agritourism`, `convert_field_to_energy`, etc.

**Fix.**
1. Add a read-only `get_profit_levers` tool (or an `opportunities` section in `Observation`) that lists currently available, enabled enterprises with capital/labour requirements and prerequisite tool names, derived from `activeDomains` + catalog definitions.
2. Emit one high-value alert per unexercised enterprise that is seasonally available (e.g. agritourism in-season, honey extraction window).
3. Keep the anti-exploit rule intact: levers must require real capital/labour, not free NAV.

**Lat.md refs:** `[[tool-catalog#Tool catalog#Crop and animal expansion]]`, `[[enterprise-economics#Enterprise economics#Diversified enterprises]]`, `[[crop-operations#Crop operations#Value-added processing]]`, `[[land-water#Land, leases, and water#Reconsidered land enterprises]]`.

## P-06 — The Night payable wall is automatic but not proactively surfaced (High)

**Evidence.** `finance-system.ts:72+` runs insurance billing, payroll penalty, tax audit, lease rent, property tax, machinery leases, upkeep reserve, interest, settlement sweeps, covenants, theft, and household draw in a fixed order. `get_upcoming_obligations` exists (`tools/registry/finance.ts:725`, `[[finance#Finance and capital#Obligations, tax, and bankruptcy]]`) but must be explicitly called. Bankruptcy is terminal: `runner/invoke-guards.ts:21-29` and `dispatcher.ts:1066-1070` remove all tools; `engine/scoring.ts#bankruptcyReason` forces the liquidation basis.

**Impact.** A model that does not call `get_upcoming_obligations` early can be carried into bankruptcy without a recoverable path, even with positive gross revenue. Cash-flow planning is the difference between profit and terminal failure over a year.

**Fix.**
1. Include a compact `payables` list (next 14 days) and `cashRunwayDays` in every `Observation`, not just when the tool is called.
2. Add a `project_cash_flow` read-only tool using `upcomingObligationItems` + `buildCashFlowReport` (currently `buildCashFlowReport` is in the unused-export baseline at line 75).
3. Emit a critical alert when projected cash goes negative before the next sale window.

**Lat.md refs:** `[[finance#Finance and capital#Obligations, tax, and bankruptcy]]`, `[[finance-night#Night finance internals]]`, `[[tool-catalog#Tool catalog#Money and risk]]`.

## P-07 — Anti-exploit rules mean profit must come from production, not arbitrage (Medium, design constraint)

**Evidence.** `validity/exploits.ts#evaluateExploitBots` enforces a zero-profit margin rule (`MARGIN_RULE_MAX_PROFIT_CENTS`); `ancillary-income.ts#ancillaryDominanceGuard` stops off-farm income dominating the score; `scoring.ts#terminalLiquidationBeatsHolding` forbids profit by liquidation; `[[design-decisions#Design decisions#Gameability resistance]]` documents the intent.

**Impact.** This is correct for benchmark integrity, but it means an agent cannot profit by simple buy/sell or cash-out strategies; reliable profit requires executing the real crop/livestock loops, which in turn depend on F-01/F-02 and D-01/D-02. It also means the `cash_out` driver is intentionally below `survivalist` (`lifecycle-drivers.ts:409-418`).

**Fix.** No rule change. Instead add a "legitimate profit path" regression test: run a scripted full year through the *public tools only* and assert `terminalNavCents > openingNavCents` on the standard ruleset, with all exploit bots still failing.

**Lat.md refs:** `[[design-decisions#Design decisions#Gameability resistance]]`, `[[validity#Validity#Exploits, metamorphic, and counterfactual]]`, `[[scoring#Scoring and benchmark#NAV and outcomes]]`.

## P-08 — No CI evidence of a full-year, tool-driven, profitable run (High)

**Evidence.** `runner/scripted.ts:22` fixes the rotation to `['corn_early','soybean']`; `:115-116` uses only `fields[0]` and `machinery[0]`; `:126-141` requires a single `layer` herd; `:181-625` drives one field's plant/tend/harvest/sell plus layer feed/water/collect. `[[runner-scripts#Scripted runs and runners#Scripted farm driver]]` explicitly calls it "a deterministic crop-and-layer script … for regression inspection", not a profitability proof. `season/human-baseline.ts#CURRICULUM_SCENARIOS` exists but is non-scoring (`[[season-workflows#Season workflows#Pilots and human baselines]]`).

**Impact.** The only shipped year-long driver works one field with two crops; there is no demonstration that a model can manage multiple fields, livestock enterprises, workers, and finance to a profit.

**Fix.**
1. Extend the scripted driver to all starting fields and at least one non-layer enterprise, then publish its terminal NAV band as the reference.
2. Add a CI job `farmbench season --provider scripted --days 365 --model <canonical>` that fails if the run bankrupts or ends below opening NAV.
3. Keep the one-field script as a regression fixture (`golden`) rather than the reference strategy.

**Lat.md refs:** `[[runner-scripts#Scripted runs and runners#Scripted farm driver]]`, `[[season-workflows#Season workflows#Pilots and human baselines]]`, `[[validity-evidence#Validity evidence#Baselines]]`.

## P-09 — Agent-contract defects make a profitable strategy unexecutable even if one exists (Critical, aggregate)

**Evidence.** Chain: F-01 (no signatures) + F-02 (untyped/unvalidated schemas) → a model's `plant_field`, `fertilise_field`, `spray_field`, `harvest_field`, `irrigate_field`, and `delegate_work_order` calls frequently misuse arguments or silently no-op; F-04 → reflection costs the next morning; F-05/F-06 → livestock and harvest tools unusable at critical moments; D-01/D-02 → delegated work lost or reassigned.

**Impact.** This is the decisive blocker: the engine may contain a profitable path, but the agent interface prevents reliable execution of it. Fixing P-09 means closing F-01, F-02, F-04, F-05, F-06, D-01, and D-02 first (see `06-remediation-roadmap.md`).

**Fix.** Treat the P0 bundle as a single acceptance criterion: a scripted-provider, 365-day `farmbench season` run must call at least the core mutation tools successfully, reflect without losing morning rounds, delegate and verify a task, and end solvent with terminal NAV > opening NAV.

**Lat.md refs:** `[[tools#Agent tools]]`, `[[scheduler#Work scheduling]]`, `[[scoring#Scoring and benchmark]]`.

## Profitability blocker matrix

| Blocker | Blocks profit by | Depends on |
|---|---|---|
| P-01/P-04 | No published reference strategy | Artifact + docs |
| P-02/P-08 | No tool-driven year in CI | F-09, driver extension |
| P-03 | No information-advantage evidence | Oracle hook |
| P-05 | Most revenue levers never used | Opportunity view |
| P-06 | Terminal bankruptcy despite gross revenue | Observations |
| P-07 | Arbitrage shortcuts closed by design | Real production loop |
| P-09 | Agent cannot execute the loop | F-01/F-02/F-04/F-05/F-06, D-01/D-02 |
