# Stage 3 — Rule setup and enabling tools (`generator_auto_transfer`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| `security` rule kind | `advanced-systems-state.ts#AUTOMATION_RULE_KINDS` (370–377) | source-verified |
| `set_automation` validates `assetId` | `operations.ts#set_automation` (436–465) | source-verified |
| Asset resolves by rule kind | `automation-assets.ts#assetForRule` (294–309) | source-verified |

## Complete trace

`set_automation` accepts `security` rule kind; an `assetId` must match profile `ruleKind === 'security'`, with unknown/conflict refusals. `assetForRule` selects the serviced switch (not skipped by `boundAssetIdsForRules`). An unbound rule emits `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` naming `buy_automation` (`automation.ts:531–545`). `report_grid_outage` is the enabling tool for the outage response. Evidence: source-verified; runtime not probed.

No finding for this stage.
