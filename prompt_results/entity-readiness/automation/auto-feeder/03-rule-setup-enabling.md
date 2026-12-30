# 3. Rule setup and enabling tools

## Scope

`set_automation`, `AUTOMATION_RULE_KINDS`, `auto_feeder` rule validation, exact
asset binding through `assetForRule`, advisory reporting for unbound rules and
the enabling-tool guidance.

## Source trace

- `AUTOMATION_RULE_KINDS` in
  `src/farmbench/engine/state/advanced-systems-state.ts` is
  `['irrigation_timer', 'frost_heater', 'auto_feeder', 'security',
  'overnight_work_continuation', 'set_milking']` (the brief lists the first
  five; `set_milking` is an additional kind used by the robotic milker).
- `set_automation` (`operations.ts`, order 59.5, phase `M/A/E`) accepts
  `ruleType`/`rule_type`/`kind`, optional `ruleId`/`rule_id`, `fieldId`,
  `herdId`, `assetId`, `triggerPct`, `amount`, `cancel` and `enabled`. The
  provider schema is closed and includes `assetId` via
  `AUTOMATION_HANDLER_ARG_KEYS` in
  `src/farmbench/tools/input-schema-fallbacks.ts`.
- An unknown rule kind is refused with `VALIDATION_ERROR` and the allowed list.
- `auto_feeder` requires a non-empty `herdId` that resolves to a persisted herd;
  an unknown herd returns `UNKNOWN_ID`.
- If an `assetId` is supplied: it must exist (`UNKNOWN_ID`), the asset's profile
  `ruleKind` must equal the rule kind (`VALIDATION_ERROR`), an `auto_feeder`
  asset must have `linkedId === herdId` (`VALIDATION_ERROR`), and no other
  enabled rule may already bind the same asset.
- Default rule id is `AUTO-${kind}`; a caller wanting more than one feeder must
  pass a distinct `ruleId` (documented in the advisory message).
- The rule itself is stored as an intent in `state.automation.rules` with
  `enabled: true`, `createdYearIndex`/`createdDay`. Nothing about the asset is
  required at creation time.
- The resolver `assetForRule(state, ruleKind, targetId, assetId)` in
  `automation-assets.ts` filters serviced assets (`conditionPct > 0`) by
  profile `ruleKind`, then binds by exact `assetId` or by a unique `linkedId`
  match. Ambiguous matches return `undefined` rather than guessing.
- `boundAssetIdsForRules(state)` derives the authoritative bound-asset set from
  enabled rules and is used by the Night pass; an asset with no enabled rule is
  idle.

At Night, an enabled rule whose asset cannot be resolved produces an execution
record `{ applied: false, reason: 'no_execution_seam' }` and an
`AUTOMATION_RULE_ADVISORY` notice whose text names the exact next tool:
`set_automation` to bind an ambiguous asset, `service_automation` for a worn
asset, or `buy_automation` to buy the matching asset. A rule whose asset exists
but is unpowered records `power_unavailable`.

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| `auto_feeder` is a valid standing rule kind | source-verified | `advanced-systems-state.ts#AUTOMATION_RULE_KINDS` |
| `set_automation` persists bounded rules / cancels by id | source-verified | `operations.ts` `set_automation` |
| `auto_feeder` must bind one herd; exact asset binding is validated | source-verified | `set_automation` validation block |
| Rule→asset resolution skips worn/ambiguous assets and honours `assetId` | source-verified | `automation-assets.ts#assetForRule`, `#boundAssetIdsForRules` |
| Unbound rule is reported as advisory, not executed | source-verified | `automation.ts#runNightAutomations` |
| Advisory message names the next enabling tool | source-verified | `appendAutomationNotice` texts (set_automation / buy_automation / service_automation) |

## Judgement

**Pass for reachability and intent.** Rule setup is reachable in all
interactive phases and needs no hidden state; the rule is a pure intent until a
serviced, powered asset is bound. Minor friction: `get_automation_status` does
not label a stored rule advisory/bound (the agent has to read `lastNight` or
`get_observation`), and `AUTOMATION_RULE_ADVISORY` is not in
`NOTICE_TOOL_BY_CODE`, so it has no structured `enablingTool` field even though
the message names the tools (AF-L2).

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional (advisory reported); Low status-surface gap (AF-L2)
