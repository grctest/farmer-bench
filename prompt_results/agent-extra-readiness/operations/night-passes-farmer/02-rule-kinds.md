# 02 — Rule kinds

## Question
Is `AUTOMATION_RULE_KINDS` the complete set the engine actually processes?

## Documented intent
Docs: six kinds including `set_milking`, validated by `set_automation` and state invariants.

## Source-verified trace
`advanced-systems-state.ts#AUTOMATION_RULE_KINDS`:370-377 has exactly 6 kinds. `automation.ts#runNightAutomations` branches `irrigation_timer` explicitly (395-518) and passes all other kinds to `assetForRule` (523), so the constant is complete for the engine branch. `set_milking` binds the robotic milker via `AUTOMATION_ASSET_PROFILES[].ruleKind` (`automation-assets.ts`:294-308).

## Runtime probe
Not probed.

## Verdict
**WORKS** on the kind-set claim; see 07 for the advisory-only execution gap.

## Finding and fix
No change to the constant.

**Fix:**
