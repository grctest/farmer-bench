# Findings and fixes — security camera (`security_camera`) (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## No findings remain in current source

Every previously reported finding is now fixed in current source. Evidence chain: `useAutomationAsset` is called from `automation.ts:164`; `automation-assets.ts#automationAssetConditionAlerts` and `sellAutomationAsset` are exported and live; no runtime probe was performed. No runtime probe was performed, so no `runtime-probed` claim is made; economic viability is **not verifiable** from source alone.

## Resolved since the prior audit

- **C-F1 (Medium, camera condition never decays; deterrence permanent) — RESOLVED:** `automation.ts:153-162` computes `didWork` true for `AUTOMATION_SECURITY_MONITORED` when `monitoredCamera = powerAvailable(state)`, and calls `useAutomationAsset` at `:164`; worn cameras stop being returned by `assetForRule`, so `installedSecurityCameras`/`theftDeterrenceFactor` lose the unit.
- **A-F1/A-F2/A-F3 — RESOLVED:** `generatedKwh` schema, `service_automation` enabling tool and live `sellAutomationAsset` are current.
- **Stale "test-only callers" — RESOLVED:** `automationAssetConditionAlerts` and `lowGeneratorReserveAlert` have live callers in status tools and `observe-views.ts`.

## Verified as current (not findings)

`useAutomationAsset` is called from `automation.ts:164`; `automation-assets.ts#automationAssetConditionAlerts` and `sellAutomationAsset` are exported and live; no runtime probe was performed.
