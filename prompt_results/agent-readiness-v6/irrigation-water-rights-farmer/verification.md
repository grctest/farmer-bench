# Verification — irrigation and water-rights farmer (v6)

**Evidence metadata:** seed `'farmbench'` (`scenario.ts#OPENING_SEED` L313) · rulesetId `'realism_v1'` (`run-config.ts#resolveRunConfig` L233) · opening scenario default `buildStartingState` / registered driver `farm-year-1y` (`scenario-library.ts#SCENARIOS` L78–84) · horizon 365 days / 1,460 ticks / 4 phases · **evidence class: source-verified** throughout. No runtime behavior re-probed; no fixed-seed dispatcher probe; no tests/CI/live provider.

## 1. What was read

**Design docs (read in full):** `lat.md/land-water.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/crop-operations.md`, `lat.md/finance.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/lat.md`, `lat.md/provenance-integrity.md`, root `README.md`, `CHANGELOG.md` (targeted irrigation/VRI/frost grep). The remaining non-test `lat.md/*.md` files were searched for irrigation/water/frost/VRI/fertigation statements (result set reviewed; e.g. `machinery-labor.md`, `validity*.md`, `precision-agronomy.md`, `web-client.md`). `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/` and `deferred/` were not read.

**Source symbols re-derived from current code (symbol-level coverage):**

| Area | Symbols traced | Result |
|---|---|---|
| Registry / schema | `tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`, `#fallbackInputSchema`, `#readToolArgKeys`, `#mutationToolArgKeys`, `#withRequiredArgs`, `#REQUIRED_TOOL_ARGS`, `#validationSchemaFor`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `#TOOL_ARG_KEYS_BY_NAME`, `#COMMON_TOOL_ARG_KEYS`, `#V6_HANDLER_ARG_KEYS`, `#handlerArgSurfaceFor`; `registry-types.ts#normalizeToolArgKeys`, `#TOOL_ARG_ALIASES`; `runner/tool-validation.ts#validateToolArgs`, `#unsupportedToolArgs` | All target tools registered exactly once; F27-02 / F27-07 exposed |
| Water tools | `tools/registry/water.ts#waterToolEntries` (`get_water_status` 103, `buy_water_right` 104, `test_well` 105, `set_field_setbacks` 105.2); `tools/registry/water-operations.ts#waterOpsToolEntries` (105.1, 9 actions); `crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (VRI 146, sensor 146.5, fertigation 147); `field-work.ts#fieldWorkToolEntries` (`irrigate_field` 15.1, `winterise_irrigation`, `plant_field` 11); `field-work-irrigation-gates.ts#assertIrrigationOrderGates` | Advertised actions match handlers; schemas gapped |
| Rights / feasibility | `water-rights.ts#acquireWaterRight`, `#checkIrrigationFeasibility`, `#ensureFieldWater`, `#parcelSupportsIrrigation`, `#wellCapacityMm`, `#irrigationVolumeLitres`, `#irrigationEnergyKwh`, `#irrigationEnergyCostCents`, `#irrigationStageWeight`, `#irrigationWindowAdvice`, `#pivotUniformityFactor`, `#droughtSeverityForState`, `#fieldWaterSetbackCheck`, `#boundedFieldSetback`, `#withFieldSetbacks`, `#resolveWaterCallerInput`, `#WATER_CALLER_INPUT_HANDLING`, `#WATER_OUTLET_OVERRIDE_KEYS`, `#fieldWaterBudgetView`, `#waterPriorityAdvisory` | Catalog-derived price/cap; F27-06 in pure helper |
| Precision | `variable-irrigation.ts#setVariableIrrigation`, `#settleVariableIrrigation`, `#variableIrrigationFactor`, `#withIrrigationSettlement`; `sensor-irrigation.ts#sensorIrrigationAdvice`, `#advanceSensorDriftNight`, `#recalibrateSensor`; `registry-work-orders.ts#createIrrigateWorkOrder`, `#createFertilizerWorkOrder`, `#maybeActivateCropWorkOrder` | F27-01 resolved; atomic rollback verified |
| Night / frost / winter | `water-operations.ts#armFrostProtection`, `#advanceWaterOpsNight`, `#frostHarvestGateForField`, `#servicePivot`, `#setDrainageOutlet`, `#controlledDrainageRetention`, `#waterOpsAlerts`; `water-rights.ts#frostProtectionOutcome`, `#frostPlantingGate`, `#frostGuardActiveOn`, `#winterisationStatus`, `#burstPipeOutcome`, `#clearBurstFromField`, `#pipeBurstIrrigationGate`; `labor-system.ts#createLaborSystem` (calls `advanceWaterOpsNight` at L546), `#runNightDomainPasses`; `crop-completion.ts#applyCropWorkOrderCompletion` | F27-03/04/05/10/12; several doc-named helpers have no external caller |
| Settlement / agronomy | `water-rights.ts#applyIrrigateCompletion`, `#applyWinteriseCompletion`; `yield.ts#etDeficitYieldFactor`, `#WATER_STRESS_KY`, `#waterStressStageFor`, `#kyForCropStage`; `soil.ts#waterStress`, `#isTrafficable`, `#updateSoilWithFlux`; `agronomy.ts#etWaterQualityFactor`, `#etWaterQualityCounterfactual`, `#waterStressKyDiagnostics`; `scoring.ts#waterRightCapitalCents`; `invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState`, `#assertWater`; `state/invariants.ts:210` | F27-08/09/11; chain verified |
| Observation | `observe.ts#buildObservation`, `observe-alerts.ts#fieldDecisionProjection`, `#environmentalReadinessAlerts`, `#WATER_REJECTION_SENTENCES`, `noticeEnablingTool` | F27-04/07 |

