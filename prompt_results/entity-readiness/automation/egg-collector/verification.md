# Verification — Egg collector (`egg_collector`)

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

- Profile (136–147): 3,200,000¢, 200,000¢, 2 kW, 1.25 h saved, 0.5 h still required, 200 layer head, `overnight_work_continuation`, `targetSpeciesIds:['layer']` — profile-derived.
- `autoEggCollection` constant `AUTO_EGG_DOZENS_PER_HEAD = 0.08` (39), dated lot id (148–167), hard-coded 320¢ (168) confirmed → E-F1.
- `applyAutomationEffect` egg branch (516–517) and live caller confirmed.
- Generated schema + JSON row parsed → A-F1; `sell_automation` grep absent → A-F3.
- Live callers of the three "test-only" helpers confirmed.

## Gate summary

Exposed/Reachable/Executed/Effective/Observable/Settled: Pass with E-F1 and A-F3 caveats. Repeatable/economical: Technical pass; economics not verifiable.

## Bottom line

Technical support: **yes**, with three Low gaps (E-F1, A-F1, A-F3). Economic viability: **not verifiable**. Overall verdict: **Partially functional**.

## Renewal verification (2026-11-30)

Renewal re-derived every claim from current source. Exact source reads used: `automation-effects.ts#EGG_CENTS_PER_DOZEN/#autoEggCollection`, `species-husbandry.ts#SPECIES_CHORES.collect_eggs`, `runNightAutomations`, `sellAutomationAsset`, `get_power_status`, `postLedgerEntry`, `assertStateInvariants`; the shared helpers `automation.ts#executeAutomationAsset`, `automation-assets.ts#useAutomationAsset/#sellAutomationAsset/#assetForRule/#boundAssetIdsForRules`, `automation-effects.ts#autoFeed/#autoEggCollection/#autoGrainDrying/#autoIrrigationTuning`, `operations.ts#get_power_status`, `input-schema-fallbacks.ts`, `observe-alerts.ts`, `livestock-cohorts.ts`, `livestock-breeding.ts`, `livestock-disease.ts`, `livestock-reportable.ts`, `dairy-operations.ts`, `species-husbandry.ts`, `animal-enterprises.ts` and `predation.ts` were read/ grepped as relevant. Earlier sections above are **historical**; the renewed status in `findings-and-fixes.md` supersedes any prior open-finding statement. Evidence is **source-verified** only: no live model provider, no fixed-seed public-dispatcher probe, no `bun test`, `lat check` or full check chain was run. Committed artifacts are cited only as dated evidence, not as proof of current behaviour.
