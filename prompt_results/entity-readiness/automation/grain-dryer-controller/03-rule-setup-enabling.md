# Stage 03 — Rule setup and enabling tools

**Verdict: Fully functional (source-verified), with one Low schema-alias gap.**

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Rule kinds are the published six, including `overnight_work_continuation` | `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` | source-verified |
| `set_automation` (order 59.5, M/A/E) adds/cancels bounded rules | `src/farmbench/tools/registry/operations.ts` | source-verified |
| Exact `assetId` binding validates the asset exists and profile `ruleKind` matches | `operations.ts` `set_automation` handler | source-verified |
| Bound ids derived only from enabled rules and single unambiguous matches | `automation-assets.ts#assetForRule` / `#boundAssetIdsForRules` | source-verified |
| `grain_dryer_controller` profile binds `overnight_work_continuation` | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` | source-verified |
| Unbound rule is reported as advisory intent, not executed | `automation.ts#runNightAutomations` (`AUTOMATION_RULE_ADVISORY`) | source-verified |
| `set_automation` published schema admits the handler's keys | `input-schema-fallbacks.ts#AUTOMATION_HANDLER_ARG_KEYS` (`assetId`) + generic fallback keys | source-verified |

## Complete trace

- Tool: `set_automation`, domain `operations`, phase M/A/E. Schema keys come from
  `input-schema-fallbacks.json#tools.set_automation`: `action, ruleType,
  rule_type, kind, ruleId, rule_id, fieldId, field_id, herdId, herd_id,
  triggerPct, amount, cancel, enabled, assetId, ...`.
- Handler reads `ruleType|rule_type|kind`, `ruleId|rule_id`, `cancel`,
  `enabled`, `triggerPct`, `amount`, `fieldId|field_id`, `herdId|herd_id`,
  `assetId|asset_id`.
  - Cancel path (`cancel: true` or `enabled: false`) removes by id or returns
    `UNKNOWN_ID`.
  - Unknown rule kind → `VALIDATION_ERROR` with `allowed`.
  - Out-of-range triggerPct (0..100) or amount (0..24) → `VALIDATION_ERROR`.
  - Unknown field/herd → `UNKNOWN_FIELD` / `UNKNOWN_ID`.
  - `auto_feeder` requires a herd.
  - If `assetId` supplied: unknown asset → `UNKNOWN_ID`; asset profile
    `ruleKind` must equal requested rule kind → else `VALIDATION_ERROR`;
    an existing *other* enabled rule bound to that asset →
    `VALIDATION_ERROR` with `conflictingRuleId`.
  - Bounded list cap `MAX_AUTOMATION_RULES` → `RECORD_CAP_EXCEEDED` with
    `enablingTool: set_automation`.
- Default id is `AUTO-<ruleKind>` when no ruleId is supplied; re-setting the same
  id overwrites. A `grain_dryer_controller` rule and an `auto_scraper` rule both
  default to `AUTO-overnight_work_continuation` and one overwrites the other
  unless a distinct `ruleId` is supplied. The engine accepts an explicit
  `ruleId` for exactly this case.
- Binding resolution: `assetForRule(state, ruleKind, rule.herdId ?? rule.fieldId,
  rule.assetId)` returns an asset only when exactly one serviced asset matches.
  `boundAssetIdsForRules` mirrors that rule. If ambiguous, the Night loop records
  `no_execution_seam` and a notice instructing the agent to call `set_automation`
  with `assetId` and a distinct `ruleId`.
- Enabling guidance published to the agent:
  - `AUTOMATION_RULE_ADVISORY` message: "Buy and service the matching asset with
    buy_automation to execute it" (no serviced asset), "Service it with
    service_automation" (worn out), or "Call set_automation with assetId and a
    distinct ruleId" (ambiguous).
  - `AUTOMATION_RULE_ADVISORY` has no machine `enablingTool` field; only the
    message names the next tool (Low finding `GDC-F6`).

## Finding

- `GDC-F4` (Low): the `set_automation` handler reads the snake alias `asset_id`
  (`stringArgAny(input, 'assetId', 'asset_id')`), but `asset_id` is absent from
  the closed generated schema and from `TOOL_ARG_ALIASES`; a native caller
  sending `asset_id` fails Ajv as an unexpected property. `sell_automation` has
  the same handler-aliases-`asset_id` vs schema-only-`assetId` mismatch.
