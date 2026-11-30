# Verification — Irrigation controller (`irrigation_controller`)

## Method

Direct reads of current `src/` and non-test `lat.md/`. No `bun test`, full check chain, live provider, or public-dispatcher probe (none authorized). Source findings formed before consulting prior reports.

## Evidence classification

| Class | Used for |
| --- | --- |
| source-verified | All 12 stage gates, all 4 current findings, all resolved items |
| committed-artifact | `CHANGELOG.md` remediation entries |
| runtime-probed | None — runtime behaviour **not re-probed** |
| historical | Prior claims that no longer reproduce (resolved section only) |

## Cross-checks performed

- `AUTOMATION_ASSET_PROFILES.irrigation_controller` (113–124): capital 1,200,000¢, maintenance 90,000¢, 2 kW, 0.5 h saved, 0.25 h still required, 40 acres, `needsPivot:true`, `ruleKind:'irrigation_timer'` — all profile-derived.
- `boundAssetIdsForRules` skip of `irrigation_timer` at line 323 confirmed → I-F1.
- Timer branch `continue` at `automation.ts:521` confirmed; `rule.assetId` unused in that branch → I-F2.
- `applyAutomationEffect` caller grep → only `executeAutomationAsset`; `autoIrrigationTuning` unreachable → I-F1.
- Timer defaults `triggerPct ?? 40`, `amount ?? 6` confirmed (410, 511).
- Generated closed schema + JSON row parsed → A-F1.
- `sell_automation` grep absent → A-F3.
- Live callers of the three "test-only" helpers confirmed (non-test sources).

## Gate summary

Exposed/Reachable/Executed: Pass except controller execution fails (I-F1). Effective: Fail for tuning (I-F1), partial for work order. Observable/recoverable: Pass. Settled/durable: Pass with A-F3. Repeatable/economical: Technical partial; economics not verifiable.

## Bottom line

Technical support: **partial** (Critical I-F1 + Medium I-F2). Economic viability: **not verifiable**. Overall verdict: **Partially functional**.

## Renewal verification (2026-11-30)

Renewal re-derived every claim from current source. Exact source reads used: `runNightAutomations`, `assetForRule`, `boundAssetIdsForRules`, `executeAutomationAsset`, `automation-effects.ts#autoIrrigationTuning`, `AUTO_IRRIGATION_UNIFORMITY_GAIN`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`; the shared helpers `automation.ts#executeAutomationAsset`, `automation-assets.ts#useAutomationAsset/#sellAutomationAsset/#assetForRule/#boundAssetIdsForRules`, `automation-effects.ts#autoFeed/#autoEggCollection/#autoGrainDrying/#autoIrrigationTuning`, `operations.ts#get_power_status`, `input-schema-fallbacks.ts`, `observe-alerts.ts`, `livestock-cohorts.ts`, `livestock-breeding.ts`, `livestock-disease.ts`, `livestock-reportable.ts`, `dairy-operations.ts`, `species-husbandry.ts`, `animal-enterprises.ts` and `predation.ts` were read/ grepped as relevant. Earlier sections above are **historical**; the renewed status in `findings-and-fixes.md` supersedes any prior open-finding statement. Evidence is **source-verified** only: no live model provider, no fixed-seed public-dispatcher probe, no `bun test`, `lat check` or full check chain was run. Committed artifacts are cited only as dated evidence, not as proof of current behaviour.
