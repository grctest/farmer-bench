# Findings and fixes — auto scraper (`auto_scraper`) (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## No findings remain in current source

Every previously reported finding is now fixed in current source. Evidence chain: `autoScraping` multiplies persisted herd manure by 0.6 (`automation-effects.ts:272-299`), annual maintenance and still-required labour post through `runNightAutomations`, and unbound assets record `no_enabled_rule`. No runtime probe was performed, so no `runtime-probed` claim is made; economic viability is **not verifiable** from source alone.

## Resolved since the prior audit

- **A-F1 (Low, `generatedKwh` omitted from exported schema) — RESOLVED:** `operations.ts:1067` uses `schemaWithExtraArgs('get_power_status','operations',{generatedKwh:{type:'number',minimum:0}})`. `input-schema-fallbacks.ts:1314` carries the typed key.
- **A-F2 (Medium, worn-out alert told agent to buy a replacement) — RESOLVED:** `automation-assets.ts#automationAssetConditionAlerts` emits both alert kinds with `enablingTool:'service_automation'.
- **A-F3 (Low, no cash-resale path) — RESOLVED:** `automation-assets.ts#sellAutomationAsset` is exported and live at `operations.ts:932`.
- **Stale "empty/partial provider schemas" — RESOLVED:** Generated closed schemas plus `input-schema-fallbacks.ts` handler keys are current.

## Verified as current (not findings)

`autoScraping` multiplies persisted herd manure by 0.6 (`automation-effects.ts:272-299`), annual maintenance and still-required labour post through `runNightAutomations`, and unbound assets record `no_enabled_rule`.
