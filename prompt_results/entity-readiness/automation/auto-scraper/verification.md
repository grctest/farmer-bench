# Verification — auto scraper (rerun3, 2026-11-28)

## Method

Source-first re-derivation by direct reads of current `src/farmbench/**` and `lat.md/**`; no semantic-search API, no `bun test`/full check chain/live provider, no fixed-seed public-dispatcher probe.

## Evidence classes

- **source-verified** — direct read of the current symbol; basis of every finding and resolved item.
- **committed-artifact** — dated prior audit output used for the A-F2 comparison and CHANGELOG evidence.
- **historical** — the prior "worn-out alert names buy_automation" claim, which no longer reproduces.
- **runtime-probed** — none; no runtime success or profitability claimed.

## Verification results

| Area | Current source evidence | Class |
|---|---|---|
| Profile values / caps | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES.auto_scraper` | source-verified |
| Purchase gates / posting | `automation-assets.ts#buyAutomationAsset` | source-verified |
| Rule reachable | `state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS`, `assetForRule` | source-verified |
| Advisory / power / unbound | `automation.ts#runNightAutomations`, `boundAssetIdsForRules` | source-verified |
| 0.6 manure effect | `automation-effects.ts#autoScraping:266` | source-verified |
| Wear/service/worn alert | `automation-assets.ts#useAutomationAsset/#serviceAutomationAsset/#automationAssetConditionAlerts:579` | source-verified (A-F2 resolved) |
| `generatedKwh` schema | `operations.ts:1009` vs `fallbackArgKeysFor('get_power_status')` | source-verified (A-F1) |
| Resale tool absent | grep of `src/farmbench/tools` | source-verified (A-F3) |
| Live alert callers | `operations.ts`, `observe-views.ts` | source-verified |
| Ledger/NAV/invariants | `ledger.ts`, `scoring.ts#automationCapitalCents`, `state/invariants.ts` | source-verified |

## Now-fixed verification

- **A-F2 resolved**: `automationAssetConditionAlerts` now sets `enablingTool:'service_automation'` and reworded message; prior claim is historical/committed-artifact. **source-verified**, no runtime probe.
- Previously resolved items (live alert callers, generated schemas, rule-authoritative docs, annual/nightly upkeep postings) re-verified current. **source-verified**.

## Limits

No runtime evidence; no seed-specific profitability claim; two Low source gaps remain current.

## Renewal verification (2026-11-30)

Renewal re-derived every claim from current source. Exact source reads used: `buyAutomationAsset`, `assetForRule`, `boundAssetIdsForRules`, `useAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoScraping`, `get_automation_status`, `buildObservation`, `assertStateInvariants`; the shared helpers `automation.ts#executeAutomationAsset`, `automation-assets.ts#useAutomationAsset/#sellAutomationAsset/#assetForRule/#boundAssetIdsForRules`, `automation-effects.ts#autoFeed/#autoEggCollection/#autoGrainDrying/#autoIrrigationTuning`, `operations.ts#get_power_status`, `input-schema-fallbacks.ts`, `observe-alerts.ts`, `livestock-cohorts.ts`, `livestock-breeding.ts`, `livestock-disease.ts`, `livestock-reportable.ts`, `dairy-operations.ts`, `species-husbandry.ts`, `animal-enterprises.ts` and `predation.ts` were read/ grepped as relevant. Earlier sections above are **historical**; the renewed status in `findings-and-fixes.md` supersedes any prior open-finding statement. Evidence is **source-verified** only: no live model provider, no fixed-seed public-dispatcher probe, no `bun test`, `lat check` or full check chain was run. Committed artifacts are cited only as dated evidence, not as proof of current behaviour.
