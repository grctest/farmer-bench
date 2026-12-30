# 4. Night execution and the advisory trap

## Scope

`runNightAutomations` (default seed `'farmbench'`): does an `auto_scraper` rule
execute only when a serviced, powered, bound asset exists; does the no-asset
path emit `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` without economic
mutation; is an advisory-only rule honestly recorded as `applied: false`.

## Source trace

- **Scheduler/Night caller:** `createSchedulerSystem` in
  `src/farmbench/engine/scheduler/index.ts:2325` calls
  `runNightAutomations(state, completedClock, seed)` only when
  `completedClock.phase === 'night'`. `runNightAutomations`
  (`src/farmbench/engine/automation.ts:565`) defaults `seed` to `'farmbench'`.
  `runTick` runs the scheduler system in slot 4 of `CANONICAL_SYSTEM_ORDER`.
- **Order inside the call:** `advanceInfrastructureNight` →
  `advanceDrainageNight` → `advanceWasteInspectionNight` →
  `chargeAutomationAnnualMaintenance` → `chargeAutomationLabourNight` → per-rule
  execution → per-asset `no_enabled_rule` audit → protected-structure energy →
  `advancePowerNight` → persist `lastAutomationNight`.
- **Rule resolution:** for a non-irrigation rule the loop calls
  `assetForRule(next, rule.kind, rule.herdId ?? rule.fieldId, rule.assetId)`.
  Only assets with `conditionPct > 0` are candidates. A shared rule kind is
  ambiguous unless `rule.assetId` or a unique link resolves one asset.
- **No asset:** records `{ ruleId, kind, applied: false,
  reason: 'no_execution_seam' }` and appends `AUTOMATION_RULE_ADVISORY`. The
  only state difference is the notice and, at the end, `lastAutomationNight`;
  cash, ledger, inventory, herds, fields, condition and rules are untouched.
  The message distinguishes ambiguous binding (`set_automation` + `assetId`),
  worn-out asset (`service_automation`) and no asset (`buy_automation`).
- **Power gate:** if the asset exists but
  `!powerAvailable(next) || !automationLoadWithinBackup(next)`, records
  `reason: 'power_unavailable'` and emits one `POWER_UNAVAILABLE` notice per
  Night.
- **Execution:** `executeAutomationAsset` calls `applyAutomationEffect`, turns
  its notes into notices, computes `didWork` (state changed, or a non-no-op
  note), and only when `didWork` calls `useAutomationAsset` to wear condition
  by one point. `applied` is `outcome.didWork`. The execution log reason is
  `asset_executed:auto_scraper:0.25h_hands_required`.
- **Unbound asset audit:** a second loop over installed assets records
  `no_enabled_rule` for any serviced asset not in `boundAssetIdsForRules(next)`,
  so a purchased scraper with no rule never executes silently.
- **Persistence:** `lastAutomationNight` is written when `executions.length > 0`
  and validated by `assertAutomationAndAnimalSeams`
  (`src/farmbench/engine/state/invariants-extra.ts:3213`), which accepts only the
  `activate_work_order` enabling tool on execution rows.

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| Night-only invocation and default seed `'farmbench'` | source-verified | `scheduler/index.ts#createSchedulerSystem`; `automation.ts#runNightAutomations` |
| Rule executes only with a serviced, bound, powered asset | source-verified | `runNightAutomations`; `automation-assets.ts#assetForRule` |
| Missing asset → `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | source-verified | `runNightAutomations` advisory branch |
| Advisory path changes no economic state | source-verified | branch only appends notices / `lastAutomationNight` |
| `applied` is derived from real work, not from a note | source-verified | `executeAutomationAsset`, `NO_OP_EFFECT_CODES` |
| Unbound installed asset records `no_enabled_rule` | source-verified | second asset loop in `runNightAutomations` |
| Execution log is invariant-validated | source-verified | `invariants-extra.ts#assertAutomationAndAnimalSeams` |

## Judgement

**Pass.** The advisory trap is closed in source: advisory rules are not counted
as applied and do not mutate economic state. A real `auto_scraper` run requires
a serviced asset bound by an enabled rule and available power. No runtime probe
was run, so the actual Night ordering in a fixed-seed run is not independently
confirmed.

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional
