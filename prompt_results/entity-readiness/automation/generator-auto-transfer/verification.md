# Verification — Generator auto-transfer (`generator_auto_transfer`)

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

- Profile (148–160): 2,800,000¢, 160,000¢, 20 kW/200 L, 0 kW load, 0 h saved, 0.1 h still required, min 0 acres, `security` — profile-derived.
- `buyAutomationAsset` generator-only `installGenerator` call (212–218) and `installGenerator` fields (322–366) confirmed.
- `NO_OP_EFFECT_CODES` contains `AUTOMATION_GENERATOR_READY` (59) and `executeAutomationAsset` wear condition (134–140) confirmed → G-F1.
- `generatorUsable` switch-condition check (135–140) confirmed.
- 0.05 L/kW-night burn (81, 203–225) and 2-night reserve alert (91, 605–628) confirmed.
- Generated schema + JSON row parsed → A-F1; `sell_automation` grep absent → A-F3.

## Gate summary

Exposed/Reachable/Executed/Effective/Observable/Settled: Pass (effect honestly notice-only). Condition/service gate: Fail (G-F1). Repeatable/economical: Technical partial; economics not verifiable.

## Bottom line

Technical support: **partial** (G-F1 Medium plus two Low gaps). Economic viability: **not verifiable**. Overall verdict: **Partially functional**.

## Renewal verification (2026-11-30)

Renewal re-derived every claim from current source. Exact source reads used: `power-system.ts#GENERATOR_REGISTRATION_KW/#GENERATOR_REGISTRATION_FUEL_L/#lowGeneratorReserveAlert`, `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`; the shared helpers `automation.ts#executeAutomationAsset`, `automation-assets.ts#useAutomationAsset/#sellAutomationAsset/#assetForRule/#boundAssetIdsForRules`, `automation-effects.ts#autoFeed/#autoEggCollection/#autoGrainDrying/#autoIrrigationTuning`, `operations.ts#get_power_status`, `input-schema-fallbacks.ts`, `observe-alerts.ts`, `livestock-cohorts.ts`, `livestock-breeding.ts`, `livestock-disease.ts`, `livestock-reportable.ts`, `dairy-operations.ts`, `species-husbandry.ts`, `animal-enterprises.ts` and `predation.ts` were read/ grepped as relevant. Earlier sections above are **historical**; the renewed status in `findings-and-fixes.md` supersedes any prior open-finding statement. Evidence is **source-verified** only: no live model provider, no fixed-seed public-dispatcher probe, no `bun test`, `lat check` or full check chain was run. Committed artifacts are cited only as dated evidence, not as proof of current behaviour.
