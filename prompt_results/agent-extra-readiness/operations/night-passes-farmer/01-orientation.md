# 01 — Orientation

## Question
Does the agent see the registered standing rules and their kinds before Night?

## Documented intent
Docs: `lat.md/scheduler.md#Standing night automations` — Evening prompt names tools that resolve at Night; rules are bounded and validated.

## Source-verified trace
`get_automation_status` (asset side) and `get_action_capacity` expose alerts; the rule list itself is held in `state.automation.rules` (`advanced-systems-state.ts#AutomationState`:405) and validated by `assertAdvancedSystemsState`. `set_automation` (`tools/registry/operations.ts`:365) registers/cancels rules.

## Runtime probe
Not probed.

## Verdict
**PARTIAL:** rule kinds are published as a closed constant and registered via a tool, but no dedicated agent-visible read of the full rule list with kinds/bound asset ids was located in `buildObservation`.

## Finding and fix
Add standing-rule rows to the status/observation view.

**Fix:** Low
