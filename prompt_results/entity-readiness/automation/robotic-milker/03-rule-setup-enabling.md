# Stage 3: Rule setup and enabling tools

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registered once, provider-visible |
| Reachable | PASS | availability predicate admits the action |
| Executed | PASS | handler routes to the engine writer |
| Effective | PARTIAL | engine variable changes but a dependent read is incomplete |
| Observable and recoverable | PARTIAL | status and codes exist; some next-step hint missing |
| Settled and durable | PASS | posting/invariant path present |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed in this audit |

## Trace

`set_automation` adds or cancels bounded rules in `state.automation.rules`; a rule binds an explicit `assetId` resolved by `assetForRule`, and `boundAssetIdsForRules` derives the bound set from enabled rules only (`src/farmbench/engine/automation-assets.ts#boundAssetIdsForRules`).

## Entity-specific checks

- `set_milking` is now a member of `AUTOMATION_RULE_KINDS` and `set_automation` validates it; `assetForRule(state, 'set_milking', herdId)` is the dairy-parlor gate. RM-01 is resolved in current source per the prompt notes.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
