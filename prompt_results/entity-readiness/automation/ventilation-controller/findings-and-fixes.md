# Findings and fixes — ventilation controller (`ventilation_controller`) (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## No findings remain in current source

Every previously reported finding is now fixed in current source. Evidence chain: `autoVentilation` (`automation-effects.ts:302-331`) raises confinement health by 0.5 from persisted herd state; upkeep posting and condition wear are live; `lat.md/scheduler.md#Capital automation` states the rule layer is authoritative. No runtime probe was performed, so no `runtime-probed` claim is made; economic viability is **not verifiable** from source alone.

## Resolved since the prior audit

- **A-F1 (missing `generatedKwh` in exported power schema) — RESOLVED:** `operations.ts:1067` publishes the typed key via `schemaWithExtraArgs`.
- **A-F2 (worn-out alert enabling tool) — RESOLVED:** `automation-assets.ts#automationAssetConditionAlerts` names `service_automation`.
- **A-F3 (no cash resale) — RESOLVED:** `sellAutomationAsset` is live at `operations.ts:932`.

## Verified as current (not findings)

`autoVentilation` (`automation-effects.ts:302-331`) raises confinement health by 0.5 from persisted herd state; upkeep posting and condition wear are live; `lat.md/scheduler.md#Capital automation` states the rule layer is authoritative.
