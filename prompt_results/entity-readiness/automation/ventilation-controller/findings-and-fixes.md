# Findings and fixes — Ventilation controller (`ventilation_controller`)

Re-derived from current `src/`; no prior report establishes status. Severity: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic/hidden state/material friction), Low (localized schema/doc/helper drift). All findings below are **source-verified**; no runtime probe was run.

## Current findings (still reproducing)

### A-F1 [Low] — `get_power_status` exported closed schema omits `generatedKwh`

**Evidence (source-verified).** `operations.ts#get_power_status` (lines 1009–1015, 1045–1052) reads optional `generatedKwh` and returns a `standaloneSurplus` quote. The provider-facing `inputSchema` is generated at `registry.ts` (588–632) by `fallbackInputSchema` (256–269) with `additionalProperties:false` from `input-schema-fallbacks.json#tools["get_power_status"]`, which is `["action"]` (dry-run may be added for the domain). `generatedKwh` is absent, so a schema-following provider cannot pass it, though dispatch validation accepts it.

**Exact fix.** Add `generatedKwh` to the `get_power_status` row of `input-schema-fallbacks.json` (or declare `schemaWithExtraArgs("get_power_status","operations",{generatedKwh:{type:"number",minimum:0}})` in `operations.ts`).

**Regression — positive.** A provider calls `get_power_status` with `{generatedKwh:100}` and receives a `standaloneSurplus.meteredKwh` quote backed by `standalonePowerSurplusKwh`.

**Regression — negative.** An unknown key such as `generatedKwhBogus` is rejected at the closed-schema boundary with VALIDATION_ERROR.

### A-F3 [Low] — No cash-resale path for automation capital

**Evidence (source-verified).** `scoring.ts#automationCapitalCents` (220–229) marks capital to condition into a single `automation` NAV bucket (588, 620, 672–717). A directory-wide grep finds no `sell_automation` action in `src/farmbench/tools`. Capital is recoverable in NAV only, never as cash.

**Exact fix.** Add an engine-quoted `sell_automation` handler that debits cash and credits `equipment` at the condition-scaled residual and removes the asset record, or explicitly document automation as a sunk NAV-only bucket in `lat.md/scheduler.md#Capital automation`.

**Regression — positive.** Selling a serviced asset returns profile capital less an engine-derived commission and removes it from NAV.

**Regression — negative.** Selling a worn-out asset returns the condition-scaled residual (0) or a specific refusal that posts nothing.

## Resolved / now-fixed (verified against current source; not counted)

- **Worn-out alert enabling tool (was A-F2 [Medium]).** `automation-assets.ts#automationAssetConditionAlerts` (lines 566–593) now emits both `AUTOMATION_ASSET_WORN_OUT` and `AUTOMATION_SERVICE_DUE` with `enablingTool:'service_automation'` and messages saying servicing restores the asset (579, 588). `serviceAutomationAsset` (444–485) still restores 0% → 100%. The old "buy_automation replaces it" defect does not reproduce. [source-verified]
- **"Test-only caller" claim refuted.** `automationServiceObservation`/`automationAssetConditionAlerts` are called by `operations.ts#get_automation_status` (959–960) and `observe-views.ts` (2695); `lowGeneratorReserveAlert` by `operations.ts:1039` and `observe-views.ts:2656`. [source-verified]
- **"Provider schemas are empty closed objects" resolved.** `registry.ts` (588–632) injects a generated closed `inputSchema`; `input-schema-fallbacks.json` carries handler keys for `buy_automation`, `set_automation`, `service_automation`, etc. A-F1 narrows this to one missing argument, not an empty schema. [source-verified]
- **Rule layer authoritative / labour semantics docs.** `lat.md/scheduler.md#Capital automation` now states unbound assets record `no_enabled_rule` and every profile records `labourHoursStillRequiredPerDay`; the stale "continuous without a rule" and "saved labour never used" claims do not reproduce. [source-verified]
- **Upkeep posting.** `chargeAutomationAnnualMaintenance` (383–441) and `chargeAutomationLabourNight` (151–194) are called from `automation.ts#runNightAutomations` (390–391); earlier "no upkeep cost" claims are resolved. [source-verified]
- **Remediation history.** `CHANGELOG.md` (Unreleased) records the readiness waves that wired dead helpers and refreshed schemas. Treated as dated evidence, not proof of current behaviour. [committed-artifact]
