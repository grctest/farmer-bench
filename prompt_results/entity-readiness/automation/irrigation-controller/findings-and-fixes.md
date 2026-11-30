# Findings and fixes — irrigation controller (`irrigation_controller`) (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## No findings remain in current source

Every previously reported finding is now fixed in current source. Evidence chain: `AUTO_IRRIGATION_UNIFORMITY_GAIN = 2` and `AUTOMATION_IRRIGATION_TUNED` are live; a proposed `irrigate_run` work order still needs `activate_work_order` to deliver field water. No runtime probe was performed, so no `runtime-probed` claim is made; economic viability is **not verifiable** from source alone.

## Resolved since the prior audit

- **I-F1 (Critical, `autoIrrigationTuning` unreachable at Night) — RESOLVED:** `automation.ts:423-441` resolves the controller via `assetForRule(next, rule.kind, rule.fieldId, rule.assetId)` and calls `executeAutomationAsset` (`:432`); `boundAssetIdsForRules:333-349` no longer skips `irrigation_timer`. `automation-effects.ts:559-560` dispatches `irrigation_controller` to `autoIrrigationTuning`.
- **I-F2 (Medium, ` irrigation_timer` `assetId` ignored) — RESOLVED:** The timer branch now reads `rule.assetId` through `assetForRule` (`automation.ts:424-429`) and guards re-execution with `wornAssets` (`:420,434`).
- **A-F1/A-F2/A-F3 — RESOLVED:** `generatedKwh` schema, `service_automation` enabling tool and live `sellAutomationAsset` are current.

## Verified as current (not findings)

`AUTO_IRRIGATION_UNIFORMITY_GAIN = 2` and `AUTOMATION_IRRIGATION_TUNED` are live; a proposed `irrigate_run` work order still needs `activate_work_order` to deliver field water.
