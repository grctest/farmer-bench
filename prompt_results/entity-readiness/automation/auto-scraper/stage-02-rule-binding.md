# Stage 2 - Rule setup and enabling tools

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Rule kind | `overnight_work_continuation` is in `AUTOMATION_RULE_KINDS` (`src/farmbench/engine/state/advanced-systems-state.ts`) | source-verified |
| Binding | `assetForRule(state, 'overnight_work_continuation', targetId, assetId?)` resolves the scraper (`automation-assets.ts#assetForRule`) | source-verified |
| Enabling tool | an unbound rule reports the advisory with `buy_automation` (`src/farmbench/engine/automation.ts`) | source-verified |

## Findings

None new.
