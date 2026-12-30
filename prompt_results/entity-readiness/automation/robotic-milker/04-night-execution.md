# 4. Night execution and the advisory trap

## Scope

`runNightAutomations` (default seed `'farmbench'`) runs `set_milking` only when
a serviced, powered asset exists; otherwise it records `no_execution_seam` plus
an `AUTOMATION_RULE_ADVISORY` notice and leaves state unchanged; an advisory
must not be counted as a working loop.

## Stage verdict

**Pass for the execution seam (source-verified).** The rule executes only via a
serviced, powered, rule-bound asset; the advisory path does not mutate state and
reports `applied: false`. The downstream effect defect is reported in stage 5.

## Evidence matrix

| Check | Source | Evidence class | Result |
|---|---|---|---|
| Rule loop runs at Night | `scheduler/index.ts#createSchedulerSystem` (`completedClock.phase === 'night'`) | source-verified | Pass |
| Default seed | `automation.ts#runNightAutomations(..., seed = 'farmbench')` | source-verified | Pass |
| Missing asset → advisory | `runNightAutomations` non-irrigation rule path | source-verified | Pass (`applied: false`, `no_execution_seam`, `AUTOMATION_RULE_ADVISORY`) |
| Worn asset → advisory | same + `assetsForRuleKind` | source-verified | Pass (reason names `service_automation`) |
| Unpowered → refusal | same (`!powerAvailable || !automationLoadWithinBackup`) | source-verified | Pass (`power_unavailable`) |
| Unbound asset idle | `boundAssetIdsForRules` + asset loop | source-verified | Pass (`no_enabled_rule`) |
| Advisory changes no state | only notice append + execution log | source-verified | Pass |

## Full trace

- **Public tool/action**: no direct Night tool; the agent commits
  `set_automation` in Evening (stage 3).
- **Exact schema**: `AutomationRuleState` (`kind`, `herdId`, `assetId`,
  `enabled`, bounded `triggerPct`/`amount`, created date).
- **Registration / availability predicate**: scheduler system runs at the tick
  completing the `night` phase (`CANONICAL_SYSTEM_ORDER`: `scheduler` before
  `livestock`). `runNightAutomations` is called with `completedClock` and the
  session seed.
- **Handler / engine**: `automation.ts#runNightAutomations`:
  1. runs infrastructure, drainage, waste-inspection, annual-maintenance and
     automation-labour Night passes;
  2. iterates enabled rules. Non-`irrigation_timer` kinds resolve
     `assetForRule(next, rule.kind, rule.herdId ?? rule.fieldId, rule.assetId)`;
  3. if none: records an execution with `applied: false, reason:
     'no_execution_seam'` and appends `AUTOMATION_RULE_ADVISORY` whose text
     distinguishes an unbound serviced asset, a worn-out asset, and no matching
     asset (enabling tools: `set_automation`, `service_automation`,
     `buy_automation`);
  4. if power is unavailable: records `power_unavailable`;
  5. if the asset already ran tonight for another rule: skips with
     `asset_already_executed_tonight`;
  6. otherwise calls `executeAutomationAsset`, which runs
     `applyAutomationEffect` and then `useAutomationAsset` only when the effect
     changed state or emitted a real-work note. `wornAssets` is keyed by asset
     id so one asset wears at most once per Night.
  7. a second loop visits installed assets not bound by any enabled rule and
     records `no_enabled_rule` / `power_unavailable` / runs them when bound.
- **Scheduler / Night caller**: `scheduler/index.ts#createSchedulerSystem` turns
  each non-empty execution into an `AUTOMATION_EXECUTED` notice; the execution
  log is persisted on `extendedSystems.lastAutomationNight`.
- **Persisted state / invariants**: `extendedSystems.lastAutomationNight`
  (`yearIndex`, `day`, `executions[]`) plus notices; `assertAutomation`
  validates the rule list.
- **Observation / alert**: `get_power_status` publishes `lastNightExecutions`;
  the observation automation view publishes `lastNight` and per-asset `lastRun`;
  `get_automation_status` does not (F-03).
- **Ledger / NAV settlement**: no ledger entry for the advisory path. If the
  effect executes, `chargeAutomationLabourNight` may have posted the
  still-required labour charge earlier in the same call (stage 6).
- **Exact source symbols**: `src/farmbench/engine/automation.ts#runNightAutomations`,
  `#executeAutomationAsset`, `#chargeAutomationLabourNight`,
  `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`,
  `src/farmbench/engine/automation-assets.ts#assetForRule`,
  `#boundAssetIdsForRules`, `#assetsForRuleKind`.
- **Evidence class**: `source-verified`.

## Findings

- No additional execution-seam finding. F-01 (stage 5) describes why the
  executed effect does not achieve its intended yield protection.

## Regression scenarios

- Positive: an installed `robotic_milker`, a bound enabled `set_milking` rule
  and grid power produce an execution with `applied: true` and
  `reason: 'asset_executed:robotic_milker:1.5h_hands_required'`.
- Negative: the same rule with no installed asset records `no_execution_seam`
  and an `AUTOMATION_RULE_ADVISORY` notice, and every herd's
  `missedMilkings`/`lastMilkDay` is unchanged; a worn-out asset instead names
  `service_automation` in the advisory.
