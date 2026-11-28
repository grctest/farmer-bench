# Verification — planting-window farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC). Re-derived by direct reads after `d65e9624` and `b22a8a34`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks).

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`
- `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/land-water.md`, `lat.md/information-programs.md`, `lat.md/finance-night.md`, `lat.md/crop-operations.md`, `lat.md/scheduler.md`, `lat.md/tool-domains.md`
- Root `README.md`, `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `#providerVisibleTools` / `#exportToolSchemas` / `#availableToolsForState`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `src/farmbench/runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` / `#getReplantAdvice:2448-2519` / `get_field_status` / `get_field_microclimate` / `get_crop_guide`
- `src/farmbench/tools/registry/observe.ts#observeToolEntries` / `get_weather_forecast` / `get_insurance_status:1134`
- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` / `plant_field`
- `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` / `enroll_insurance:66` / `claim_prevented_planting:459`
- `src/farmbench/tools/registry/finance.ts#financeToolEntries` / `file_acreage_report:1280`
- `src/farmbench/tools/registry/scheduler.ts#activate_work_order:335` / `#availableToolsForState`
- `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder:988-995,1068`
- `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`
- `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor` / `#calibratedPlantingSoilTempGate` / `#crustingEmergenceLossFraction` / `#replantTriggered` / `#floweringHeatYieldFactor` / `#finalPlantingCoverage:969-979` / `#FINAL_PLANTING_VOID_FACTOR:982`
- `src/farmbench/engine/phenology.ts#createCropStand` / `#gddForDay` / `#stageForGdd` / `#vernalizationProgress` / `#photoperiodFactor` / `#dailyQualityProduct`
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` / `#quarterlyCropGdd`
- `src/farmbench/engine/water-rights.ts#frostPlantingGate` / `#FROST_TENDER_CROPS`
- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (planting fitness `:758-764`, late insurance factor `:768-775`, `combineLossApplied:2217`)
- `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` / `#coverageVoidForFilings`
- `src/farmbench/engine/programs.ts#filedAcreageFor`
- `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`; `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight`
- `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/scoring.ts#computeNav` / `#scoreFarmRun`

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/scoring → invariants by direct source reads and targeted symbol searches. Every prior finding's exact symbol was re-opened. No live caller was inferred from a helper table alone.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs and root `README.md` / `CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI command or live provider was run.

## Re-status of prior audit findings

- **V28-01 — STILL OPEN (High):** caller-supplied override still restores coverage and suppresses the warning.
- **V28-02 — STILL OPEN (Medium):** caller planting day/rain still feed the read-tool what-if verdict.
- **V28-03 — STILL OPEN (Low):** stale ownership citations for coverage tools.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and persona profitability are not runtime-probed.
- Source-derived arithmetic can establish an impossibility (e.g. a bearing period exceeding the horizon), not dispatcher success.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified. A source-only audit cannot assert that any dispatcher path succeeds or that the persona is profitable on a fixed seed.
