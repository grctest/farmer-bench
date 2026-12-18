# Verification and limits — pivot × water-right × field seam

## Persona and scope

- Seed `1`, default ruleset, `standard` opening scenario (`buildStartingState`, field `F-001`, 40 ac, `home_yard` parcel, `FarmState.water` undefined at opening), 365-day horizon.
- Source-first audit through the public tool surface. No code, test, catalog, config or `lat.md/` file was modified; only the eight report markdown files in this folder were written/overwritten.

## Checked (current source)

- Design docs (Section 1 read order): all non-test Markdown directly under `lat.md/` (notably `land-water.md`, `precision-agronomy.md`, `machinery-labor.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`), plus root `README.md` and `CHANGELOG.md`.
- `src/farmbench/engine/water-rights.ts`: `#checkIrrigationFeasibility` (718-859), `#ensureFieldWater`/`#normalizeWater`/`#defaultRight`/`#defaultWell` (196-293), `#wellCapacityMm` (366-384), `#droughtSeverityForState` (393+), `#irrigationVolumeLitres`/`#irrigationEnergyKwh`/`#irrigationEnergyCostCents` (862-908), `#irrigationStageWeight`/`#irrigationWindowAdvice` (931-980), `#pivotUniformityFactor` (987-1005), `#fieldWaterSetbackCheck` (1456+), `#fieldSetbackDistancesFromFeatures` (1503), `#applyIrrigateCompletion` (1726-2090), `#waterPriorityAdvisory` (2140-2166), `#fieldWaterBudgetView` (2173-2257).
- `src/farmbench/engine/variable-irrigation.ts`: `#setVariableIrrigation`, `#settleVariableIrrigation`, `#variableIrrigationFactor`, `#withIrrigationSettlement`, `#MAX_VRI_ZONES` (whole file).
- `src/farmbench/engine/water-operations.ts`: `#servicePivot`, `#PIVOT_SERVICE_GAIN`, `#PIVOT_SERVICE_COST_CENTS`, `#PIVOT_MAINTAINED_UNIFORMITY_PCT`, `#applyReplantFieldCompletion`, `#replantFieldWorkOrderAlias`, `waterOpsAlerts`.
- Tool surface: `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` (whole file), `tools/registry.ts` (`#TOOL_REGISTRY` 844-905, `#providerVisibleTools` 968-970, `#availableToolsForState` 1054-1088, `REQUIRED_TOOL_ARGS` 491-561, `#exportToolSchemas` 1157+), `tools/registry/field-work.ts`, `tools/registry/crop-animal-expansion.ts`, `tools/registry/water.ts`, `tools/registry/water-operations.ts`, `tools/registry/observability.ts`.
- Wiring/callers: `engine/crop-completion.ts#applyCropWorkOrderCompletion` (1738, 1769-1770), `engine/scheduler/index.ts` completion pass (2689), `engine/observe-alerts.ts#fieldDecisionProjection`/`#WATER_REJECTION_SENTENCES`/`#waterRejectionEnablingTool`, `engine/community.ts#waterSetbackGate`, `engine/agronomy-field-weather.ts#blowoutProbabilityForField`, `engine/scoring.ts#waterRightCapitalCents`/`#computeNav`/`#get_nav_breakdown`, `engine/scenario.ts#buildStartingState`, `catalog/data/parcels.json`.
- Repository-wide caller searches: `checkIrrigationFeasibility` (3 call sites), `ensureFieldWater` (4), `assertIrrigationOrderGates` (3), `applyIrrigateCompletion` (definition + crop-completion dispatcher), `fieldWaterBudgetView` (definition + `get_field_status`).
- No repository file outside this output folder was written.

## Not run

- No `bun test`, full check chain, CI gate, harness or model provider invocation (operator forbids tests and live-provider calls).
- No fixed-seed public-dispatcher probe (no explicit operator authorization). Runtime behavior was **not re-probed**; all claims below are static source evidence. Committed artifacts (golden/reference JSON, prior reports) are dated historical leads, not proof of current behavior.
- Therefore technical support is rated **Partially functional** from static evidence and economic viability is **Not verifiable**. A source-only audit can establish a defect or impossibility but cannot claim a dispatcher path succeeds.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage verdicts, traces, and findings (SEAM-01/02/03, WF-01) |
| committed-artifact | none relied on for current status |
| runtime-probed | none (no authorization) |
| historical | Prior report in this folder (`04d291f4c`) and prompt "Current implementation notes (post-remediation)" — cross-checked, not treated as proof |

## Confidence

- High: SEAM-03 (no pivot term in `scoring.ts`), SEAM-02 (no acreage recheck in `applyIrrigateCompletion`), WF-01 (`acres` in `ignoredArgs`), and the view/writer split (Stage 3).
- Medium: SEAM-01 — the gate does commit `feasibility.water` on success (source-verified); whether that lazy right creation is intended design (home-yard/pivot entitlement) or a defect is a product judgment, so it is reported as a Medium hidden-state finding rather than a Critical money-mint. The reachable NAV consequence is documented in the finding.
- Low: economic viability — no authorized fixed-seed run; no seed-1 or reference profitability is assumed.
