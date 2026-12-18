# Stage 3: Rule setup and enabling tools

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | One `set_automation` entry (order 59.5, `M/A/E`); schema admits `kind`/`ruleType`, `ruleId`, `assetId`, `triggerPct`, `amount`, `cancel`, `enabled`, `fieldId`, `herdId`. |
| Reachable | PASS | No state predicate; the rule kind is in the closed `AUTOMATION_RULE_KINDS` list. |
| Executed | PASS | Handler validates the kind, numeric bounds, field/herd ids and optional `assetId` against installed assets, then upserts `state.automation.rules`. |
| Effective | PARTIAL | The rule is stored and later read by `runNightAutomations`, but `set_automation` says nothing about whether it can bind an asset; binding is only visible a Night later (advisory) or through the observation's `ruleBound`. |
| Observable and recoverable | PARTIAL | `get_automation_status` returns raw rules; the advisory notice for an unbound rule carries no `enablingTool` and misdirects a worn asset to `buy_automation`. |
| Settled and durable | PASS | Rules persist in `FarmState.automation.rules`; `assertAdvancedSystemsState#assertAutomation` validates ids, kinds, dates and numeric bounds. |
| Repeatable and economical | PARTIAL | Re-setting the same rule id overwrites; a second same-kind rule needs a distinct `ruleId`; the shared rule kind is ambiguous across three asset kinds. |

## Trace

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | `set_automation`, action `set_automation`, order 59.5. | source-verified |
| Registration/availability predicate | Operations domain, phase `M/A/E`, no `available` predicate. | source-verified |
| Handler | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` `set_automation` invoke. | source-verified |
| Engine mutation | Writes `state.automation = { rules }` (upsert by `id`; removal when `cancel === true` or `enabled === false`). | source-verified |
| Scheduler/Night caller | `src/farmbench/engine/automation.ts#runNightAutomations` reads enabled rules and resolves `assetForRule`. | source-verified |
| Persisted state/invariants | `AutomationRuleState` on `ExtendedFarmSystems.automation`; validated by `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAutomation`. | source-verified |
| Observation | `get_automation_status` returns `rules`; `projectAutomationView` adds per-asset `ruleBound` and `lastRun`. | source-verified |
| Ledger/NAV settlement | None - rules are free intents; the asset is the capital. | source-verified |
| Exact source symbol | `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS`, `src/farmbench/engine/automation-assets.ts#assetForRule`, `#boundAssetIdsForRules`. | source-verified |

## Entity-specific checks

- **Rule kind set.** `AUTOMATION_RULE_KINDS` is exactly `irrigation_timer`, `frost_heater`, `auto_feeder`, `security`, `overnight_work_continuation`, `set_milking` (`src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS`).
- **Dryer rule binding.** `grain_dryer_controller.ruleKind` is `overnight_work_continuation`, so `set_automation { kind: 'overnight_work_continuation', assetId: 'AUTO-ASSET-n' }` passes the `requiredKind !== kind` check (`src/farmbench/tools/registry/operations.ts#operationsToolEntries`). `assetForRule` then returns that exact asset for the rule.
- **Unbound rules are intents.** A rule with no `assetId` and no resolvable single asset is stored successfully and only reported at Night as `no_execution_seam` plus `AUTOMATION_RULE_ADVISORY`. `set_automation` itself returns `OK` and the rule, with no binding verdict.
- **Enabling-tool guidance.** The advisory message for zero serviced assets says "Buy and service the matching asset with buy_automation". The purchase half is right; the service half is not (`service_automation` is the registered tool). For a worn asset there is no advisory at all from `assetForRule` (it filters `conditionPct > 0`), so the message falls into the "no serviced asset" branch and names `buy_automation`, which is refused as a duplicate.
- **Shared rule kind.** `auto_scraper`, `grain_dryer_controller` and `egg_collector` all publish `ruleKind: 'overnight_work_continuation'` (`src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES`). With two such assets installed, an unbound rule resolves to `undefined` because `assetForRule` refuses an ambiguous candidate set; each asset then logs `no_enabled_rule` until the agent binds one explicitly.
- **Cancellation is expressible.** `cancel` and `enabled` are in the provider surface for `set_automation` (raw tool table), so a rule can be removed. Removing a rule does not clear an asset's stale binding because the binding lives on the rule.

## Findings

- `GDC-07` **Medium** - advisory has no enabling tool and misdirects worn-asset recovery; setup reports no binding verdict.
- `GDC-08` **Medium** - one shared `overnight_work_continuation` rule kind across three asset kinds makes the default rule bind at most one asset.
- `GDC-18` **Low** - rules can outlive their bound asset and no invariant checks `assetId` uniqueness/resolution.

Back to the [pack index](README.md).
