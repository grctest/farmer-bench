# 02 — Rule kinds

## Question

Is `AUTOMATION_RULE_KINDS` the complete set the engine actually processes, and
does each kind have a live executor?

## Contract and source trace

`lat.md/scheduler.md#Standing night automations` says
`AUTOMATION_RULE_KINDS` lists the rule kinds held in `AutomationRuleState`,
"including `set_milking`", and that `runNightAutomations` applies enabled rules.
`lat.md/scheduler.md#Capital automation` says every profile names the rule it
enables (`AUTOMATION_ASSET_PROFILES`) and that each non-irrigation rule executes
a serviced, powered, bound asset through `applyAutomationEffect`.

Source path:

- `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS`
  contains exactly:
  `irrigation_timer`, `frost_heater`, `auto_feeder`, `security`,
  `overnight_work_continuation`, `set_milking`.
- `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES` maps
  nine asset kinds onto six `ruleKind` values:
  - `auto_feeder` → `auto_feeder`
  - `robotic_milker` → `set_milking`
  - `auto_scraper`, `grain_dryer_controller`, `egg_collector` →
    `overnight_work_continuation`
  - `ventilation_controller` → `frost_heater`
  - `irrigation_controller` → `irrigation_timer`
  - `security_camera`, `generator_auto_transfer` → `security`
- `src/farmbench/engine/automation-assets.ts#automationRuleAssets` derives the
  rule-kind set from the profiles; the seed-1 observation probe shows it yields
  all six.
- `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAutomation`
  rejects any rule kind not in the enum; `#set_automation` does the same at the
  tool boundary.
- `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` handles
  all nine asset kinds; `#runNightAutomations` special-cases `irrigation_timer`
  and routes the rest through `assetForRule`.

## Probe evidence (`probe-night-passes-rules.seed1`, `probe-night-passes-observe`)

All six kinds were registered and fired in one Night:

- `irrigation_timer`: executed the rule branch; proposed an `irrigate_run` work
  order.
- `frost_heater`, `auto_feeder`, `security`,
  `overnight_work_continuation`, `set_milking`: routed to `assetForRule`, found
  no serviced asset, and recorded `no_execution_seam`.

## What works

- The enum is complete relative to the profile table and the executor switch:
  every kind in `AUTOMATION_RULE_KINDS` has at least one asset kind that names
  it, and `automationRuleAssets()` produces the same six-kind set.
- Unknown kinds are rejected by validation at both the tool and state-invariant
  layers.

## What is broken or missing

- Enum completeness is not executor completeness on a fresh farm: five of six
  kinds have no rule-level executor without a purchased asset (F2). The only
  kind that acts without an asset is `irrigation_timer`, and even it only
  proposes a `proposed` work order (F1).
- `security` has only `notice_only` asset effects (camera and generator), so
  its Night effect changes no state (F4). The camera does feed the separate
  theft-deterrence Night path (`src/farmbench/engine/farm-security.ts`), but
  that is not the rule's own effect.
- `automationRuleAssets()` is derived from asset profiles rather than an
  explicit `AutomationRuleKind` table; a typo in a profile's `ruleKind` string
  would silently drop a kind from the published rule list because the field is
  typed `string` rather than `AutomationRuleKind`
  (`src/farmbench/engine/automation-profiles.ts#AutomationAssetProfile`).

## Fixes

- Type `AutomationAssetProfile.ruleKind` as `AutomationRuleKind` so profile
  changes cannot drift from `AUTOMATION_RULE_KINDS`.
- Report the per-kind executor in `get_automation_status` (the existing
  `ruleAssets` already does this) and surface it from `set_automation` results.
- Classify `security` honestly in the status output (already `notice_only`)
  and avoid recording `applied: true` for it (F4).

## Status

- Evidence class: `source-verified`, `runtime-probed`
- Outcome: **works as an enum / partial as an executor set**.
