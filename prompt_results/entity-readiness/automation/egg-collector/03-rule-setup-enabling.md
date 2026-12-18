# Stage 3: Rule setup and enabling tools

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `set_automation` is one entry (operations order 59.5, phase `M/A/E`); schema admits `ruleType`/`rule_type`/`kind`, `ruleId`, `cancel`, `enabled`, `triggerPct`, `amount`, `fieldId`, `herdId`, `assetId`. |
| Reachable | PASS | No availability predicate; the Evening phase is inside `M/A/E`, so the agent can commit a Night rule before `end_phase`. |
| Executed | PASS | Handler validates `AUTOMATION_RULE_KINDS`, binds/validates `assetId` against `AUTOMATION_ASSET_PROFILES[asset.kind].ruleKind`, and persists the rule. |
| Effective | PARTIAL | Binding is real (`assetForRule`, `boundAssetIdsForRules`), but a rule that can never bind is accepted and the advisory notice carries no `enablingTool`. |
| Observable and recoverable | PARTIAL | `projectAutomationView` publishes `ruleBound`; the `AUTOMATION_RULE_ADVISORY` notice names tools only in prose. |
| Settled and durable | PASS | Rules live in `state.automation.rules`, validated by `assertAdvancedSystemsState` -> `assertAutomation`. |
| Repeatable and economical | NOT VERIFIED | No run executed. |

## Trace

| Element | Record |
|---|---|
| Tool/schema | `set_automation` - `src/farmbench/tools/registry/operations.ts` (order 59.5). Rule kinds from `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS`: `irrigation_timer`, `frost_heater`, `auto_feeder`, `security`, `overnight_work_continuation`, `set_milking`. |
| Registration/availability | `operationsToolEntries` -> `TOOL_REGISTRY`; `providerVisibleTools` admits it; phase `M/A/E`. |
| Handler | `set_automation` invoke: default id `AUTO-<kind>`; cancel path by `ruleId`; validates kind, `triggerPct` 0..100, `amount` 0..24, field/herd existence; for `assetId` validates the asset exists and its `ruleKind` equals the rule kind, plus the `auto_feeder` herd-binding and one-enabled-rule-per-asset checks. |
| Engine mutation | Writes `state.automation.rules` (replace by id or append). |
| Scheduler/Night caller | `src/farmbench/engine/automation.ts#runNightAutomations` resolves each enabled rule with `src/farmbench/engine/automation-assets.ts#assetForRule`; `#boundAssetIdsForRules` is the same binding authority for the asset pass. |
| Persisted state/invariants | `AutomationRuleState` (id, kind, field/herd/asset id, enabled, triggerPct, amount, created date); `assertAutomation` checks unique non-empty ids, known kind, boolean enabled, valid date and numeric bounds - it does not check that `assetId` exists or matches the rule kind. |
| Observation | `projectAutomationView` rows (ruleId, kind, enabled, scope ids, assetId, trigger, amount, dates) and `ruleBound` per asset; `get_automation_status` returns `rules` and `ruleAssets`. |
| Ledger/NAV settlement | None - rules are free intents; capital only exists on the asset. |
| Exact source symbol | `src/farmbench/tools/registry/operations.ts#set_automation`; `src/farmbench/engine/automation-assets.ts#assetForRule`, `#boundAssetIdsForRules`; `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAutomation`. |
| Evidence class | **source-verified**. |

## Entity-specific checks

- `egg_collector`'s profile `ruleKind` is `overnight_work_continuation`, and `set_automation` accepts that kind; an `assetId` binding to the collector passes the `requiredKind === kind` check.
- `AUTOMATION_RULE_KINDS` has no asset-kind enum, so an `overnight_work_continuation` rule can legitimately bind an `auto_scraper`, a `grain_dryer_controller` or an `egg_collector`; `automationRuleAssets()` publishes that mapping (all three asset kinds).
- An unbound rule is reported as an intent: at Night `assetForRule` returns undefined, the execution row is `applied: false, reason: 'no_execution_seam'`, and `AUTOMATION_RULE_ADVISORY` is appended. It is not counted as a working loop.
- The exact enabling tool is only in the advisory prose ("Buy and service the matching asset with buy_automation..." or "Call set_automation with assetId..."), not in the notice's `enablingTool` field; see EC-F7.
- A rule naming `herdId: H2` together with `assetId` of a collector linked to `H1` is accepted here and can never bind (stage 4 `assetForRule` refuses the target mismatch). The rule is not rejected up front.

## Findings

- [EC-F7 (Low)](findings-and-fixes.md#ec-f7).
- [EC-F12 (Low)](findings-and-fixes.md#ec-f12).

Back to the [pack index](README.md).
