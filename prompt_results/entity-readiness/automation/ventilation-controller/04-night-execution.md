# 04 — Night execution and the advisory trap

## Call path

- **Scheduler/Night caller:** `scheduler/index.ts#createSchedulerSystem.run` invokes `runNightAutomations(state, completedClock, context.seed ?? undefined)` **only** when `completedClock.phase === 'night'`.
- **Engine:** `automation.ts#runNightAutomations(state, clock, seed = 'farmbench', containment?)` — default seed is `'farmbench'`.
- **Order inside the Night pass:** `advanceInfrastructureNight` → `advanceDrainageNight` → `advanceWasteInspectionNight` → `chargeAutomationAnnualMaintenance` → `chargeAutomationLabourNight` → enabled-rule loop → installed-asset loop → `advancePowerNight`.

## Rule loop (non-irrigation rules including `frost_heater`)

For each enabled rule:

1. `asset = assetForRule(next, rule.kind, rule.herdId ?? rule.fieldId, rule.assetId)`.
2. **No asset (absent, unbound-ambiguous, or worn out)** →
   - execution `{ruleId, kind, applied:false, reason:'no_execution_seam'}`;
   - notice code `AUTOMATION_RULE_ADVISORY` whose text distinguishes: serviced asset(s) exist but are unbound (call `set_automation` with `assetId`), matching asset worn out (call `service_automation`), or no matching asset (call `buy_automation`).
3. **Asset found but power unavailable** (`!powerAvailable || !automationLoadWithinBackup`) →
   - execution `{applied:false, reason:'power_unavailable'}`;
   - one `POWER_UNAVAILABLE` notice per Night, `enablingTool: 'refuel_generator'`.
4. **Asset already executed this Night** → `asset_already_executed_tonight` (one wear per asset per Night).
5. Otherwise `executeAutomationAsset(...)` → `applyAutomationEffect(...)`; wear only when `didWork`; execution `{ruleId, kind, applied: didWork, reason:'asset_executed:ventilation_controller:0.25h_hands_required'}`.

## Installed-asset loop

After rules, every installed asset not in `boundAssetIdsForRules(next)` is logged `applied:false, reason:'no_enabled_rule'` and left idle. A bound, powered, serviced asset executes. The rule layer is therefore authoritative: an installed controller with no enabled `frost_heater` rule does nothing.

## Advisory trap check

- A rule with no serviced asset records `reason: 'no_execution_seam'` and `applied: false`; it is **not** counted as a working loop.
- The only state write on the advisory path is the appended `AUTOMATION_RULE_ADVISORY` notice; no inventory, herd, lot, condition, field or cash mutation occurs.
- The scheduler also surfaces each execution as an `AUTOMATION_EXECUTED` notice, so a rejected/advisory rule is visible rather than silently successful.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Called only at Night | `scheduler/index.ts#createSchedulerSystem` | source-verified |
| Default seed `'farmbench'` | `automation.ts#runNightAutomations` | source-verified |
| Advisory on `no_execution_seam` | `automation.ts#runNightAutomations` | source-verified |
| Enabling tool in advisory text | `automation.ts#runNightAutomations` | source-verified |
| Rule-authority idle path | `automation-assets.ts#boundAssetIdsForRules`, `automation.ts#runNightAutomations` | source-verified |
| Wear once per asset per Night | `automation.ts#executeAutomationAsset`, `wornAssets` set | source-verified |

**Stage verdict:** Fully functional (source-verified). Runtime not re-probed.
