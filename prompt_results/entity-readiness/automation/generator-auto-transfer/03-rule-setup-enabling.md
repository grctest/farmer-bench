# 03 — Rule setup and enabling tools

## Scope verdict

**Fully functional (source-verified).**

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| `AUTOMATION_RULE_KINDS` has 6 kinds incl. `security` | Pass | source-verified | `src/farmbench/engine/state/advanced-systems-state.ts` line 376 |
| `set_automation` exposed, M/A/E, schema complete | Pass | source-verified | `src/farmbench/tools/registry/operations.ts` line 466; `input-schema-fallbacks.json` |
| Asset binding validated to matching `ruleKind` | Pass | source-verified | handler validates `AUTOMATION_ASSET_PROFILES[asset.kind].ruleKind === kind` |
| `assetForRule` maps `security` → `generator_auto_transfer` | Pass | source-verified | `automation-assets.ts#assetForRule` line 381, `#assetsForRuleKind` line 366 |
| Unbound rule reported as intent | Pass | source-verified | `runNightAutomations`: `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` |
| Enabling tool disclosed | Pass | source-verified | advisory text names `buy_automation`/`service_automation`; `get_automation_status.ruleAssets` |

## Trace

- **Public tool:** `set_automation` (`operations.ts` line 466, order 59.5,
  domain `operations`, phase `M/A/E`). Schema is generated; the JSON surface
  includes `ruleType`, `rule_type`, `ruleId`, `rule_id`, `kind`, `cancel`,
  `enabled`, `fieldId`/`field_id`, `herdId`/`herd_id`, `triggerPct`, `amount`,
  plus `assetId` merged through `AUTOMATION_HANDLER_ARG_KEYS`
  (`src/farmbench/tools/input-schema-fallbacks.ts` line 295).
- **Handler validation:**
  - cancel path removes by `ruleId`;
  - kind must be in `AUTOMATION_RULE_KINDS` (`irrigation_timer`, `frost_heater`,
    `auto_feeder`, `security`, `overnight_work_continuation`, `set_milking`);
  - numeric bounds 0..100 / 0..24;
  - `fieldId`/`herdId` must exist;
  - if `assetId` supplied: asset must exist, the profile's `ruleKind` must equal
    the rule kind, `auto_feeder` must match its herd, and no other enabled rule
    may already bind that asset;
  - stores a bounded rule and caps the rule list at `MAX_AUTOMATION_RULES` = 400.
- **Binding at Night:** `assetForRule(state, ruleKind, targetId, assetId)` picks
  an exact `assetId` binding; otherwise one exact target match, or the single
  unscoped candidate. Ambiguous or worn-out matches return `undefined`.
- **Asset identity:** `generator_auto_transfer.ruleKind === 'security'`, so a
  `security` rule with `assetId: 'AUTO-ASSET-1'` binds it, and an unscoped
  `security` rule binds it only when it is the sole serviced `security` asset.
- **Unbound intent:** when no asset resolves, the Night loop pushes
  `{ applied: false, reason: 'no_execution_seam' }` and appends a
  `AUTOMATION_RULE_ADVISORY` notice. The message is one of:
  - matching serviced asset(s) exist but none is bound unambiguously → call
    `set_automation` with `assetId` and a distinct `ruleId`;
  - matching asset is worn out → `service_automation`;
  - no matching asset → `buy_automation`.
- **Discovery:** `get_automation_status` publishes `ruleAssets` (each rule kind
  with the asset kinds that execute it), `assetEffects`, and `profiles`
  (including per-kind `ruleKind`), so the agent can see that `security` maps to
  `generator_auto_transfer`. The advisory notice is surfaced through the
  observation notice list (`observe-views.ts` line 7748).
- **Persisted state/invariants:** `state.automation.rules`; validated by
  `assertAutomation` (unique non-empty id, known kind, boolean enabled, valid
  date, bounded trigger/amount) through `assertStateInvariants`.
- **Ledger/NAV:** none (setting a rule moves no cash and no NAV).

## Notes

- The profile/asset binding is the authoritative link; the rule itself does not
  switch the generator on. The transfer switch is armed at purchase by
  `installGenerator`.
