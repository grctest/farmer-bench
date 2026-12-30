# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/plan-prompt/automation-02-robotic-milker.md`.

Method: static source verification. Evidence class `source-verified` only —
runtime behaviour was not re-probed. Findings are ranked **Critical / High /
Medium / Low** using the prompt's definitions.

## Open findings

| Id | Severity | Finding | Exact fix | Evidence |
|---|---|---|---|---|
| F-01 | High | `autoMilking` stamps `missedMilkings: 0` and `lastMilkDay`, but the same Night `livestock-tick.ts#advanceHerdForTick` runs after `scheduler` (`CANONICAL_SYSTEM_ORDER`) and recomputes `missed` from `milkingsToday`/`lastMilkingOrdinal`. Any herd that has ever been collected has `milkingsToday` defined, so the stamp is overwritten and `missedMilkingFactor` still cuts yield 15% per missed session while the asset still wears. | In `automation-effects.ts#autoMilking`, stamp the session in the form the tick reads: set `lastMilkingOrdinal` to `dayOrdinal(clock.yearIndex, clock.day)` and, when `herd.milkingsToday !== undefined`, set `milkingsToday` to `herd.milkingsPerDay ?? 2` (or add an explicit robot-completed marker consumed by `advanceHerdForTick`). Also cover the `lastMilkingOrdinal` path in `livestock-tick.ts#advanceHerdForTick` so the Night roll sees the automated sessions. | `automation-effects.ts#autoMilking`; `livestock-tick.ts#advanceHerdForTick` (lines ~1060–1073, ~1826); `dairy-operations.ts#missedMilkingFactor`; `livestock-tick-helpers.ts#productUnitsPerHead` |
| F-02 | Medium | The dairy collect gate (`registry-livestock.ts#collectLivestock`, `hasRobot`) accepts a robotic milker based only on `assetForRule` (condition > 0). It never checks `powerAvailable`, so an unpowered robot still satisfies the parlor prerequisite during a grid outage with no backup; the worn-out refusal also points at `buy_machine` rather than `service_automation`. | In `collectLivestock`, require `assetForRule(state, 'set_milking', herd.id) !== undefined && powerAvailable(state)`; add a power/prerequisite refusal that names `refuel_generator`/`buy_automation`, and point the worn-out robot refusal at `service_automation`. | `tools/livestock/registry-livestock.ts#collectLivestock`; `engine/power-system.ts#powerAvailable` |
| F-03 | Medium | `get_automation_status` does not report the last Night execution; only `get_power_status.lastNightExecutions` and the observation automation slice expose `lastRun`/`lastNight`. An agent using the dedicated status tool cannot tell whether the rule executed, was unbound or was refused. | Add `lastNight: state.extendedSystems?.lastAutomationNight ?? null` and per-asset `lastRun` to `operations.ts#get_automation_status`, reusing the lookup already in `observe-views.ts#projectAutomationView`. | `tools/registry/operations.ts#get_automation_status`; `engine/observe-views.ts#projectAutomationView` |
| F-04 | Low | A `SCALE_NOT_MET` purchase refusal sets `enablingTool: 'get_automation_status'`, which does not resolve the scale gate. | In `operations.ts#buy_automation` map `SCALE_NOT_MET` to `buy_livestock` (or `get_herd_status`), and document the 40-head minimum in the refusal. | `tools/registry/operations.ts#buy_automation` |
| F-05 | Low | `get_automation_status` reports `loadWithinBackup: false` without a resolving tool; `get_power_status`'s top-level `enablingTool` is `settle_power_export`, unrelated to restoring automation power. The next tool (`refuel_generator`) appears only in the transient Night notice. | Add a `powerEnablingTool` (and `buy_automation`/`report_grid_outage` hint) to `get_automation_status` when `loadWithinBackup` is false; only publish `settle_power_export` on `get_power_status` when the surplus quote is in scope, and name `refuel_generator` when `available` is false. | `tools/registry/operations.ts#get_automation_status`, `#get_power_status`; `engine/automation.ts#runNightAutomations` |
| F-06 | Low | Documentation drift: `lat.md/providers.md` says `AUTOMATION_ASSET_WORN_OUT` maps to `buy_automation`; source maps both automation condition codes to `service_automation`. | Correct `lat.md/providers.md` to `service_automation` (source is the single authority). | `lat.md/providers.md`; `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` |
| F-07 | Low | `chargeAutomationLabourNight` bills the profile's `labourHoursStillRequiredPerDay` for every installed asset regardless of condition or power, so a worn-out or unpowered milker keeps charging 1.5 h/day while producing no effect. | In `automation.ts#chargeAutomationLabourNight`, sum only assets that are serviced (`conditionPct > 0`) and powered (`powerAvailable(state)`), or state explicitly in the notice that the charge covers upkeep of the still-required hands. | `engine/automation.ts#chargeAutomationLabourNight`; `engine/automation-assets.ts#automationLabourHoursForState` |

## Resolved / stale prior caveats

| Item | Status | Source |
|---|---|---|
| RM-01: no `set_milking` rule authority | **Resolved** | `AUTOMATION_RULE_KINDS` includes `set_milking`; `set_automation` validates; `runNightAutomations` executes it |
| RM-02: effect is a stamp, not milk production | **Still open (by design)** | `autoMilking` mints no lot; document it as stamp-only (already disclosed in status) |
| RM-03/RM-M1: `autoMilking` stamps dry and zero-head herds and always reports work | **No longer matches source** | `milkableDairyHerd` checks `speciesId`, `head > 0`, and `!dairyDryOffDue(lactationDay)`; unchanged state returns no notes and no wear |
| "automation helper alerts have test-only callers" | **Refuted** | `automationServiceObservation`, `automationAssetConditionAlerts` and `lowGeneratorReserveAlert` are called by live status/observation paths |
| "no resale path" | **Resolved** | `sell_automation` → `sellAutomationAsset` |

## Regression scenarios

### F-01

- **Positive**: with a robotic milker serviced, powered and bound to a lactating
  herd whose `milkingsToday` is defined from an earlier collect, the Night must
  end with `missedMilkings === 0` and the next yield must use
  `missedMilkingFactor(0) = 1`.
- **Negative**: without a bound robot the same day must end with
  `missedMilkings === milkingsPerDay` and lose 15% per missed session.

### F-02

- **Positive**: grid down, no generator, no parlor, serviced robot →
  `manage_livestock action:collect` refuses with a power/prerequisite code and
  `enablingTool` naming `refuel_generator`/`buy_automation`; no milk lot is
  minted.
- **Negative**: grid up (or generator ≥ 6 kW) → the same collect succeeds and
  mints a graded lot.

### F-03

- **Positive**: after a Night execution, `get_automation_status` includes
  `lastNight.executions` (or per-asset `lastRun`) showing `applied: true`.
- **Negative**: with no bound rule, the status shows `no_enabled_rule` for the
  asset and does not report an executed effect.

### F-04 / F-05 / F-07

- **Positive**: `SCALE_NOT_MET` names a scale-growing tool; a false
  `loadWithinBackup` names `refuel_generator`; a worn-out asset does not accrue
  the still-required labour charge.
- **Negative**: with sufficient scale/power/condition, the corresponding
  refusal/charge disappears and the normal path runs.

## Notes

- Prior report contents were replaced: this run re-derives findings from the
  current tree only.
- Runtime probes (fixed-seed dispatcher runs) were not performed in this pass.
- No source, test, catalog, config or `lat.md/` file was modified.

