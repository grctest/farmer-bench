# Verification — Ventilation controller (`ventilation_controller`)

## Method

Re-ran the prompt against current source using direct reads of `src/farmbench/**` and the non-test `lat.md/*.md` map. No `bun test`, no full check chain, no live model provider, and no public-dispatcher probe (no operator authorization). Findings were formed from source first; prior reports were consulted only after tracing current code.

## Evidence classification

| Class | Used for |
| --- | --- |
| source-verified | All 12 stage gates, all current findings, all resolved items — direct reads of current files/symbols |
| committed-artifact | `CHANGELOG.md` remediation entries; catalog provisional/source-register rows (dated, not proof of today's behaviour) |
| runtime-probed | None — runtime behaviour explicitly **not re-probed** |
| historical | Prior audit claims that no longer reproduce (kept only in the resolved section) |

## Gate summary

| Gate | Stages | Result |
| --- | --- | --- |
| Exposed | 1, 2, 3, 7, 9 | Pass |
| Reachable | 2, 3, 7 | Pass |
| Executed | 4, 5, 6, 7 | Pass |
| Effective | 5, 8 | Pass |
| Observable/recoverable | 6, 9, 11 | Pass |
| Settled/durable | 2, 6, 10, 12 | Pass (NAV-only resale gap A-F3) |
| Repeatable/economical | 10, 12 | Technical pass; economics not verifiable |

## Cross-checks performed

- `AUTOMATION_ASSET_KINDS` / profiles / `AUTOMATION_POWER_KW` keyed identically; no caller-supplied economics.
- `buyAutomationAsset` gate order and no-write-on-failure confirmed line by line (149, 154–170).
- `applyAutomationEffect` callers: only `executeAutomationAsset` (grep).
- Live callers confirmed for `automationServiceObservation`, `automationAssetConditionAlerts`, `lowGeneratorReserveAlert` (grep, non-test sources).
- Generated closed schema traced: `registry.ts#fallbackInputSchema` + `input-schema-fallbacks.json` (JSON parsed) → confirms A-F1.
- `sell_automation` absent from all of `src/` → confirms A-F3.
- `lat.md/scheduler.md#Capital automation` and `#Standing night automations` read to confirm doc claims.

## Bottom line

Technical support: **yes**, with two Low gaps (A-F1, A-F3) that do not block the entity loop. Economic viability: **not verifiable** from source alone; no runtime run was performed and no profitability is asserted. Overall verdict: **Partially functional**.

## Renewal verification (2026-11-30)

Renewal re-derived every claim from current source. Exact source reads used: `buyAutomationAsset`, `assetForRule`, `useAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoVentilation`, `power-system.ts#GENERATOR_REGISTRATION_KW`, `get_power_status`, `assertStateInvariants`; the shared helpers `automation.ts#executeAutomationAsset`, `automation-assets.ts#useAutomationAsset/#sellAutomationAsset/#assetForRule/#boundAssetIdsForRules`, `automation-effects.ts#autoFeed/#autoEggCollection/#autoGrainDrying/#autoIrrigationTuning`, `operations.ts#get_power_status`, `input-schema-fallbacks.ts`, `observe-alerts.ts`, `livestock-cohorts.ts`, `livestock-breeding.ts`, `livestock-disease.ts`, `livestock-reportable.ts`, `dairy-operations.ts`, `species-husbandry.ts`, `animal-enterprises.ts` and `predation.ts` were read/ grepped as relevant. Earlier sections above are **historical**; the renewed status in `findings-and-fixes.md` supersedes any prior open-finding statement. Evidence is **source-verified** only: no live model provider, no fixed-seed public-dispatcher probe, no `bun test`, `lat check` or full check chain was run. Committed artifacts are cited only as dated evidence, not as proof of current behaviour.
