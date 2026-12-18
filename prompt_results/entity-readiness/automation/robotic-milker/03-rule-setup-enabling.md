# Stage 3 — Rule setup and enabling tools

**Verdict: Partially functional.** `set_milking` is now an admitted rule kind and the handler validates exact asset bindings (RM-01 resolved), but the exported provider schema omits `assetId`/`asset_id`, so the binding the handler validates is not advertised to the agent (RM-06).

## Rule authority

`src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` is the single validation authority for `set_automation`, the persisted rule invariants and the Night loop. Current members: `irrigation_timer`, `frost_heater`, `auto_feeder`, `security`, `overnight_work_continuation`, `set_milking`. `AutomationRuleState.kind` is typed from the same array, and `AutomationRuleState` carries optional `fieldId`, `herdId`, `assetId`, `triggerPct`, `amount`, `enabled` and creation stamps.

The prompt's section-3 claim that `set_milking` is *not* a member is **stale**. The "Current implementation notes" say RM-01 is resolved; current source agrees. `set_milking` was historically absent (historical), and is present now (source-verified).

## Trace of `set_automation`

`operations.ts#set_automation` (phase `M/A/E`):

1. `kind` is read from `ruleType`/`rule_type`/`kind`; `ruleId`/`rule_id` names the rule (default `AUTO-<kind>`).
2. Cancel (`cancel: true` or `enabled: false`) removes the rule by id or returns `UNKNOWN_ID`.
3. An unknown kind returns `VALIDATION_ERROR` with `allowed: AUTOMATION_RULE_KINDS`.
4. `triggerPct` must be 0–100 and `amount` 0–24 when supplied.
5. `fieldId` must name a field; `herdId` must name a herd.
6. `assetId` (read from `assetId`/`asset_id`) must name an installed asset, the asset's profile `ruleKind` must equal the rule kind, an `auto_feeder` asset must be linked to the same herd, and no other enabled rule may already bind that asset.
7. The rule is stored (replaced by id or appended) and returned in `data`.

The handler validates `assetId`, but the exported schema for `set_automation` (static evaluation of `exportToolSchemas()`) is:
`action, advisoryOnly, amount, amountCents, cancel, cancelFeeCents, dry_run, enabled, field_id, frostPocketOffsetC, guardianHerdId, guardian_herd_id, herd_id, nightMove, rainNextTicks, rule_id, rule_type, stop_rule, triggerCents, triggerPct, verb, withdrawal_ticks, work_order_id`
— **no `assetId` and no `asset_id`**. `set_automation` has no hand-written `inputSchema`, so `tools/registry.ts#fallbackInputSchema` narrows the generated key list with `#mutationToolArgKeys`, and the generated entry for `set_automation` in `input-schema-fallbacks.json` never contained `assetId`.

The Night advisory itself tells the agent to use the missing argument: `automation.ts#runNightAutomations` emits `AUTOMATION_RULE_ADVISORY` with “Call set_automation with assetId and a distinct ruleId to bind one.” An agent that follows the hint must guess a key that is not in its schema.

## Workarounds that do exist

- With exactly one serviced milker, a rule with no `assetId` binds it via `automation-assets.ts#assetForRule`.
- With a milker linked to a herd, a rule carrying that `herdId` binds it exactly (the exact-link branch of `assetForRule`).
- `rule_id` is exposed, so distinct rules per kind are expressible.

## Evidence matrix

| Claim | Class | Exact source |
|---|---|---|
| `set_milking` is an admitted rule kind | source-verified | `advanced-systems-state.ts#AUTOMATION_RULE_KINDS` |
| Handler validates kind, ids, asset rule-kind match and duplicate binding | source-verified | `operations.ts#set_automation` |
| `assetId` is read by the handler | source-verified | `operations.ts#set_automation` (`stringArgAny(input, 'assetId', 'asset_id')`) |
| `assetId` is absent from the exported schema | source-verified (static evaluation) | `exportToolSchemas()`; `tools/registry.ts#fallbackInputSchema`, `#mutationToolArgKeys`; `input-schema-fallbacks.json` |
| The advisory recommends `assetId` | source-verified | `automation.ts#runNightAutomations` |

## Findings

- **RM-01 (Resolved)** — historical “no `set_milking` rule authority” is closed by current source.
- **RM-06 (Medium)** — provider schema omits `assetId`/`asset_id`. See [findings-and-fixes.md](findings-and-fixes.md#rm-06).
