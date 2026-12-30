# 3. Rule setup and enabling tools

## Scope

`set_automation` → `state.automation.rules` → `assetForRule` binding to
`overnight_work_continuation`: is the rule an ordinary validated intent, does it
bind `auto_scraper`, and does an unbound rule expose the enabling tool?

## Source trace

- **Rule kinds:** `AUTOMATION_RULE_KINDS`
  (`src/farmbench/engine/state/advanced-systems-state.ts:376`) is the closed
  list `irrigation_timer`, `frost_heater`, `auto_feeder`, `security`,
  `overnight_work_continuation`, `set_milking`. `auto_scraper`'s profile
  `ruleKind` is `overnight_work_continuation`, shared with
  `grain_dryer_controller` and `egg_collector`.
- **Public tool/action:** `set_automation` (`action: set_automation`),
  `operations` domain, phase `M/A/E`, order 59.5
  (`src/farmbench/tools/registry/operations.ts:466`). The generated closed
  schema (with `AUTOMATION_HANDLER_ARG_KEYS` adding `assetId`) admits
  `ruleType`/`rule_type`/`kind`, `ruleId`/`rule_id`, `herdId`/`herd_id`,
  `fieldId`/`field_id`, `assetId`/`asset_id`, `cancel`, `enabled`, `triggerPct`
  and `amount`, plus `action`.
- **Handler validation:** validates the kind against
  `AUTOMATION_RULE_KINDS`; validates `triggerPct` ∈ [0,100] and `amount` ∈
  [0,24]; validates `fieldId`/`herdId` against persisted fields/herds; requires
  a herd for `auto_feeder`; when `assetId` is supplied requires the asset to
  exist, requires `AUTOMATION_ASSET_PROFILES[asset.kind].ruleKind === kind`,
  requires a feeder's linked herd to match, and refuses a second enabled rule
  bound to the same asset. A cancel removes the rule by id.
- **Rule shape:** `{ id, kind, fieldId?, herdId?, assetId?, enabled: true,
  triggerPct?, amount?, createdYearIndex, createdDay }`; `MAX_AUTOMATION_RULES =
  400`; `assertAdvancedSystemsState` validates the stored rule list.
- **Binding:** `assetForRule(state, ruleKind, targetId, assetId)`
  (`automation-assets.ts:381`) returns the exact `assetId` candidate, the unique
  linked candidate, the unique unscoped candidate, or `undefined` when the
  match is ambiguous. `boundAssetIdsForRules` (`automation-assets.ts:414`) is
  the set the Night loop uses to decide which assets may run.
- **Unbound rule:** at Night `runNightAutomations` records
  `{ applied: false, reason: 'no_execution_seam' }` and appends an
  `AUTOMATION_RULE_ADVISORY` notice. The message names the exact recovery:
  `set_automation` + `assetId` when assets are ambiguous, `service_automation`
  when the matching asset is worn out, and `buy_automation` when no matching
  asset exists. The notice has no structured `enablingTool` field (AS-L2).
- **Status exposure:** `get_automation_status` returns `ruleAssets` from
  `automationRuleAssets()` (each rule kind with its asset kinds and effects),
  and the full rules list.

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| `overnight_work_continuation` is a valid rule kind | source-verified | `advanced-systems-state.ts#AUTOMATION_RULE_KINDS` |
| `set_automation` schema admits all handler reads and aliases | source-verified | generated schema + `AUTOMATION_HANDLER_ARG_KEYS` |
| `set_automation` validates kind, range, ids and exact `assetId` binding | source-verified | `operations.ts` `set_automation` handler |
| `assetForRule` binds a serviced scraper by id or legacy kind/scope | source-verified | `automation-assets.ts#assetForRule` |
| An unbound rule is an advisory, not silent execution | source-verified | `automation.ts#runNightAutomations` `no_execution_seam` branch |
| Advisory names `buy_automation`/`service_automation`/`set_automation` | source-verified | `AUTOMATION_RULE_ADVISORY` message text |
| Rule list is bounded and invariant-checked | source-verified | `MAX_AUTOMATION_RULES`, `assertAdvancedSystemsState` |

## Finding carried in this stage

**AS-M3 (Medium) — shared default `ruleId` can overwrite another asset's rule.**
`set_automation` derives `id = explicitId || \`AUTO-${kind}\``
(`operations.ts:477`). `overnight_work_continuation` is shared by
`auto_scraper`, `grain_dryer_controller` and `egg_collector`; if any of those
already has a default-id rule and the agent calls `set_automation` for a
different one of the three without an explicit `ruleId`, the handler finds the
existing id (`existing >= 0`) and replaces that rule in place instead of
creating a second one. The agent loses a rule silently. See
[findings-and-fixes.md](findings-and-fixes.md).

## Judgement

**Functional, with material friction.** The rule layer is live, validated and
bounded; unbound rules are honestly reported as advisory with the enabling tool
named in the message. Two friction points remain: the shared default id
(AS-M3), and the advisory's missing structured `enablingTool` field (AS-L2).

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional (rule binding); Medium friction recorded
