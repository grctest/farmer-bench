# 01 — Orientation

## Question
Does the agent see the registered standing rules and their kinds before Night?

## Documented intent
`lat.md/scheduler.md#Standing night automations`: the Evening prompt names tools that resolve at Night; rules are bounded and validated.

## Source-verified trace
`src/farmbench/engine/state/advanced-systems-state.ts#AutomationState:405-407` holds `rules`; `#AutomationRuleState:382-402` carries `kind`, `enabled`, `assetId`, bounds and creation stamps. `set_automation` registers/cancels rules (`tools/registry/operations.ts` group). `get_automation_status` reads the asset side (`src/farmbench/engine/automation-assets.ts`), while `assertAdvancedSystemsState` validates the rule list. No `buildObservation` field renders `state.automation.rules` with kinds/bound assets (grep of `observe.ts`: no `automation.rules`).

## Verdict
**PARTIAL (Low).** Rule kinds are a published closed constant and are registered via a tool, but there is no dedicated agent-visible read of the full rule list with kinds and bound asset ids.

## Fix
Add standing-rule rows (id, kind, enabled, assetId, trigger, amount) to `get_automation_status` and `buildObservation`.

**Evidence:** source-verified (`advanced-systems-state.ts#AutomationState`, `#AutomationRuleState`, `observe.ts#buildObservation`). No Night-session probe was run for this stage.
