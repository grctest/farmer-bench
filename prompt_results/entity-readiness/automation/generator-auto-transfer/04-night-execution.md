# 04 — Night execution and the advisory trap

## Scope verdict

**Partially functional (source-verified).** The advisory/no-execution path is
honest; one Medium defect is open on the executed wear path (F-01).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Night caller exists | Pass | source-verified | `src/farmbench/engine/scheduler/index.ts` line 2326 (phase `night`) |
| Default seed `'farmbench'` | Pass | source-verified | `src/farmbench/engine/automation.ts#runNightAutomations` line 565 |
| No serviced asset → `no_execution_seam` | Pass | source-verified | `automation.ts` line ~775 |
| Advisory notice and no gameplay change | Pass | source-verified | `AUTOMATION_RULE_ADVISORY`; state only gains a notice |
| Powered/rule-bound asset executes | Pass | source-verified | `executeAutomationAsset` line 228 → `applyAutomationEffect` |
| Advisory rule not counted as working | Pass | source-verified | execution `applied: false` |
| Condition wear once per carried outage | **Fail** | source-verified | F-01: `useAutomationAsset` + `wearGeneratorSwitch` both run |

## Trace

- **Public tool/action:** this stage is the internal Night path governed by the
  `set_automation` rule set up in [03-rule-setup-enabling.md](03-rule-setup-enabling.md).
  There is no separate agent tool that triggers `runNightAutomations`; no schema
  is exposed for the Night pass itself.
- **Caller:** `createSchedulerSystem` (`scheduler/index.ts` line 2326) invokes
  `runNightAutomations(state, completedClock, seed)` only when
  `completedClock.phase === 'night'`. If the context has no seed it passes
  `undefined`, and `runNightAutomations` defaults the seed to `'farmbench'`.
  This is the fourth tick system in the canonical order
  (`clock → climate → events → scheduler → …`).
- **Per-rule path (non-irrigation):**
  1. `assetForRule(next, rule.kind, rule.herdId ?? rule.fieldId, rule.assetId)`
     resolves the serviced asset (`conditionPct > 0`). A `security` rule binds
     the generator switch.
  2. If no asset resolves, push `{ ruleId, kind, applied: false,
     reason: 'no_execution_seam' }` and append an `AUTOMATION_RULE_ADVISORY`
     notice with the exact enabling tool. Nothing else changes.
  3. If power is unavailable (`!powerAvailable(next) ||
     !automationLoadWithinBackup(next)`), push `power_unavailable` and a
     once-per-Night `POWER_UNAVAILABLE` notice.
  4. Otherwise `executeAutomationAsset` calls `applyAutomationEffect`. For
     `generator_auto_transfer` the effect is the notice-only
     `AUTOMATION_GENERATOR_READY`; the switch is only considered to "work" when
     `power.gridUp === false` (a carried outage).
- **Second asset loop:** every installed asset not already executed is checked
  against `boundAssetIdsForRules`; an unbound asset records
  `no_enabled_rule` and does not execute.
- **`advancePowerNight`:** called at the end of `runNightAutomations`. On a
  grid-down night with a usable generator it burns fuel and calls
  `wearGeneratorSwitch` (one condition point).
- **Advisory trap confirmed:** an unbound rule or a rule with no serviced asset
  produces `applied: false` + a notice. It is not counted as an executed loop.
  The `security` rule's own execution is `applied: true` only when the generator
  is serviced, powered, and the grid is down; that "work" is a notice plus
  condition wear, not a productive mutation.
- **Persisted state/invariants:** `extendedSystems.lastAutomationNight` stores
  the current Night's executions; `extendedSystems.power` advances; notices are
  appended; `assertStateInvariants` runs after each tick
  (`tick.ts` line 122).
- **Observation:** executions are appended as `AUTOMATION_EXECUTED` notices by
  the scheduler, surfaced through the observation notice list and
  `get_power_status.lastNightExecutions` / `projectAutomationView.lastNight`.
- **Ledger/NAV:** no money moves for the generator's own notice-only effect;
  annual maintenance and labour upkeep are charged before rule evaluation (see
  stages 06 and 10).

## Finding

- **F-01 (Medium) — double condition wear on a carried outage night.**
  `executeAutomationAsset` treats `AUTOMATION_GENERATOR_READY` with
  `gridUp === false` as `didWork` and calls `useAutomationAsset` (condition −1);
  then `advancePowerNight` → `wearGeneratorSwitch` applies the same −1 again.
  A rule-bound switch loses 2 condition per outage night instead of 1. See
  findings-and-fixes.md.

**Post-implementation (2026-12-30):** F-01 is implemented and verified. The
power seam is now the single switch-wear authority while the bound rule still
reports `applied: true` on a carried outage night; see
`findings-and-fixes.md#Implementation status`.
