# Stage 3: Rule setup and enabling tools

**Stage verdict: Partially functional** - evidence class **source-verified** unless a row says otherwise.

Reasoning basis: fixed seed `entity-irrigation-1`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour is **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PARTIAL | `set_automation` is registered in `operations` at phase `M/A/E`, but its provider schema has no `assetId` (IC-M1). `ruleType`, `field_id`, `herd_id`, `rule_id`, `triggerPct`, `amount`, `cancel`, `enabled` are expressible. |
| Reachable | PASS | `AUTOMATION_RULE_KINDS` includes `irrigation_timer`; `AUTOMATION_ASSET_PROFILES.irrigation_controller.ruleKind === 'irrigation_timer'`. |
| Executed | PASS | The handler validates kind, trigger (0..100), amount (0..24), field/herd existence, asset existence and rule-kind match, and one enabled rule per `assetId`. |
| Effective | PASS | The rule is persisted on `state.automation.rules` and read by `runNightAutomations`; `assetForRule` resolves the asset by `rule.assetId`, then exact `linkedId`, then the single unscoped candidate. |
| Observable and recoverable | PARTIAL | `set_automation` returns the stored rule; `get_automation_status` lists rules and `ruleAssets`. A missing controller on an `irrigation_timer` rule produces no `AUTOMATION_RULE_ADVISORY` (IC-L4). |
| Settled and durable | PASS | Rules survive ticks on `FarmState.automation`, validated by `assertAdvancedSystemsState`; deleting a rule is `cancel: true` or `enabled: false` keyed by id. |
| Repeatable and economical | N/A | Stage 12. |

## Trace

1. **Registration.** `set_automation` (`operations.ts` order 59.5, `operations` domain, phase `M/A/E`), no hand-written schema; the provider surface is generated from `input-schema-fallbacks.json` and narrowed by `src/farmbench/tools/registry.ts#mutationToolArgKeys`.
2. **Id.** `ruleId|rule_id`, else `AUTO-<kind>`.
3. **Cancel.** `cancel === true` or `enabled === false` removes the rule by id, or returns `UNKNOWN_ID`.
4. **Kind validation.** The kind must be in `AUTOMATION_RULE_KINDS`; otherwise `VALIDATION_ERROR` with `allowed`.
5. **Bounds.** `triggerPct` 0..100 and `amount` 0..24, else `VALIDATION_ERROR`.
6. **Scope.** A supplied `fieldId`/`herdId` must exist (`UNKNOWN_FIELD`/`UNKNOWN_ID`); `auto_feeder` requires a herd.
7. **Asset binding.** A supplied `assetId` must exist, its profile `ruleKind` must equal the rule kind, an `auto_feeder` asset must be linked to the named herd, and no other enabled rule may already name that asset.
8. **Upsert.** The rule replaces the row with the same id or is appended, with `enabled: true` and created date.
9. **Night consumption.** `runNightAutomations` reads `state.automation.rules`; for `irrigation_timer` it resolves the controller with `assetForRule(next, rule.kind, rule.fieldId, rule.assetId)` and runs the tuning, then the moisture/threshold branch.

## Entity-specific checks from the prompt

- `AUTOMATION_RULE_KINDS` and `assetForRule` bind `irrigation_controller` to `irrigation_timer`: yes.
- An unbound rule is reported as an intent: for non-irrigation kinds yes (`no_execution_seam` + `AUTOMATION_RULE_ADVISORY`); for `irrigation_timer` there is no controller advisory, only the work-order execution row (IC-L4).
- The agent is told the exact enabling tool to buy/service the matching asset: not for `irrigation_timer` without a controller (IC-L4); `get_automation_status` and `service_automation` are the tools once an asset exists.
- I-F2 recheck: the Night switch does pass `rule.assetId` (`automation.ts` line 571), so the engine-side `assetId` concern is resolved. The provider schema still cannot express it (IC-M1).

## Findings

- **IC-M1** - `set_automation` provider schema omits `assetId`.
- **IC-L4** - `irrigation_timer` without `fieldId`, and no controller advisory.
