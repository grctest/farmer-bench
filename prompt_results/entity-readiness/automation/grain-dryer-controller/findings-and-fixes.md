# Findings and fixes — Grain dryer controller (`grain_dryer_controller`)

Re-derived from current `src/`. All findings **source-verified**; no runtime probe.

## Current findings (still reproducing)

### D-F1 [Low] — Dryer capacity/fuel rate fall back to provisional constants with no `state.dryer`

**Evidence (source-verified).** `automation-effects.ts#autoGrainDrying` (388–393) uses `state.dryer?.capacityBuPerHour ?? PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` and `state.dryer?.fuelLitresPerBu ?? DRYER_FUEL_GALLONS_PER_BU_PER_POINT`. There is no purchase gate on a registered dryer seam (`buyAutomationAsset` checks only scale/cap/cash), so a controller bought on a farm without `state.dryer` still dries at provisional values. The batch math (`planDryerBatch`, `dryerBatchFuelGallons`, `MAX_DRYER_BUSHELS_PER_CALL`, target 15%) is source-authoritative; only the capacity/rate basis is provisional.

**Exact fix.** Gate the drying effect on a registered `state.dryer` (or dryer equipment asset) and emit a specific enabling-tool notice when absent, instead of silently using provisional values.

**Regression — positive.** With a registered dryer, the controller dries at the persisted capacity and fuel rate.

**Regression — negative.** With no dryer seam, the effect returns a specific `AUTOMATION_NO_DRYER` code, leaves moisture and cash unchanged, and names the enabling tool.

### A-F1 [Low] — `get_power_status` exported closed schema omits `generatedKwh`

**Evidence (source-verified).** `operations.ts:1009` reads `generatedKwh`; generated closed `inputSchema` (`registry.ts#fallbackInputSchema` 256–269, built 588–632) uses `input-schema-fallbacks.json#tools["get_power_status"]=["action"]` with `additionalProperties:false`.

**Exact fix.** Add `generatedKwh` to that JSON row or declare via `schemaWithExtraArgs`.

**Regression — positive.** Provider calls with `{generatedKwh:100}` and receives `standaloneSurplus`. **Negative:** unknown key → VALIDATION_ERROR.

### A-F3 [Low] — No cash-resale path for automation capital

**Evidence (source-verified).** `scoring.ts#automationCapitalCents` (220–229) marks capital into one `automation` NAV bucket (588, 672); no `sell_automation` action exists in `src/farmbench/tools`.

**Exact fix.** Add an engine-quoted `sell_automation` handler, or document automation as sunk NAV-only capital in `lat.md/scheduler.md#Capital automation`.

**Regression — positive.** Selling a serviced asset returns condition-scaled residual and removes it from NAV. **Negative:** selling a worn asset returns 0 or a specific no-post refusal.

## Resolved / now-fixed (verified; not counted)

- **Worn-out alert enabling tool (was A-F2 [Medium]).** `automationAssetConditionAlerts` (566–593) now emits both alert kinds with `enablingTool:'service_automation'` (579, 588). Old `buy_automation` wording does not reproduce. [source-verified]
- **"Test-only caller" claim refuted.** Live callers for `automationServiceObservation`/`automationAssetConditionAlerts` (`operations.ts:959–960`, `observe-views.ts:2695`) and `lowGeneratorReserveAlert` (`operations.ts:1039`, `observe-views.ts:2656`). [source-verified]
- **"Empty provider schema" resolved.** `registry.ts` (588–632) injects a generated closed schema; A-F1 is one missing argument, not an empty schema. [source-verified]
- **Rule-layer / labour docs.** `lat.md/scheduler.md#Capital automation` now states unbound assets record `no_enabled_rule` and still-required hands are published; stale claims resolved. [source-verified]
- **Upkeep posting.** `chargeAutomationAnnualMaintenance` + `chargeAutomationLabourNight` called at `automation.ts:390–391`; "no upkeep cost" resolved. [source-verified]
- **Remediation history.** `CHANGELOG.md` (Unreleased) records the readiness waves; dated evidence only. [committed-artifact]
