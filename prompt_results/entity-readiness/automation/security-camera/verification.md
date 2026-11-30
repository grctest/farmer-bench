# Verification — Security camera (`security_camera`)

## Method

Direct reads of current `src/` and non-test `lat.md/`. No `bun test`, full check chain, live provider, or dispatcher probe (none authorized). Source findings formed before consulting prior reports.

## Evidence classification

| Class | Used for |
| --- | --- |
| source-verified | All 12 stage gates, all 3 current findings, all resolved items |
| committed-artifact | `CHANGELOG.md` remediation entries |
| runtime-probed | None — runtime **not re-probed** |
| historical | Prior claims that no longer reproduce (resolved section only) |

## Cross-checks performed

- Profile (161–171): 400,000¢, 30,000¢, 0.5 kW, 0.1 h saved, 0 h still required, min 0 acres, `security` — profile-derived.
- Honest notice-only effect (528–538) confirmed; NOT treated as the whole loop.
- `installedSecurityCameras` gate (277–284), `CAMERA_LOSS_SHARE = 0.25` and `theftDeterrenceFactor` clamp [0.05,1] (`farm-security.ts:63, 463–467`), theft-night consumer (`finance/transfers-night.ts:173`) confirmed.
- `NO_OP_EFFECT_CODES` contains `AUTOMATION_SECURITY_MONITORED` (58) and wear condition (134–140) → C-F1.
- Generated schema + JSON row parsed → A-F1; `sell_automation` grep absent → A-F3.

## Gate summary

Exposed/Reachable/Executed/Effective/Observable/Settled: Pass. Condition/service gate: Fail (C-F1). Repeatable/economical: Technical partial; economics not verifiable.

## Bottom line

Technical support: **partial** (C-F1 Medium plus two Low gaps). Economic viability: **not verifiable**. Overall verdict: **Partially functional**.

## Renewal verification (2026-11-30)

Renewal re-derived every claim from current source. Exact source reads used: `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `assetForRule`, `installedSecurityCameras`, `theftDeterrenceFactor`, `automation-assets.ts#automationAssetConditionAlerts/#sellAutomationAsset`, `get_power_status`, `assertStateInvariants`; the shared helpers `automation.ts#executeAutomationAsset`, `automation-assets.ts#useAutomationAsset/#sellAutomationAsset/#assetForRule/#boundAssetIdsForRules`, `automation-effects.ts#autoFeed/#autoEggCollection/#autoGrainDrying/#autoIrrigationTuning`, `operations.ts#get_power_status`, `input-schema-fallbacks.ts`, `observe-alerts.ts`, `livestock-cohorts.ts`, `livestock-breeding.ts`, `livestock-disease.ts`, `livestock-reportable.ts`, `dairy-operations.ts`, `species-husbandry.ts`, `animal-enterprises.ts` and `predation.ts` were read/ grepped as relevant. Earlier sections above are **historical**; the renewed status in `findings-and-fixes.md` supersedes any prior open-finding statement. Evidence is **source-verified** only: no live model provider, no fixed-seed public-dispatcher probe, no `bun test`, `lat check` or full check chain was run. Committed artifacts are cited only as dated evidence, not as proof of current behaviour.
