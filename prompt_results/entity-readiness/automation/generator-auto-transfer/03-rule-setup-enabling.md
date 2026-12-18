# Stage 3 - Rule setup and enabling tools

**Verdict: Partially functional.**

Scenario: seed `gat-audit-2026`, ruleset `realism_v1`, standard opening, 365-day horizon. No runtime probe: rule binding is traced statically and is *not re-probed*.

## Trace

| Trace point | Reality | Exact source symbol(s) | Evidence class |
|---|---|---|---|
| Tool/schema | `set_automation` reads `ruleType`/`rule_type`/`kind`, `ruleId`/`rule_id`, `cancel`, `enabled`, `triggerPct`, `amount`, `fieldId`/`field_id`, `herdId`/`herd_id`, and `assetId`/`asset_id`. The exported schema contains the first set but **not `assetId`**. | `src/farmbench/tools/registry/operations.ts` 418-555; committed schema `docs/reference/tools/operations.json` (`assetId` absent) | source-verified / committed-artifact |
| Registration/availability predicate | One entry, phase `M/A/E`, no prerequisite. | `operations.ts` 418-424 | source-verified |
| Handler | Validates kind against `AUTOMATION_RULE_KINDS`, bounds `triggerPct` 0-100 and `amount` 0-24, validates `fieldId`/`herdId`, validates an `assetId` against the installed asset and that `AUTOMATION_ASSET_PROFILES[asset.kind].ruleKind === kind`, and refuses a second enabled rule on the same `assetId`. Stores/overwrites by rule id (`AUTO-<kind>` by default). | `operations.ts` 425-553 (asset checks 495-531) | source-verified |
| Engine mutation | Writes `state.automation.rules`; cancel/enabled:false removes the rule. No other state. | `operations.ts` 432-550; `src/farmbench/engine/state/advanced-systems-state.ts#AutomationState` (405-408) | source-verified |
| Scheduler/Night caller | `runNightAutomations` resolves each enabled rule through `assetForRule`, which requires a serviced (`conditionPct > 0`) asset of the rule's kind (and matching `assetId`/scope when given). | `src/farmbench/engine/automation.ts` 743-748; `src/farmbench/engine/automation-assets.ts#assetForRule` (345-369), `#assetsForRuleKind` (330-339) | source-verified |
| Persisted state/invariants | Rules are bounded to 400 entries by the invariant; each rule needs a unique id, a known kind, boolean enabled, a valid date and bounded trigger/amount. `assetId` is not validated by the invariant. | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAutomation` (164-208), `MAX_ADVANCED_SYSTEM_ENTRIES` (36) | source-verified |
| Observation | `get_automation_status` returns `rules` and `ruleAssets` (rule kind → asset kinds → effect class); the observation desk adds per-asset `ruleBound` and `lastRun`. | `operations.ts` 892-898; `observe-views.ts#projectAutomationView` (2706-2776) | source-verified |
| Ledger/NAV settlement | None; `set_automation` moves no cash and no NAV. | `operations.ts` 425-553 | source-verified |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `security` is a published rule kind. | `AUTOMATION_RULE_KINDS` (`advanced-systems-state.ts` 371-380). | source-verified |
| The switch's rule kind is `security`. | Profile row (`automation-profiles.ts` 152); `automationRuleAssets` pairs `security` with `[generator_auto_transfer, security_camera]` (`automation-assets.ts` 734-752). | source-verified |
| An unbound rule is accepted and stored as an intent with no immediate warning. | `set_automation` has no asset preflight; the warning is emitted at Night (`automation.ts` 749-767). | source-verified |
| `assetId` binding works when supplied. | `assetForRule` exact binding (`automation-assets.ts` 352-359); `set_automation` validation (`operations.ts` 495-531). | source-verified |
| The advisory tells the agent to use `assetId`, which the exported schema does not offer. | `automation.ts` 762; `docs/reference/tools/operations.json`. | source-verified / committed-artifact |
| Rule list has no handler-side cap. | `set_automation` appends without a count check; the invariant rejects more than 400. | source-verified |

## Findings

### GAT-09 - `set_automation` advertises no `assetId` while the Night advisory requires it (Medium)

The handler reads and validates `assetId`, and the Night advisory for an ambiguous rule says "Call set_automation with assetId and a distinct ruleId to bind one." But `assetId` is filtered out of the provider-facing schema by `mutationToolArgKeys` because the tool description never says "asset". Dispatch still accepts it (it is in `ALL_TOOL_ARG_KEYS`), so the binding is reachable only by ignoring the published schema. For the generator, which shares the `security` rule with the camera, ambiguity is the normal state once both exist.

- **Fix:** name the argument in the `set_automation` description (e.g. "bind one rule to an installed asset with assetId") or give it a declared schema that includes `assetId`/`asset_id`.
- **Positive regression:** the exported `set_automation` schema contains `assetId`; `set_automation {ruleType:'security', ruleId:'SEC-GEN', assetId:'AUTO-ASSET-1'}` runs the switch.
- **Negative regression:** `assetId` naming a camera with `ruleType:'frost_heater'` returns `VALIDATION_ERROR` with `ruleKind: 'security'` and no rule is stored.

### GAT-16 - Rule list has no handler cap while the invariant caps it at 400 (Low)

`set_automation` appends a rule for every new id; `assertAutomation` calls `boundedArray(automation.rules, ...)` against `MAX_ADVANCED_SYSTEM_ENTRIES = 400`. With 30 interactive rounds a day, an agent can pass 400 distinct `ruleId`s and then fail the tick with a `TypeError` from the invariant instead of a tool rejection.

- **Fix:** in `set_automation`, refuse a new rule when `rules.length >= 400` with `RECORD_CAP_EXCEEDED` (publishing the cap); or lower the automation-specific cap.
- **Positive regression:** the 401st distinct rule returns `RECORD_CAP_EXCEEDED` and state is unchanged.
- **Negative regression:** overwriting an existing rule id at the cap still succeeds.
