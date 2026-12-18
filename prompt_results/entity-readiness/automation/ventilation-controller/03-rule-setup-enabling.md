# Stage 3: Rule setup and enabling tools

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PARTIAL | `set_automation` is registered once and admits the rule kinds, but its exported schema omits `assetId`, which the handler reads. |
| Reachable | PASS | `set_automation` is phase `M/A/E` (the Evening pre-commit window); herd/field ids are validated against state. |
| Executed | PASS | `set_automation` writes `state.automation.rules`; the Night loop reads it through `assetForRule`. |
| Effective | PARTIAL | Rule kind -> asset kind binding is correct, but a rule's `herdId` does not scope the effect (F-VC-03), and `triggerPct`/`amount` are accepted and ignored for `frost_heater` (F-VC-09). |
| Observable and recoverable | PARTIAL | `get_automation_status.ruleAssets` publishes the engine's rule/asset map; the unbound-rule advisory names `buy_automation` and `set_automation` but not `service_automation`. |
| Settled and durable | PASS | Rules persist on `state.automation` and are validated by `invariants-advanced-systems.ts#assertAutomation`. |
| Repeatable and economical | NOT VERIFIED | Economics are in stage 12. |

## Trace

| Link | Exact source |
|---|---|
| Public tool/action | `set_automation` (`operations.ts`, order 59.5, phase `M/A/E`) |
| Exported schema | Generated fallback keys from `input-schema-fallbacks.json` plus `COMMON_TOOL_ARG_KEYS`, then pruned by `registry.ts#mutationToolArgKeys` to words named in the description: `assetId` is pruned because the description never says "asset" (F-VC-02), as are the other unmentioned keys; `field_id`, `herd_id`, `rule_id`, `rule_type`, `triggerPct`, `amount`, `cancel`, `enabled` and `action` survive |
| Closed rule vocabulary | `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` = `irrigation_timer, frost_heater, auto_feeder, security, overnight_work_continuation, set_milking` |
| Handler | `operations.ts#operationsToolEntries -> set_automation invoke` (lines 417-556): cancel by rule id, kind validation, bounded `triggerPct` 0-100 and `amount` 0-24, herd/field existence, `assetId` existence + `ruleKind` match + one-enabled-rule-per-asset conflict |
| Engine binding | `automation-assets.ts#assetForRule` (rule kind -> `AUTOMATION_ASSET_PROFILES[asset.kind].ruleKind`), `#boundAssetIdsForRules` |
| Night caller | `automation.ts#runNightAutomations` non-irrigation branch |
| Persisted state | `state.automation.rules[]` of `AutomationRuleState` (`id`, `kind`, optional `fieldId`/`herdId`/`assetId`, `enabled`, optional `triggerPct`/`amount`, `createdYearIndex`, `createdDay`) |
| Invariant | `invariants-advanced-systems.ts#assertAutomation`: unique non-empty ids, known kind, boolean enabled, valid date, bounded trigger/amount (does not validate `assetId` references) |
| Observation/alert | `get_automation_status` (`rules`, `ruleAssets`); `projectAutomationView` (`rules`, per-asset `ruleBound`); `AUTOMATION_RULE_ADVISORY` notice from the Night loop |
| Evidence class | source-verified |

## Entity-specific checks

- **Rule kinds and binding.** All six published kinds are in the vocabulary, and `ventilation_controller` is the only asset whose profile `ruleKind` is `frost_heater`. A `frost_heater` rule therefore binds only a ventilation controller.
- **Bound vs unbound.** `assetForRule(state, 'frost_heater', targetId, assetId)`: with an exact `assetId` it must match a serviced asset and (when `targetId` is supplied) a compatible `linkedId`; without it, exactly one matching serviced asset binds, otherwise the rule stays an intent. `boundAssetIdsForRules` uses the same function, so the rule loop and the observation agree.
- **Unbound rule is reported as an intent.** The Night loop records `reason: 'no_execution_seam'` and appends `AUTOMATION_RULE_ADVISORY` (see stage 4). The rule remains stored and visible.
- **Enabling tool.** The advisory for no matching serviced asset says "Buy and service the matching asset with buy_automation to execute it." The engine also has `service_automation`, which the message does not name (the worn-out condition alert does).
- **Schema parity gap (F-VC-02).** The handler reads `assetId` (line 495) and the advisory tells the agent to "Call set_automation with assetId and a distinct ruleId", but the provider-facing schema is `additionalProperties: false` and lists no `assetId`. The dispatch schema does accept it (it is in the domain vocabulary via `service_automation`), so a model that ignores the schema can still bind; a schema-following model cannot.
- **Silent rule fields (F-VC-09).** `triggerPct` and `amount` are validated and stored for every kind, but the `frost_heater` branch never reads them: the frost threshold is the fixed `AUTO_HEATER_FROST_C = 0` and heating has no hour budget.
- **No scale disclosure on the rule path.** With no livestock, a `frost_heater` rule is accepted, the advisory tells the agent to buy the asset, and `buy_automation` then refuses with `SCALE_NOT_MET` and `currentScale: 0` - the 40-head requirement is only disclosed after the attempt.

## Findings

- F-VC-02 (Medium): exported `set_automation` schema omits `assetId`.
- F-VC-03 (Medium): rule `herdId` does not scope the ventilation effect.
- F-VC-09 (Low): `frost_heater` ignores `triggerPct`/`amount`.
- F-VC-15 (Low): the unbound-rule advisory has no structured enabling tool.

Back to the [pack index](README.md).
