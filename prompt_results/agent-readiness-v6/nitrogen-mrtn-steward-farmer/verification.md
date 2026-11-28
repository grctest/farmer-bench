# Verification — nitrogen-MRTN steward farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks).

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/tool-domains.md`
- `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/precision-agronomy.md`, `lat.md/environmental-systems.md`, `lat.md/weather.md`, `lat.md/scheduler.md`
- Root `README.md`, `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY/providerVisibleTools/exportToolSchemas/availableToolsForState`; `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/observe.ts#observeToolEntries` / `#get_corn_mrtn_n_rate_band:654-826` / `get_soybean_nitrogen_guidance:1478` / `get_soil_report`
- `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` / `get_soil_status` / `get_nutrient_status` / `get_nitrogen_balance`
- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` / `soil_test` / `fertilise_field` / `apply_lime`
- `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` / `order_input`
- `src/farmbench/tools/registry/manure.ts#manureToolEntries` / `apply_manure:734`
- `src/farmbench/tools/registry-work-orders.ts:1104-1113` (fertilizer recommendation builder)
- `src/farmbench/engine/nutrient-recommendations.ts#cornMRTNNitrogenBand:140` / `#soybeanNitrogenGuidance:127` / `#cornNitrogenRecommendation:549` / `#authoritativeCreditedNRecommendation:454-472` / `#rotationNitrogenCredits:475` / `#SOYBEAN_NITROGEN_CREDIT_BAND:177` / `#ALFALFA_NITROGEN_CREDIT_BANDS:214`
- `src/farmbench/engine/nutrient-timing.ts#fallAnhydrousAllowed:19` / `#wetSpringRetention:32` / `#wetSpringRetentionFromHistory:88` / `#nitrateCreditDecay:126` / `#splitNitrogenEfficacy:206`
- `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes` / `#cumulativeBetaUptake` / `#betaUptakePeak`
- `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` / `#isFertilizerProductId`
- `src/farmbench/engine/soil.ts#applyNutrients` / `#applyLime` / `#nutrientSufficiency` / `#dailyNitrogenMineralizationKgHa` / `#dailyDenitrificationLossKgHa` / `#nutrientMassBalance:902`
- `src/farmbench/engine/soil-test.ts#createSoilTestRecord` / `#soilTestResultAvailable` / `#soilTestNitrateCredit`
- `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake:187` / `#settleCropNutrientsAtHarvest:336`
- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`
- `src/farmbench/engine/manure-application.ts#calculateManureNutrients:456` / `#manureIncorporationTiming` / `#manureVolatilizationLossFraction`
- `src/farmbench/engine/observe.ts#buildObservation`; `state/invariants.ts#assertStateInvariants`; `scoring.ts#computeNav/#scoreFarmRun`

## Method

Traced `TOOL_REGISTRY` → provider-visible/schema/availability → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants by direct reads. Whole-tree symbol searches confirmed `nitrateCreditDecay` and the credit-band constants have no production callers. The read-tool credit disclosure was re-read after recent commits.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs and root `README.md`/`CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI command or live provider was run.

## Re-status of prior audit findings

- **V29-01 — STILL OPEN (Medium):** nitrate-credit decay still uncalled.
- **V29-02 — SUBSTANTIALLY FIXED (Medium→Low):** read tool now applies nitrate credit and discloses unmodelled credits; final builder rate still not emitted.
- **V29-03 — STILL OPEN (Low):** credit-band constants still dead.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal nutrient mass balance, ledger, NAV and persona profitability are not runtime-probed.
- Manure overlap reachability depends on the recorded opening; not probed.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified. A source-only audit cannot assert dispatcher success or persona profitability.
