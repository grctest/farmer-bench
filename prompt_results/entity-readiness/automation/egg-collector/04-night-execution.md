# 04 — Night execution and the advisory trap

## Verdict

**Fully functional** for execution gating and honest advisory reporting. The Night tick runs the rule only through a serviced, bound, powered asset; otherwise it records `no_execution_seam` and an `AUTOMATION_RULE_ADVISORY` notice and applies no production/cash/herd mutation.

## Evidence matrix

| Check | Source | Result | Evidence |
|---|---|---|---|
| Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (system `scheduler`) | calls `runNightAutomations(state, completedClock, seed)` only when `completedClock.phase === 'night'` | source-verified |
| Default seed | `automation.ts#runNightAutomations(state, clock, seed = 'farmbench')` | seed threaded from tick context; default `'farmbench'` | source-verified |
| Rule loop | `runNightAutomations` | iterates enabled rules; `irrigation_timer` handles work orders; all other kinds resolve `assetForRule` | source-verified |
| No serviced asset | rule loop → `applied:false`, `reason:'no_execution_seam'` | appends `AUTOMATION_RULE_ADVISORY` notice; no inventory/cash/herd/ledger change | source-verified |
| Advisory wording names next tool | message: "Buy and service the matching asset with buy_automation", "Service it with service_automation", "Call set_automation with assetId and a distinct ruleId" | prose only; no structured `enablingTool` (EC-F2) | source-verified |
| Not counted as working loop | execution entry `applied:false`; notice emitted; asset not marked as worn; no product lot | the advisory is not silently counted | source-verified |
| Unbound but installed asset | second asset loop (`boundAssetIdsForRules`) | logs `reason:'no_enabled_rule'`; does not execute | source-verified |
| Idempotent per asset per Night | `wornAssets` set | a rule and the asset loop cannot run the same asset twice | source-verified |
| Executed success | execution log `applied:true, reason:'asset_executed:egg_collector:0.5h_hands_required'`; scheduler appends `AUTOMATION_EXECUTED` notice | recorded under `extendedSystems.lastAutomationNight` | source-verified |
| Last-night log | `extendedSystems.lastAutomationNight.{yearIndex,day,executions}` | validated by `state/invariants-extra.ts#assertAutomationAndAnimalSeams` | source-verified |

## Trace

- **Scheduler/Night caller:** `createSchedulerSystem` → `runNightAutomations` at the Night tick only.
- **Handler/engine mutation:** rule resolution → `executeAutomationAsset` → `applyAutomationEffect` → `useAutomationAsset` wear → notice append → `extendedSystems.lastAutomationNight`.
- **Post-Night:** `advancePowerNight` burns generator fuel for a carried outage and closes the Night.
- **Observation/alert:** `lastAutomationNight` projected by `projectAutomationView`; notices appear in `buildObservation.notices` and the observation alert fan-in.
- **Exact symbols:** `runNightAutomations`, `executeAutomationAsset`, `assetForRule`, `assetsForRuleKind`, `boundAssetIdsForRules`, `appendAutomationNotice`.
- **Evidence class:** source-verified.

## Committed evidence

- `tests/unit/automation-fixes-rules.test.ts` (bound rule executes the milking clock; disabled rule does not) and `tests/unit/engine/automation-rules.test.ts` cover the rule/power gating shape. Cited as committed-artifact, not re-run.

## Post-remediation note (2026-12-30)

EC-F2 is implemented (branch-specific advisory `enablingTool`) and EC-F7 is
implemented (the Night power gate tests `powerAvailable` once). Verified by
`tests/unit/engine/egg-collector-readiness.test.ts` ("EC-F2" and "EC-F7"
suites).

