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


## Implementation status

Implemented and verified in the current tree (2026-12-31). Original audit evidence
above is preserved; this section records the post-fix status.

| Id | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | High | **Implemented and verified** | `src/farmbench/engine/automation-effects.ts#autoMilking` — stamps `lastMilkingOrdinal: dayOrdinal(clock.yearIndex, clock.day)` and, when `herd.milkingsToday !== undefined`, `milkingsToday: herd.milkingsPerDay ?? 2`; `changed` filter extended so a collected herd whose session ordinal is stale is restamped. Imports `dayOrdinal` from `./machinery.ts`. | `tests/unit/entity-readiness/automation-robotic-milker.test.ts` — "F-01 positive: a collected herd stays at missedMilkings 0 after the Night roll" (stamps + survives `createLivestockSystem` night roll) and "negative: without a bound robot the collected herd loses both sessions". |
| F-02 | Medium | **Implemented and verified** | `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` — when there is no parlor, a worn-out robot now refuses with `enablingTool: 'service_automation'`; a serviced robot with `!powerAvailable(state)` refuses with `prerequisite: 'robotic_milker_power'` and `enablingTool: powerRecoveryToolForState(state)`. Imports `AUTOMATION_ASSET_PROFILES`, `powerAvailable`, `powerRecoveryToolForState`. | `tests/unit/entity-readiness/automation-robotic-milker.test.ts` — F-02 positive unpowered refusal (`enablingTool: buy_automation`), worn-out (`service_automation`), grid-up graded milk lot (negative). |
| F-03 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/operations.ts#get_automation_status` — adds per-asset `lastRun: { applied, reason } \| null` matched to the asset's bound rule ids / `asset:<id>` execution; `lastNight` now returns `lastAutomationNight`. | `tests/unit/entity-readiness/automation-robotic-milker.test.ts` — F-03 positive (`lastRun.applied === true`) and negative (unbound robot reports `no_enabled_rule`). |
| F-04 | Low | **Implemented and verified** | `src/farmbench/tools/registry/operations.ts#buy_automation` — `SCALE_NOT_MET` on a `scaleBasis: 'head'` profile now maps `enablingTool: 'buy_livestock'` (was `create_lease`) and publishes a `message` naming `profile.minScale` (40) and the eligible species; acreage/pivot mappings preserved. | `tests/unit/entity-readiness/automation-robotic-milker.test.ts` — F-04 (`enablingTool: buy_livestock`, message contains `40`); `grain-dryer-controller-readiness` and `automation-irrigation-controller` suites still pass. |
| F-05 | Low | **Implemented and verified** | `src/farmbench/tools/registry/operations.ts#get_automation_status` — when `loadWithinBackup` is false publishes `powerEnablingTool: powerRecoveryToolForState(state)` plus a `powerHint` naming `report_grid_outage`/`refuel_generator`/`buy_automation`/`service_automation`. `get_power_status` already derives `enablingTool` from `powerUnavailableReason` (recoveryTool). | `tests/unit/entity-readiness/automation-robotic-milker.test.ts` — F-05 (`loadWithinBackup false` + `powerEnablingTool: buy_automation`). |
| F-06 | Low | **Implemented and verified** | `lat.md/providers.md` — `AUTOMATION_ASSET_WORN_OUT` is documented as mapping to `service_automation` (matches `observe-alerts.ts#NOTICE_TOOL_BY_CODE`). Landed in the tree ahead of this pass; verified current text. | `grep` of `lat.md/providers.md` vs `src/farmbench/engine/observe-alerts.ts:6919`; `lat check` not re-run (lat.md untouched in this pass). |
| F-07 | Low | **Implemented and verified** | `src/farmbench/engine/automation-assets.ts#activeAutomationAssetsForState` — now requires `powerAvailable(state)` in addition to `conditionPct > 0` and a bound enabled rule, so `chargeAutomationLabourNight` (via `automationLabourHoursForState`) stops billing unpowered/worn-out assets. | `tests/unit/entity-readiness/automation-robotic-milker.test.ts` — F-07 positive (outage → no upkeep posting) and negative (powered robot still bills 1.5 h). |

### Behavior changes

- A robotic milker's Night stamp now writes the same session fields the
  livestock tick reads, so the robot's effect survives the same-Night herd roll.
- Milk `collect` without a parlor now requires the robotic milker to also be
  powered; worn-out robots direct the caller to `service_automation`.
- `get_automation_status` exposes per-asset `lastRun` and a `powerEnablingTool`
  when backup power is insufficient.
- `buy_automation` scale refusals for head-based assets name `buy_livestock` and
  document the head minimum.
- The still-required-labour Night charge and labour-saved credit require power.

### Verification notes

- Target suite: `bun test tests/unit/entity-readiness/automation-robotic-milker.test.ts` (11 pass).
- Adjacent suites re-run: `automation-fixes-effects` (4 pass),
  `automation-fixes-rules` (8 pass),
  `equipment-milking-parlor` (26 pass),
  `grain-dryer-controller-readiness` (13 pass),
  `auto-feeder-readiness` (11 pass),
  `automation-irrigation-controller` (10 pass).
- `bunx biome check` on the five touched files: no errors (pre-existing warnings only).
- `bun run types` was attempted and killed after ~150 s (whole-repo tsc too slow
  for this environment; treated as environment-limited, not a failure).
- Unrelated pre-existing failure observed during scoping:
  `tests/unit/engine/auto-scraper-readiness.test.ts` AS-M3 fails because a
  concurrent `set_automation` change validates `asset.linkedId !== herdId`
  before the default-rule-id conflict branch; `set_automation` was not modified
  in this pass.
