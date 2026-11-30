# Stage 6 — Condition decay and service (auto scraper, rerun3)

Verified current: `useAutomationAsset` wears condition by 1 per executed night; `serviceAutomationAsset` restores to 100 at 240,000¢; `AUTOMATION_SERVICE_DUE_CONDITION_PCT=10` drives alerts; worn-out alert now names `service_automation` (A-F2 resolved). Verdict: fully functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Wear 1/night | `automation-assets.ts#useAutomationAsset` | source-verified | pass |
| Service restore | `serviceAutomationAsset` (240,000¢ from profile) | source-verified | pass |
| Due threshold | `AUTOMATION_SERVICE_DUE_CONDITION_PCT=10` | source-verified | pass |
| Worn alert enabling tool | `automationAssetConditionAlerts:574-583` → `'service_automation'` | source-verified | RESOLVED (A-F2) |

## Full trace

- **Tool/action:** `service_automation`.
- **Handler:** single posting; insufficient funds returns `INSUFFICIENT_FUNDS`.
- **Night:** wear only on real work; alerts published.

## Findings / now-fixed

- **A-F2 resolved**: worn-out alert now names `service_automation`, not `buy_automation`; prior claim is historical/committed-artifact.

## Renewal (current source, 2026-11-30)

**Stage 6 — Condition decay and service (auto scraper, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `boundAssetIdsForRules`, `useAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoScraping`, `get_automation_status`, `buildObservation`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