## 2. Evidence classification of material claims

- **source-verified** — every finding, every "verified working" item, and all numeric constants in `07-profit.md`. Derived from current files; no execution.
- **committed-artifact (historical only)** — `docs/reference/scripted-year-baseline.json` (seeds 1/2/3, fallback 3) and prior audit folders under `prompt_results/agent-environmental-readiness-v2/`; used as leads, never to establish current status.
- **runtime-probed** — none in this report. The operator forbade tests and a fixed-seed dispatcher probe; runtime behavior was not re-probed. (Read-only registry/schema inspection performed by a helper during the audit is treated as supplementary and is not relied on for any finding; F27-02 and F27-07 are established from `mutationToolArgKeys`/`readToolArgKeys` source alone.)
- **historical** — git commit `2bd5e8f9c` (VRI full-depth change), used only to explain why the prompt's F27-01 note is stale.

## 3. Resolved since prior audit

| Prior claim | Current status | Basis |
|---|---|---|
| **Prompt F27-01** (VRI acreage-weighting charges full mm; half water to two zones) | **Resolved** — full applied depth per zone, effective = depth × factor; charge unweighted. | `variable-irrigation.ts#settleVariableIrrigation` L101–125; `water-rights.ts:1893–1901/1911–1932`; historical git diff |
| Prior winterisation W1 (fee before bind, retry double-charge) | **Still present** — F27-03. | `registry-work-orders.ts:2526` vs `:2583` |
| Prior W3 (winterisation alert on dryland) | **Still present** — F27-04. | `observe-alerts.ts:1275–1293` |
| Prior F3 (burst requires day > 280) | **Still present** — F27-05. | `water-rights.ts:1073/1100` |
| Prior drought F3 (caller drought severity) | **Still present** — F27-06. | `water-rights.ts:689/828` (public paths safe) |
| Prior F1 (servicePivot does not winterise) | **Resolved by disclosure** — description states it and post-day-280 warning redirects; not counted as open. | `registry/water-operations.ts:94/232–244` |
| Prior W2 (spill containment unreachable) | **Not re-derived this audit** — out of the seven-stage trace except as a recovery seam; historical lead only. | prior report |
| Prior F2 (winterisation lens measures soil fertility) | **Not re-probed** — committed artifact would be needed; no lens runtime was authorized. | prior report |

## 4. What source-only audit cannot establish

- Dispatcher success for any specific tool call (schema, idempotency key, round budget, batch behavior) — runtime not re-probed.
- Actual 365-day persona profit, terminal NAV, or seed-1/reference comparability — no simulation run.
- Whether a queued irrigation/fertigation order ever activates on a given seed and weather draw.
- That a specific freeze night arrives before/after day 280 in the committed seed set (weather is seeded and not re-derived here).

## 5. Consistency checks performed

- Every finding in `findings-and-fixes.md` has a file/symbol location, an exact fix, and a positive + negative regression scenario.
- Every stage document carries the evidence metadata block and an evidence matrix plus the complete trace.
- Severity counts agree across `README.md` and `findings-and-fixes.md`: Critical 0 / High 2 / Medium 5 / Low 4 / Resolved 1.
- No source, test, catalog, config, or `lat.md/` file was modified; only files under `prompt_results/agent-readiness-v6/irrigation-water-rights-farmer/` were written.
