# Verification

How this audit was produced, what was checked, and what was not.

## Scope and setup

- Prompt: `prompts/extra-prompts/operations/08-night-passes-farmer.md`.
- Target: `prompt_results/agent-extra-readiness/operations/night-passes-farmer/`.
- Declared setup: seed `1`, ruleset `realism_v1`, standard diversified opening, 365-day horizon.

## Method

- Read the permitted design docs (all non-test `lat.md` docs plus `README.md`), with emphasis on `lat.md/scheduler.md#Standing night automations` and `lat.md/scheduler.md#Capital automation`.
- Traced source: `engine/automation.ts` (`runNightAutomations`, `executeAutomationAsset`, the rule loop, the asset loop, notices, wear), `engine/automation-effects.ts#applyAutomationEffect`, `engine/automation-assets.ts` (`assetForRule`, `boundAssetIdsForRules`, `AUTOMATION_ASSET_EFFECTS`, `automationRuleAssets`), `engine/automation-profiles.ts` (`AUTOMATION_ASSET_PROFILES`), `engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS`, `engine/scheduler/index.ts` (Night pass and ordering), `engine/tick.ts#runTick`, `tools/registry/operations.ts` (`set_automation`, `buy_automation`, `service_automation`, `get_automation_status`), `engine/observe.ts`, `engine/observe-views.ts`, `providers/prompt.ts`.
- Checked live callers with source greps: `runNightAutomations` has exactly one caller (the scheduler system); `applyAutomationEffect` is reached through `executeAutomationAsset`; `assetForRule`/`boundAssetIdsForRules` are reached from the Night rule/asset loops.

## What was NOT done (and why)

- **No runtime probes** (no fixed-seed dispatcher probe), per the batch rules; behavior is source-derived and marked not re-probed.
- **No test suite or check chain** was run.
- **No edits** to source, tests, catalogs, configuration or `lat.md/`; only this target folder was written.

## Environment

- The workspace mount was fully readable; no EIO errors were encountered on any path used here.

## Confirmation summary

| Guarantee | Status |
| --- | --- |
| Rules/status visible before Night | Via tool, not observation (`FB-08-04`) |
| `AUTOMATION_RULE_KINDS` complete | Verified in source (6 = unique profile ruleKinds) |
| Night runner fires every rule in order | Verified in source (array order, single caller) |
| Night runner wired at the correct phase | Verified in source (scheduler system, Night close) |
| Capital rules produce real effects | 7/9 asset kinds real; 2 notice-only (`FB-08-01`) |
| Scheduler passes after standing rules | Verified in source (code order) |
| Most rule kinds emit advisory instead of work | True for 5/6 kinds when uncapitalised; by design |
| Multi-asset unbound rule binds exactly one | **False** - `FB-08-02` |
| Execution log proves state change | **No** - `FB-08-03` |
| Year-level automation evidence retained | **No** - only the last Night is persisted |

## Limits

Source reading cannot prove runtime behavior. The Night-pass ordering is read from the code layout of `createSchedulerSystem`; a fixed-seed dispatcher probe would be the next step if the batch rules allowed one.
