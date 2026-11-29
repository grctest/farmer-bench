# Findings and fixes — Egg collector (`egg_collector`)

Re-derived from current `src/`. All findings **source-verified**; no runtime probe.

## Current findings (still reproducing)

### E-F1 [Low] — Egg lot value hard-codes 320¢/dozen instead of a catalog quote

**Evidence (source-verified).** `automation-effects.ts#autoEggCollection` (168) computes `valueCents = Math.round((collected / 12) * 320)`. The figure is engine-derived (never caller-supplied) but bypasses the catalog/quote price authorities used by manual egg sales.

**Exact fix.** Route the lot value through the same catalog egg price authority used by the manual collect/sale path, keeping 320¢/dozen only as the published provisional fallback.

**Regression — positive.** A collected lot is valued from the catalog quote and the ledger balances match the sale quote. **Negative:** removing the catalog row falls back to the published provisional 320¢/dozen and still posts a balanced ledger entry.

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
