# 4. Night execution and the advisory trap

## Scope

`runNightAutomations` (default seed `'farmbench'`): does a rule execute only
when a serviced, powered asset exists; does the no-asset path emit
`no_execution_seam` + `AUTOMATION_RULE_ADVISORY` without economic mutation; is
an advisory-only rule honestly recorded as not applied.

## Source trace

Live caller: `createSchedulerSystem` in
`src/farmbench/engine/scheduler/index.ts` invokes
`runNightAutomations(state, completedClock, context.seed)` only when
`completedClock.phase === 'night'`. The function's default seed is
`'farmbench'`; the scheduler threads the run's seed. `runTick` runs the
scheduler system in slot 4 of `CANONICAL_SYSTEM_ORDER`.

Order inside `runNightAutomations`:

1. `advanceInfrastructureNight`, `advanceDrainageNight`,
   `advanceWasteInspectionNight`.
2. `chargeAutomationAnnualMaintenance` (once per asset per crop year, with a
   per-asset `lastMaintenanceYearIndex` stamp and prorated mid-year first
   charge).
3. `chargeAutomationLabourNight` (still-required hands × `DIRECT_LABOUR_CENTS_PER_HOUR`,
   once per farm day via a ledger once-key).
4. Enabled rules.

For a non-irrigation rule (`auto_feeder`):

- Resolve `assetForRule(next, rule.kind, rule.herdId ?? rule.fieldId,
  rule.assetId)`.
- If unresolved: push `{ applied: false, reason: 'no_execution_seam' }` and
  append `AUTOMATION_RULE_ADVISORY`. This mutates only `notices` (and the
  `lastAutomationNight` execution log); inventory, ledger, cash, condition and
  herds are untouched. The message tells the agent whether the matching asset is
  missing, worn out, or ambiguous.
- If resolved but `!powerAvailable(next)` (or the same result via
  `automationLoadWithinBackup`), push `power_unavailable` and emit one
  `POWER_UNAVAILABLE` notice per Night.
- If resolved and powered: `executeAutomationAsset` runs the effect, appends
  its notes, computes `didWork`, and only when `didWork` calls
  `useAutomationAsset` to wear condition by one point. The execution log records
  `applied: outcome.didWork` and `reason:
  asset_executed:auto_feeder:<stillRequired>h_hands_required`.
- A second loop over installed assets records `no_enabled_rule` for any asset
  not bound by an enabled rule, or `power_unavailable` when blocked, so an
  unbound asset never executes.
- `lastAutomationNight` is written when `executions.length > 0`.

Considered whether an advisory rule could be counted as work: `applied` is
`outcome.didWork`, and `didWork` excludes every no-op effect code
(`NO_OP_EFFECT_CODES`, which includes `AUTOMATION_NO_FEED`,
`AUTOMATION_FEED_HELD`, `AUTOMATION_NO_HERD`, etc.) and only treats a changed
state reference or a real note as work. An advisory rule takes the
`no_execution_seam` branch before `applyAutomationEffect` is called. Therefore
advisory-only rules are never recorded as applied.

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| Night-only invocation and default seed `'farmbench'` | source-verified | `scheduler/index.ts#createSchedulerSystem`; `automation.ts#runNightAutomations` |
| Rule executes only with a serviced, bound, powered asset | source-verified | `automation.ts#runNightAutomations`; `automation-assets.ts#assetForRule` |
| Missing asset → `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | source-verified | `runNightAutomations` advisory branch |
| Advisory path changes no economic state | source-verified | branch only appends notices / `lastAutomationNight` |
| `applied` is derived from real work, not from a note | source-verified | `executeAutomationAsset`, `NO_OP_EFFECT_CODES` |
| Execution log persisted to `extendedSystems.lastAutomationNight` | source-verified | end of `runNightAutomations` |

## Judgement

**Pass.** The advisory trap is closed in source: advisory rules are
non-mutating economically and visibly marked `applied:false`; a real
`auto_feeder` run requires a serviced asset bound by an enabled rule and
available power. No runtime probe was run, so the actual Night ordering in a
fixed-seed run is not independently confirmed.

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional
