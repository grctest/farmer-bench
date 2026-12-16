# Stage 1 — Orientation

Question: does the agent see the registered standing rules and their kinds before Night?

## What works

- **source-verified** `engine/observe-views.ts:2717` publishes `ruleKinds: [...AUTOMATION_RULE_KINDS]`,
  so the agent sees the legal kind set without reading source.
- **source-verified** the standing rules live in `state.automation.rules` (`id`, `kind`,
  `enabled`, `fieldId`/`herdId`, `assetId`, `triggerPct`, `amount`), which observation and
  `set_automation` return (`tools/registry/operations.ts:388-420` validates `kind` against the
  same constant).
- **source-verified** `automationRuleAssets()` (automation-assets.ts:731-752) maps each rule
  kind to the asset kinds that execute it and their published effect class, and
  `AUTOMATION_ASSET_EFFECTS` is surfaced by `tools/registry/operations.ts:865`.

## Gaps

- The per-rule view does not say whether the bound asset is `night_effect` or `notice_only`, so an agent cannot tell a productive rule from an advisory one until Night.

## Fix

- Add `effect: AUTOMATION_ASSET_EFFECTS[asset.kind]` to each rule row in the observation, and mark `security` rules advisory.
