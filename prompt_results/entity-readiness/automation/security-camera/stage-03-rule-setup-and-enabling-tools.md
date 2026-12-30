# Stage 3 — Rule setup and enabling tools

## What was checked

- `AUTOMATION_RULE_KINDS` (`src/farmbench/engine/state/advanced-systems-state.ts:376`)
  is exactly `irrigation_timer`, `frost_heater`, `auto_feeder`, `security`,
  `overnight_work_continuation`, `set_milking`. The camera's profile
  `ruleKind` is `security` (`automation-profiles.ts`).
- `set_automation` (`operations.ts:466`, phase `M/A/E`) accepts `ruleType`/
  `kind`, optional `ruleId`, `fieldId`, `herdId`, `assetId`, `enabled`,
  `cancel`, `triggerPct`, `amount`. It rejects unknown kinds with
  `VALIDATION_ERROR` + `allowed`.
- With `assetId`, the handler checks the asset exists, that the asset's
  profile `ruleKind` equals the requested kind (so a camera can only be bound
  to `security`), and that no other enabled rule already binds that asset.
- Rules are stored in `state.automation.rules`; `assertAutomation`
  (`invariants-advanced-systems.ts:167`) validates id uniqueness, kind,
  enabled, date and numeric bounds on every invariants sweep. The list cap is
  `MAX_AUTOMATION_RULES = 400`.
- `assetForRule` (`automation-assets.ts:381`) resolves an explicit `assetId`,
  else a unique linked-enterprise match, else a unique same-kind serviced
  asset. `assetsForRuleKind` excludes `conditionPct <= 0`; `boundAssetIdsForRules`
  (`:414`) is what makes the rule layer authoritative for Night execution.
- An unbound rule is reported: `get_automation_status` lists the persisted
  rule and `ruleBound` per asset; on the next Night the rule records
  `reason: 'no_execution_seam'` in the execution log and emits an
  `AUTOMATION_RULE_ADVISORY` notice whose text names the exact enabling tool:
  - no matching asset → "Buy and service the matching asset with
    `buy_automation` to execute it."
  - worn-out matching asset → "Service it with `service_automation` to execute
    the rule."
  - ambiguous same-kind assets → "Call `set_automation` with `assetId` and a
    distinct `ruleId` to bind one."
- `get_automation_status` publishes `ruleAssets` from
  `automationRuleAssets()` (`automation-assets.ts:812`); the `security` row
  lists both `generator_auto_transfer` and `security_camera` (both profiles
  use ruleKind `security`). If both are installed and the rule has no
  `assetId`, `assetForRule` returns undefined (ambiguous) and the advisory
  asks for an explicit binding.

## Trace

| Step | Detail |
|---|---|
| Public tool / action | `set_automation` (`operations.ts:466`); `get_automation_status` (`operations.ts:940`) |
| Provider schema | `set_automation` includes `action`, `kind`, `ruleType`, `ruleId`, `assetId`, `fieldId`, `herdId`, `enabled`, `cancel`, `triggerPct`, `amount` (fallback JSON + `AUTOMATION_HANDLER_ARG_KEYS`) |
| Availability | `set_automation` phase `M/A/E`; status phase `*`; no state predicate |
| Handler | validates kind/bounds/ids/asset-kind match; writes `state.automation.rules` |
| Engine mutation | `state.automation = { rules }` |
| Scheduler / Night caller | `runNightAutomations` reads `state.automation.rules` (`automation.ts:579`) |
| Persisted state | `automation.rules[]` with `{id, kind, assetId?, fieldId?, herdId?, enabled, triggerPct?, amount?, createdYearIndex, createdDay}` |
| Invariants | `assertAutomation` (`invariants-advanced-systems.ts:167`) |
| Observation / alert | status `rules`/`ruleAssets`; `AUTOMATION_RULE_ADVISORY` notice at Night |
| Ledger / NAV | none |
| Exact source symbol | `AUTOMATION_RULE_KINDS`, `set_automation`, `assetForRule`, `boundAssetIdsForRules` |
| Evidence class | `source-verified` |

## Evidence matrix

| Claim | Source location | Class |
|---|---|---|
| `security` is a valid rule kind | `advanced-systems-state.ts:376-383` | source-verified |
| Asset-kind/rule-kind binding checked | `operations.ts:526-542` | source-verified |
| `assetForRule` resolves by assetId / unique kind | `automation-assets.ts:381-412` | source-verified |
| Unbound rule is reported with the enabling tool | `automation.ts:764-798` | source-verified |
| Rule list bound | `invariants-advanced-systems.ts:167-212`, `MAX_AUTOMATION_RULES = 400` | source-verified |

## Outcome

**Fully functional** in source.

