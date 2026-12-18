# Verification — planting-window farmer

## Method and execution limits

- Read the prompt file `prompts/scenario-prompts/28-planting-window-farmer.md` in
  full, then the design docs: all focus documents named in section 1 of the
  prompt (`crops.md`, `weather.md`, `land-water.md`, `information-programs.md`,
  `finance-night.md`, `crop-operations.md`, `scheduler.md`, `tool-catalog.md`,
  `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `lat.md`,
  `provenance-integrity.md`) plus `README.md`, `CHANGELOG.md`, `simulation.md`,
  `scoring.md`, `invariants.md`, `core-primitives.md`, `error-model.md`,
  `architecture.md`, `state-model.md`, `design-decisions.md`,
  `season-workflows.md`, `engine-support.md`, `precision-agronomy.md`,
  `events-markets.md`, `finance.md` and the scenario-prompt contract.
  `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/` and `deferred/`
  were not read.
- Re-derived findings from current source by direct reads and symbol/caller
  searches. The earlier `agent-readiness*/`, `code-quality*/`, environmental and
  sales audit folders were not used to establish any current status; the only
  prior leads used were the three IDs stated in the prompt itself.
- **No tests or test commands were run** (`bun test`, `npm test`, CI checks, full
  check chain). **No live model/provider/LLM API was invoked.** **No fixed-seed
  public-dispatcher probe was run** — the operator did not authorize it.
  **No source, test, catalog, config or `lat.md/` file was modified**; only the
  markdown report files in this folder were written.

## Evidence-class register

| Class | Meaning | Used for |
|---|---|---|
| **source-verified** | Derived by reading current source symbols and their callers | All stage traces, gate assessments, findings F28-01…F28-05 |
| **committed-artifact** | Dated committed JSON/prose, not proof of today's behavior | `docs/reference/scripted-year-baseline.json` profit figures; changelog statements |
| **historical** | Prior-audit lead preserved by the prompt, re-derived here | V28-01, V28-02, F28-A statuses |
| **runtime-probed** | Executed dispatcher/provider run | **None** — explicitly not re-probed |

## Source inventory (owners actually checked)

Dispatcher/schema: `tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME`,
`#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`,
`#fallbackInputSchema`, `#validationSchemaFor`, `#canonicalizeProviderSchema`;
`runner/dispatcher.ts#invokeTool`, `#invokeToolCore`, `#invokeBatch`;
`runner/tool-validation.ts#validateToolArgs`, `#unsupportedToolArgs`;
`tools/registry-types.ts#normalizeToolArgKeys`, `#TOOL_ARG_ALIASES`;
`tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `#COMMON_TOOL_ARG_KEYS`,
`#TOOL_ARG_KEYS_BY_NAME`.

Registry owners: `tools/registry/observability.ts#observabilityToolEntries`
(`getFieldStatus`, `getFieldMicroclimate`, `getCropGuide`, `getReplantAdvice`);
`tools/registry/observe.ts#observeToolEntries` (`get_weather_forecast`,
`get_insurance_status`); `tools/registry/field-work.ts#fieldWorkToolEntries`
(`plant_field`); `tools/registry/insurance.ts#insuranceToolEntries`
(`enroll_insurance`, `claim_prevented_planting`);
`tools/registry/finance.ts#financeToolEntries` (`file_acreage_report`,
`get_upcoming_obligations`); `tools/registry/scheduler.ts#schedulerToolEntries`
(`activate_work_order`). No duplicate registration or placeholder shadow was
found for these names.

Planting: `tools/registry-work-order-planting.ts#createPlantingWorkOrder`,
`createZonedPlantingWorkOrder`, `markPlantingSeedSettled`,
`replantAssumptionsFor`; `tools/registry-work-orders.ts#maybeActivateCropWorkOrder`,
`#activateCropWorkOrderCore`, `#createTerminateWorkOrder`, `#terminationAllowedFor`;
`tools/registry-work-order-activation.ts#activateOperationWorkOrder`;
`engine/scheduler/work-orders.ts#WorkOrderEffectData`, `#activateWorkOrder`;
`engine/scheduler/index.ts#runScheduler` (seed consumption at bind);
`engine/input-market.ts#consumeSeedInventoryForPlantOrder` (work-order-id marker);
`engine/crop-completion.ts#applyPlantCompletion`, `applyCropWorkOrderCompletion`.

Timing/damage: `engine/timing-curves.ts#calibratedPlantingYieldFactor`,
`#calibratedPlantingSoilTempGate`, `#crustingEmergenceLossFraction`,
`#replantTriggered`, `#floweringHeatYieldFactor`, `#finalPlantingCoverage`,
`#FINAL_PLANTING_VOID_FACTOR`, `#REPLANT_TRIGGERS`,
`#CALIBRATED_PLANTING_WINDOWS`, `#PLANTING_SLOPES`, `#ADVISORY_LOSS_FACTOR_LABELS`,
`#lodgingLossFactor`, `#plantingDateYieldFactor`;
`engine/phenology.ts#createCropStand`, `#gddForDay`, `#stageForGdd`,
`#stageForStandGdd`, `#vernalizationProgress`, `#photoperiodFactor`,
`#dailyQualityProduct`, `#predictedFloweringDayFor`,
`#projectedAnthesisDayPercentiles`, `#frostEscapeProjectionFor`,
`#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `#solarGddModifier`;
`engine/agronomy.ts#createAgronomySystem`, `#quarterlyCropGdd`,
`#evaluateCropKillGates` call site (`:1869`), quality fold (`:2020-2031`);
`engine/crop-kill-gates.ts#evaluateCropKillGates`;
`engine/crop-zones.ts:358-373` (cold-seedbed warning), `:1859-1898` (crusting + replant).

Coverage: `engine/water-rights.ts#frostPlantingGate`, `#FROST_TENDER_CROPS`,
`#frostProtectionOutcome`; `engine/insurance-engine.ts#createInsurancePolicy`,
`#settleDuePreventedPlanting`, `#coverageVoidForFilings` (call sites audited via
`finalPlantingCoverage`), `#preventedPlantingCentsForCrop`,
`#preventedPlantingClaimKey`, `#cropPolicyCoversDay`, `#cropClaimReadiness`;
`engine/programs.ts#filedAcreageFor`, `#acreageReportKey`, `#fsaElectionDayFor`;
`engine/finance/lending-night.ts#settlementSweepsNight:113`;
`engine/finance/insurance-night.ts#insuranceBillingNight`, `#insuranceSettlementNight`.

Observation/durability/scoring: `engine/observe.ts#buildObservation`,
`#ADVISORY_PROJECTION_BASIS`, `#FORECAST_BASIS`, `#MAX_OBSERVED_OPPORTUNITIES`;
`engine/observe-alerts.ts#planting_window` alerts, `#canolaCrustAlertDeadlineRunDay`,
`#publishedForecastBand`, `#noticeEnablingTool`;
`tools/work-order-planning.ts#plantingWindowsForCrop`, `#plantingWindowDeadlines`,
`#deadlineObservation`, `#plantingFrostStandFails`;
`engine/state/invariants.ts#assertStateInvariants`,
`invariants-insurance.ts#assertInsuranceState`,
`invariants-foundation.ts:822-823`; `engine/scoring.ts#computeNav`, `#scoreFarmRun`,
`#FORCED_LIQUIDATION_HAIRCUTS`, `#SCORING_POLICY_HASH`;
`core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`,
`#janDayOfYearFromRunDay`, `#runDayFromJanDayOfYear`, `#absoluteRunDay`;
`core/errors.ts`, `tools/tool-codes.ts` for code taxonomy.

Where a doc named a symbol whose owner moved, the current owner was used: e.g.
`get_replant_advice` is owned by `observability.ts`, flowering heat by
`crop-kill-gates.ts#evaluateCropKillGates` (not a standalone timing-curve caller),
and replant trigger settlement by `crop-zones.ts` (not the advisory tool).

## Resolved since prior audit

The prompt's "Current implementation notes (post-remediation)" are treated as
historical leads only; each was re-derived from current source:

| Prior ID | Claim | Current re-derivation | Status |
|---|---|---|---|
| V28-01 (High) | `createPlantingWorkOrder` accepted a caller `finalPlantingOverride` and stored it in `effectData`, defeating the coverage void | `registry-work-order-planting.ts:1334-1345` (and zoned `:1825-1831`) returns `VALIDATION_ERROR` with `field: 'finalPlantingOverride'` and `reason: 'coverage is derived from published state'` before building `plantEffect` (`:1567-1588`). The argument is never stored on the success path. | **Resolved** (source-verified). Residual settlement/type/invariant read remains as F28-05 (Low), not the original defect. |
| V28-02 (High) | `get_replant_advice` trusted caller `plantingDay` / `rainMmLast48h` | `observability.ts#getReplantAdvice:2752` reads `stand?.plantingDay`; `:2769-2772` reads `stand?.crustRain48hMm`; caller keys are collected into `ignoredArgs` (`:2753-2756,2805-2807`) and never used in the trigger/crust math. | **Resolved** (source-verified). |
| F28-A (Low) | caller `crop` still overrides the persisted stand crop for the trigger table | Re-derived at `observability.ts:2748-2751`: `stringArgAny(input,'crop','cropId','crop_id') || stand?.cropId`. Still open; recorded as F28-01 and ranked High because it can invert a replant decision. | **Still open** (source-verified). |

No prior report existed in the target folder, so no finding IDs or statuses were
carried forward from a file; the three IDs above came only from the prompt.

## Gate-rubric summary by stage

| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled/durable | Repeatable/economical | Verdict |
|---|---|---|---|---|---|---|---|---|
| 1 Orientation | Pass | Pass | Pass | Pass | Pass | Pass (N/A) | Pass | Fully functional |
| 2 Window planning | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Fully functional |
| 3 Planting execution | Pass | Pass | Pass | Pass | Pass | Pass | Partial (F28-02) | Partially functional |
| 4 Damage & replant | Pass | Pass | Pass | Partial (F28-01) | Pass | Pass | Pass | Partially functional |
| 5 Coverage protection | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Fully functional |
| 6 Heat at flowering | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Fully functional |
| 7 Profit | Pass | Pass | Pass | Pass | Pass | Pass | Source-pass / economics not verifiable | Not verifiable |

## Overall verification statement

A source-only audit can establish defects (F28-01…F28-05) and can prove the
365-day horizon arithmetic and the absence of public override routes, but it
**cannot** prove that any dispatcher path succeeds at runtime. No runtime
behavior was re-probed. The overall verdict is **Partially functional** with
technical support partially functional and economic viability **not verifiable**.
Generic reference profitability is explicitly not used as persona evidence.
