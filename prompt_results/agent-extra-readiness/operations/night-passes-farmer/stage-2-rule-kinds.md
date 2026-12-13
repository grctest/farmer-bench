# Stage 2 - Rule kinds

Is `AUTOMATION_RULE_KINDS` the complete set the engine actually processes?

## What works

- `AUTOMATION_RULE_KINDS` (`src/farmbench/engine/state/advanced-systems-state.ts:374-381`) is six kinds: `irrigation_timer`, `frost_heater`, `auto_feeder`, `security`, `overnight_work_continuation`, `set_milking`; `AutomationRuleKind` is derived from it (`:383`).
- The set equals the unique `ruleKind`s across `AUTOMATION_ASSET_PROFILES` (`src/farmbench/engine/automation-profiles.ts:65-168`), which `automationRuleAssets()` recomputes and the comment declares must match (`src/farmbench/engine/automation-assets.ts:756-780`).
- `set_automation` rejects any kind outside the set with the allowed list (`src/farmbench/tools/registry/operations.ts:421-430`), and the state invariant validates stored rules (`src/farmbench/engine/state/invariants-advanced-systems.ts`).
- The engine processes rules generically by kind (`assetForRule`), with `irrigation_timer` special-cased for the work-order proposal (`src/farmbench/engine/automation.ts:520-660`), so no kind is silently unhandled.

## What is broken or missing

- Completeness is true, but "processed" is not the same as "can act": all non-irrigation kinds depend on a matching serviced, powered asset, and the `security` kind's assets are notice-only (`FB-08-01`). So of six kinds, one proposes work, five are capital-gated intents, and one of those five can never change state.
- A rule kind can map to several asset kinds (`overnight_work_continuation` -> 3, `security` -> 2), so an unbound rule of those kinds binds nothing (`FB-08-02`).

## How to fix

- Publish, per rule kind, its asset kinds and whether any asset kind produces a state effect (`AUTOMATION_ASSET_EFFECTS`), so the agent knows before registering a rule whether it can act.
- Reconsider `security` as a rule kind or add a real security asset.

## Evidence

- `src/farmbench/engine/state/advanced-systems-state.ts:374-383`; `src/farmbench/engine/automation-profiles.ts:65-168`; `src/farmbench/engine/automation-assets.ts:734-780`; `src/farmbench/tools/registry/operations.ts:421-430`; `src/farmbench/engine/automation.ts:520-660`.
- `lat.md/scheduler.md#Standing night automations`.
- Runtime: not re-probed.
