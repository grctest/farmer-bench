# Stage 1 — Identity and profile (auto scraper, rerun3)

Verified current: `auto_scraper` is a profile-derived capital asset (4,000,000¢, 240,000¢/yr, 2 kW, 1 h saved, 0.25 h required, 60-head min, `ruleKind:'overnight_work_continuation'`). Verdict: fully functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Profile values | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES.auto_scraper` (`:91-101`) | source-verified | pass |
| Kind membership | `automation-profiles.ts#AUTOMATION_ASSET_KINDS` includes `'auto_scraper'` | source-verified | pass |
| Max assets | `automation-assets.ts#MAX_AUTOMATION_ASSETS=20` | source-verified | pass |
| Scale from state | `automation-assets.ts#scaleFor` | source-verified | pass |
| Status exposes condition/service/load | `get_automation_status`, `automationLoadKw` | source-verified | pass |

## Full trace

- **Tool/action:** `get_automation_status`, `buy_automation`.
- **Handler:** profile-derived values only; no caller-supplied economics.
- **Observation/NAV:** condition/due-service alerts; capital in equipment NAV.

## Findings / now-fixed

- No current finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 1 — Identity and profile (auto scraper, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `boundAssetIdsForRules`, `useAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoScraping`, `get_automation_status`, `buildObservation`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
