# Stage 3 — Rule setup and enabling tools (`irrigation_controller`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| set_automation rule kinds include the five published + set_milking | state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS | source-verified | pass |
| assetForRule matches ruleKind `irrigation_timer` | automation-assets.ts#assetForRule | source-verified | pass |
| unbound rule → no_execution_seam + AUTOMATION_RULE_ADVISORY | automation.ts#runNightAutomations (lines 531-545) | source-verified | pass |
| assetId binding validated against profile ruleKind | operations.ts#set_automation (lines 431-460) | source-verified | pass |

## Complete trace

- **Public tool:** `set_automation` with `ruleType`/`rule_type`/`kind`, `fieldId`, `herdId`, `assetId`, `triggerPct`, `amount`, `cancel`/`enabled`. Generated closed schema admits all of these keys. [source-verified]
- **Binding:** `assetForRule` requires `AUTOMATION_ASSET_PROFILES[asset.kind].ruleKind === rule.kind` (`irrigation_timer`), condition > 0, optional exact `assetId`, and target/linked-id compatibility. [source-verified]
- **Advisory:** a rule with no serviced asset records `no_execution_seam` and emits `AUTOMATION_RULE_ADVISORY` naming `buy_automation` as the enabling tool; no state mutation. [source-verified]
- **Binding drift:** `set_automation` accepts an `assetId` on an irrigation_timer rule that the Night loop ignores (finding I-F2). [source-verified]

## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.
